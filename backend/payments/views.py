"""Views for payment processing (mock gateway)."""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Payment
from .serializers import PaymentSerializer, ProcessPaymentSerializer
from bookings.models import Booking
from notifications.utils import send_notification


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def process_payment(request):
    """
    Process a mock payment.

    Test card numbers:
    - 4242424242424242 → Success
    - 4000000000000002 → Decline
    - Any other valid 16-digit number → Success
    """
    serializer = ProcessPaymentSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    # Find the booking
    try:
        booking = Booking.objects.get(booking_id=data['booking_id'])
    except Booking.DoesNotExist:
        return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

    # Verify ownership
    if booking.user != request.user:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    # Check booking is pending payment
    if booking.status != 'pending':
        return Response(
            {'detail': f'Booking is already {booking.status}.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check if payment already exists
    if hasattr(booking, 'payment') and booking.payment.status == 'completed':
        return Response(
            {'detail': 'Payment already completed for this booking.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    overlap = Booking.objects.filter(
        car=booking.car,
        status='confirmed',
        start_date__lt=booking.end_date,
        end_date__gt=booking.start_date,
    ).exclude(pk=booking.pk).exists()
    if overlap:
        booking.status = 'cancelled'
        booking.save()
        return Response(
            {'detail': 'This car is no longer available for the selected dates.'},
            status=status.HTTP_409_CONFLICT
        )

    # Clean card number
    card_number = data['card_number'].replace(' ', '').replace('-', '')
    card_last_four = card_number[-4:]

    # Mock payment processing
    # Card 4000000000000002 → simulate decline
    if card_number == '4000000000000002':
        payment, _ = Payment.objects.update_or_create(
            booking=booking,
            defaults={
                'amount': booking.total_price,
                'status': 'failed',
                'card_last_four': card_last_four,
            }
        )
        return Response({
            'detail': 'Payment declined. Please check your card details and try again.',
            'payment': PaymentSerializer(payment).data,
        }, status=status.HTTP_402_PAYMENT_REQUIRED)

    # All other cards → success
    payment, _ = Payment.objects.update_or_create(
        booking=booking,
        defaults={
            'amount': booking.total_price,
            'status': 'completed',
            'card_last_four': card_last_four,
        },
    )

    # Confirm the booking
    booking.status = 'confirmed'
    booking.save()

    send_notification(request.user.id, f"Payment received for {booking.car.make_model}. Your booking is confirmed.", "success")
    if booking.car.owner and booking.car.owner != request.user:
        send_notification(booking.car.owner.id, f"Booking for your {booking.car.make_model} has been confirmed.", "success")

    return Response({
        'detail': 'Payment successful! Your booking is confirmed.',
        'payment': PaymentSerializer(payment).data,
        'booking_id': booking.booking_id,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_status(request, booking_id):
    """Get payment status for a booking."""
    try:
        booking = Booking.objects.get(booking_id=booking_id)
    except Booking.DoesNotExist:
        return Response({'detail': 'Booking not found.'}, status=status.HTTP_404_NOT_FOUND)

    if booking.user != request.user and not request.user.is_staff:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        payment = booking.payment
        return Response(PaymentSerializer(payment).data)
    except Payment.DoesNotExist:
        return Response({'detail': 'No payment found for this booking.'}, status=status.HTTP_404_NOT_FOUND)
