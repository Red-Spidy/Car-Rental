"""Views for booking management."""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response

from .models import Booking
from .serializers import BookingSerializer, CreateBookingSerializer
from cars.models import Car
from notifications.utils import send_notification


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def booking_list(request):
    """
    GET: List user's bookings (or all bookings for admin).
    POST: Create a new booking.
    """
    if request.method == 'GET':
        if request.user.is_staff:
            bookings = Booking.objects.select_related('car', 'car__owner').prefetch_related('car__images').all()
        elif request.query_params.get('scope') == 'owned' and request.user.role == 'owner':
            bookings = Booking.objects.select_related('car', 'car__owner').prefetch_related('car__images').filter(car__owner=request.user)
        else:
            bookings = Booking.objects.select_related('car', 'car__owner').prefetch_related('car__images').filter(user=request.user)

        status_filter = request.query_params.get('status', '').strip()
        if status_filter:
            bookings = bookings.filter(status=status_filter)

        serializer = BookingSerializer(bookings, many=True, context={'request': request})
        return Response(serializer.data)

    # POST – create booking
    serializer = CreateBookingSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    # Get the car
    try:
        car = Car.objects.get(pk=data['car_id'], is_active=True, approval_status='approved')
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Check for overlapping confirmed bookings (prevent double booking)
    overlap = Booking.objects.filter(
        car=car,
        status='confirmed',
        start_date__lt=data['end_date'],
        end_date__gt=data['start_date'],
    ).exists()

    if overlap:
        return Response(
            {'detail': 'This car is already booked for the selected dates.'},
            status=status.HTTP_409_CONFLICT
        )

    # Also check pending bookings (within last 15 min) to avoid race conditions
    from django.utils import timezone
    from datetime import timedelta
    recent_pending = Booking.objects.filter(
        car=car,
        status='pending',
        start_date__lt=data['end_date'],
        end_date__gt=data['start_date'],
        created_at__gte=timezone.now() - timedelta(minutes=15),
    ).exists()

    if recent_pending:
        return Response(
            {'detail': 'This car is being booked by another user. Please try again shortly.'},
            status=status.HTTP_409_CONFLICT
        )

    # Calculate total price
    num_days = (data['end_date'] - data['start_date']).days
    total_price = car.price_per_day * num_days

    # Create booking
    booking = Booking.objects.create(
        user=request.user,
        car=car,
        start_date=data['start_date'],
        end_date=data['end_date'],
        total_price=total_price,
        status='pending',
    )

    # Notify car owner if applicable
    if car.owner and car.owner != request.user:
        send_notification(
            car.owner.id,
            f"New booking request for your {car.make_model}.",
            "info"
        )

    return Response(BookingSerializer(booking, context={'request': request}).data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def booking_detail(request, booking_id):
    """Get details for a specific booking."""
    try:
        booking = Booking.objects.select_related('car', 'car__owner').prefetch_related('car__images').get(booking_id=booking_id)
    except Booking.DoesNotExist:
        return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Renter, car owner, or admin can view.
    if booking.user != request.user and booking.car.owner != request.user and not request.user.is_staff:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    return Response(BookingSerializer(booking, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_booking(request, booking_id):
    """Cancel a booking if within cancellation policy."""
    try:
        booking = Booking.objects.select_related('car', 'car__owner').prefetch_related('car__images').get(booking_id=booking_id)
    except Booking.DoesNotExist:
        return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Renter, car owner, or admin can cancel.
    if booking.user != request.user and booking.car.owner != request.user and not request.user.is_staff:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    if booking.status == 'cancelled':
        return Response({'detail': 'Booking is already cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

    if booking.status != 'confirmed':
        # Allow cancelling pending bookings freely
        booking.status = 'cancelled'
        booking.save()
        if request.user == booking.user and booking.car.owner:
            send_notification(booking.car.owner.id, f"Pending booking for {booking.car.make_model} was cancelled by renter.", "error")
        elif request.user != booking.user:
            send_notification(booking.user.id, f"Your pending booking for {booking.car.make_model} was cancelled.", "error")
        return Response({
            'detail': 'Booking cancelled.',
            'refund_amount': 0,
            'booking': BookingSerializer(booking, context={'request': request}).data,
        })

    if not booking.can_cancel:
        return Response(
            {'detail': 'Cancellation not allowed. Bookings can only be cancelled at least 24 hours before the pickup date.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Cancel and process refund
    booking.status = 'cancelled'
    booking.save()

    # Mark associated payment as refunded
    from payments.models import Payment
    Payment.objects.filter(booking=booking, status='completed').update(status='refunded')
    
    # Notify appropriate party
    if request.user == booking.user and booking.car.owner:
        send_notification(booking.car.owner.id, f"Booking for {booking.car.make_model} was cancelled by renter.", "error")
    elif request.user != booking.user:
        send_notification(booking.user.id, f"Your booking for {booking.car.make_model} was cancelled.", "error")

    return Response({
        'detail': 'Booking cancelled successfully. Refund will be processed.',
        'refund_amount': float(booking.total_price),
        'booking': BookingSerializer(booking, context={'request': request}).data,
    })
