"""Booking model for car reservations."""

import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


class Booking(models.Model):
    """Represents a car rental booking."""

    STATUS_CHOICES = [
        ('pending', 'Pending Payment'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
    ]

    booking_id = models.CharField(max_length=20, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings')
    car = models.ForeignKey('cars.Car', on_delete=models.CASCADE, related_name='bookings')
    start_date = models.DateField()
    end_date = models.DateField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.booking_id:
            date_str = timezone.now().strftime('%Y%m%d')
            uid = uuid.uuid4().hex[:4].upper()
            self.booking_id = f"BK-{date_str}-{uid}"
        super().save(*args, **kwargs)

    @property
    def num_days(self):
        return (self.end_date - self.start_date).days

    @property
    def can_cancel(self):
        """Cancellation allowed if pickup is at least 24 hours away."""
        if self.status != 'confirmed':
            return False
        now = timezone.now().date()
        return (self.start_date - now).days >= 1

    def __str__(self):
        return f"{self.booking_id} - {self.car.make_model} ({self.status})"
