"""Serializers for Payment model."""

from rest_framework import serializers
from datetime import datetime
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    """Payment read serializer."""

    class Meta:
        model = Payment
        fields = [
            'id', 'booking', 'amount', 'status', 'method',
            'transaction_id', 'card_last_four', 'created_at',
        ]


class ProcessPaymentSerializer(serializers.Serializer):
    """Serializer for processing a payment."""

    booking_id = serializers.CharField()
    card_number = serializers.CharField(max_length=19)
    expiry = serializers.CharField(max_length=5)
    cvv = serializers.CharField(max_length=4)
    card_holder = serializers.CharField(max_length=255)

    def validate_card_number(self, value):
        digits = value.replace(' ', '').replace('-', '')
        if not digits.isdigit() or len(digits) != 16:
            raise serializers.ValidationError('Card number must contain 16 digits.')
        return value

    def validate_cvv(self, value):
        if not value.isdigit() or len(value) not in (3, 4):
            raise serializers.ValidationError('CVV must contain 3 or 4 digits.')
        return value

    def validate_expiry(self, value):
        try:
            month_str, year_str = value.split('/')
            month = int(month_str)
            year = 2000 + int(year_str)
        except (ValueError, AttributeError):
            raise serializers.ValidationError('Expiry must be in MM/YY format.')

        if month < 1 or month > 12:
            raise serializers.ValidationError('Expiry month must be between 01 and 12.')

        now = datetime.now()
        if year < now.year or (year == now.year and month < now.month):
            raise serializers.ValidationError('Card expiry date cannot be in the past.')
        return value

    def validate_card_holder(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError('Card holder name is required.')
        return value.strip()
