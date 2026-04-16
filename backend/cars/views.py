"""Views for car listing, search, detail, owner CRUD, and admin CRUD."""

from datetime import datetime, timedelta
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from django.db.models import Q

from .models import Car, CarImage
from .serializers import (
    CarListSerializer, CarDetailSerializer, CarAdminSerializer,
    OwnerCarSerializer, CarImageSerializer,
)
from notifications.utils import send_notification


# ─── Public Endpoints ────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def car_list(request):
    """
    List cars with search/filter support.
    Only shows approved + active cars to the public.
    """
    cars = Car.objects.filter(is_active=True, approval_status='approved').select_related('owner').prefetch_related('images')

    # Filter by location
    location = request.query_params.get('location', '').strip()
    if location:
        cars = cars.filter(location__icontains=location)

    # Filter by car type
    car_type = request.query_params.get('car_type', '').strip()
    if car_type and car_type != 'All':
        cars = cars.filter(car_type=car_type)

    # Filter by price range
    min_price = request.query_params.get('min_price')
    max_price = request.query_params.get('max_price')
    if min_price:
        cars = cars.filter(price_per_day__gte=min_price)
    if max_price:
        cars = cars.filter(price_per_day__lte=max_price)

    # Filter by date availability
    start_date = request.query_params.get('start_date', '').strip()
    end_date = request.query_params.get('end_date', '').strip()

    if start_date and end_date:
        try:
            sd = datetime.strptime(start_date, '%Y-%m-%d').date()
            ed = datetime.strptime(end_date, '%Y-%m-%d').date()
            from bookings.models import Booking
            from django.utils import timezone

            unavailable_car_ids = Booking.objects.filter(
                status='confirmed',
                start_date__lt=ed,
                end_date__gt=sd,
            ).values_list('car_id', flat=True)

            pending_car_ids = Booking.objects.filter(
                status='pending',
                start_date__lt=ed,
                end_date__gt=sd,
                created_at__gte=timezone.now() - timedelta(minutes=15),
            ).values_list('car_id', flat=True)

            cars = cars.exclude(id__in=list(unavailable_car_ids) + list(pending_car_ids))

            for car in cars:
                car._is_available = True
        except (ValueError, TypeError):
            pass
    else:
        for car in cars:
            car._is_available = True

    for car in cars:
        car._total_bookings = car.bookings.filter(status='confirmed').count()

    # Sort
    sort = request.query_params.get('sort', '').strip()
    if sort == 'price_asc':
        cars = sorted(cars, key=lambda c: c.price_per_day)
    elif sort == 'price_desc':
        cars = sorted(cars, key=lambda c: c.price_per_day, reverse=True)
    elif sort == 'rating':
        cars = sorted(cars, key=lambda c: c.rating, reverse=True)

    serializer = CarListSerializer(cars, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def car_detail(request, pk):
    """Get full details for a single car."""
    try:
        car = Car.objects.select_related('owner').prefetch_related('images').get(pk=pk, is_active=True, approval_status='approved')
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    car._is_available = True
    car._total_bookings = car.bookings.filter(status='confirmed').count()

    start_date = request.query_params.get('start_date', '').strip()
    end_date = request.query_params.get('end_date', '').strip()
    if start_date and end_date:
        try:
            from bookings.models import Booking
            sd = datetime.strptime(start_date, '%Y-%m-%d').date()
            ed = datetime.strptime(end_date, '%Y-%m-%d').date()
            from django.utils import timezone
            has_overlap = Booking.objects.filter(
                car=car, status='confirmed',
                start_date__lt=ed, end_date__gt=sd,
            ).exists()
            has_recent_pending = Booking.objects.filter(
                car=car, status='pending',
                start_date__lt=ed, end_date__gt=sd,
                created_at__gte=timezone.now() - timedelta(minutes=15),
            ).exists()
            car._is_available = not (has_overlap or has_recent_pending)
        except (ValueError, TypeError):
            pass

    serializer = CarDetailSerializer(car, context={'request': request})
    return Response(serializer.data)


# ─── Owner Endpoints ─────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def owner_car_list(request):
    """Owner: list own cars or create a new listing."""
    if request.user.role != 'owner':
        return Response({'detail': 'Only car owners can access this.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        cars = Car.objects.filter(owner=request.user).prefetch_related('images')
        serializer = OwnerCarSerializer(cars, many=True, context={'request': request})
        return Response(serializer.data)

    # POST — create new listing (starts as pending)
    serializer = OwnerCarSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(owner=request.user, approval_status='pending')
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def owner_car_detail(request, pk):
    """Owner: retrieve, update, or delete own car."""
    if request.user.role != 'owner':
        return Response({'detail': 'Only car owners can access this.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        car = Car.objects.prefetch_related('images').get(pk=pk, owner=request.user)
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(OwnerCarSerializer(car, context={'request': request}).data)

    if request.method == 'PUT':
        serializer = OwnerCarSerializer(car, data=request.data, partial=True)
        if serializer.is_valid():
            car = serializer.save(approval_status='pending')
            return Response(OwnerCarSerializer(car, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if request.method == 'DELETE':
        car.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def owner_upload_images(request, pk):
    """Owner: upload multiple images for a car."""
    if request.user.role != 'owner':
        return Response({'detail': 'Only car owners can access this.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        car = Car.objects.get(pk=pk, owner=request.user)
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    images = request.FILES.getlist('images')
    if not images:
        return Response({'detail': 'No images provided.'}, status=status.HTTP_400_BAD_REQUEST)

    created = []
    for i, img in enumerate(images):
        car_image = CarImage.objects.create(
            car=car,
            image=img,
            caption=request.data.get(f'caption_{i}', ''),
            order=car.images.count() + i,
        )
        created.append(car_image)

    serializer = CarImageSerializer(created, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def owner_delete_image(request, pk, image_id):
    """Owner: delete a specific image from their car."""
    if request.user.role != 'owner':
        return Response({'detail': 'Only car owners can access this.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        car = Car.objects.get(pk=pk, owner=request.user)
        image = CarImage.objects.get(pk=image_id, car=car)
    except (Car.DoesNotExist, CarImage.DoesNotExist):
        return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

    image.image.delete()
    image.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Admin CRUD ──────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_car_list(request):
    """Admin: list all cars or create a new one."""
    if request.method == 'GET':
        cars = Car.objects.select_related('owner').prefetch_related('images').all()

        # Filter by approval status
        approval = request.query_params.get('approval_status', '').strip()
        if approval:
            cars = cars.filter(approval_status=approval)

        serializer = CarAdminSerializer(cars, many=True, context={'request': request})
        return Response(serializer.data)

    serializer = CarAdminSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_car_detail(request, pk):
    """Admin: retrieve, update, or delete a car."""
    try:
        car = Car.objects.select_related('owner').prefetch_related('images').get(pk=pk)
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(CarAdminSerializer(car, context={'request': request}).data)

    if request.method == 'PUT':
        serializer = CarAdminSerializer(car, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if request.method == 'DELETE':
        car.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_approve_car(request, pk):
    """Admin: approve or reject a car listing."""
    try:
        car = Car.objects.get(pk=pk)
    except Car.DoesNotExist:
        return Response({'detail': 'Car not found.'}, status=status.HTTP_404_NOT_FOUND)

    action = request.data.get('action')  # 'approve' or 'reject'
    if action == 'approve':
        car.approval_status = 'approved'
        car.save()
        if car.owner:
            send_notification(car.owner.id, f"Your car listing for {car.make_model} has been approved!", "success")
        return Response({'detail': 'Car listing approved.', 'approval_status': 'approved'})
    elif action == 'reject':
        car.approval_status = 'rejected'
        car.save()
        if car.owner:
            send_notification(car.owner.id, f"Your car listing for {car.make_model} was rejected.", "error")
        return Response({'detail': 'Car listing rejected.', 'approval_status': 'rejected'})
    else:
        return Response({'detail': 'Action must be "approve" or "reject".'}, status=status.HTTP_400_BAD_REQUEST)
