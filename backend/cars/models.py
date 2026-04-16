"""Car model for fleet inventory with owner support and multi-image."""

from django.db import models
from django.conf import settings


class Car(models.Model):
    """Represents a car in the rental fleet."""

    CAR_TYPES = [
        ('Sedan', 'Sedan'),
        ('SUV', 'SUV'),
        ('Hatchback', 'Hatchback'),
        ('Luxury', 'Luxury'),
        ('Convertible', 'Convertible'),
    ]

    FUEL_TYPES = [
        ('Petrol', 'Petrol'),
        ('Diesel', 'Diesel'),
        ('Electric', 'Electric'),
        ('Hybrid', 'Hybrid'),
    ]

    TRANSMISSION_TYPES = [
        ('Automatic', 'Automatic'),
        ('Manual', 'Manual'),
    ]

    CONDITION_CHOICES = [
        ('Excellent', 'Excellent'),
        ('Good', 'Good'),
        ('Fair', 'Fair'),
    ]

    APPROVAL_CHOICES = [
        ('approved', 'Approved'),
        ('pending', 'Pending Review'),
        ('rejected', 'Rejected'),
    ]

    # Owner (null = platform-owned / admin-added / seed data)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_cars',
        null=True, blank=True,
    )

    make_model = models.CharField(max_length=255)
    car_type = models.CharField(max_length=20, choices=CAR_TYPES)
    location = models.CharField(max_length=255)
    price_per_day = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True, default='')
    image_url = models.URLField(max_length=500, blank=True, default='')

    # Specs
    seats = models.IntegerField(default=5)
    transmission = models.CharField(max_length=20, choices=TRANSMISSION_TYPES, default='Automatic')
    fuel = models.CharField(max_length=20, choices=FUEL_TYPES, default='Petrol')
    mileage = models.CharField(max_length=50, blank=True, default='')
    year = models.IntegerField(default=2024)

    # Condition & approval
    condition = models.CharField(max_length=20, choices=CONDITION_CHOICES, default='Good')
    approval_status = models.CharField(max_length=20, choices=APPROVAL_CHOICES, default='approved')

    # Metadata
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.5)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def primary_image(self):
        """Get the first uploaded image, or fall back to image_url."""
        img = self.images.first()
        if img:
            return img.image.url
        return self.image_url

    @property
    def all_image_urls(self):
        """Return list of all image URLs."""
        urls = [img.image.url for img in self.images.all()]
        if not urls and self.image_url:
            urls = [self.image_url]
        return urls

    def __str__(self):
        owner_str = f" by {self.owner.email}" if self.owner else " (platform)"
        return f"{self.make_model} ({self.location}){owner_str}"


class CarImage(models.Model):
    """Multiple images per car (uploaded by owners)."""

    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='car_images/')
    caption = models.CharField(max_length=255, blank=True, default='')
    order = models.IntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', 'uploaded_at']

    def __str__(self):
        return f"Image for {self.car.make_model} (#{self.order})"
