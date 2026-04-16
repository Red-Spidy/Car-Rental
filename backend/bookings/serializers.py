"""Serializers for Booking model."""

from rest_framework import serializers
from .models import Booking
from cars.serializers import CarListSerializer


class BookingSerializer(serializers.ModelSerializer):
    """Full booking serializer with nested car data."""

    car_detail = CarListSerializer(source='car', read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)
    num_days = serializers.IntegerField(read_only=True)
    renter_name = serializers.CharField(source='user.full_name', read_only=True)
    renter_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Booking
        fields = [
            'id', 'booking_id', 'car', 'car_detail', 'start_date', 'end_date',
            'total_price', 'status', 'num_days', 'can_cancel',
            'renter_name', 'renter_email', 'created_at',
        ]
        read_only_fields = ['id', 'booking_id', 'total_price', 'status', 'created_at']


class CreateBookingSerializer(serializers.Serializer):
    """Serializer for creating a new booking."""

    car_id = serializers.IntegerField()
    start_date = serializers.DateField()
    end_date = serializers.DateField()

    def validate(self, data):
        if data['start_date'] >= data['end_date']:
            raise serializers.ValidationError('End date must be after start date.')

        from django.utils import timezone
        if data['start_date'] < timezone.now().date():
            raise serializers.ValidationError('Start date cannot be in the past.')

        return data
