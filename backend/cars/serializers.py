"""Serializers for Car model with owner and image support."""

from rest_framework import serializers
from .models import Car, CarImage


LOCATION_COORDINATES = {
    'delhi': {'lat': 28.6139, 'lng': 77.2090},
    'new delhi': {'lat': 28.6139, 'lng': 77.2090},
    'mumbai': {'lat': 19.0760, 'lng': 72.8777},
    'bangalore': {'lat': 12.9716, 'lng': 77.5946},
    'bengaluru': {'lat': 12.9716, 'lng': 77.5946},
    'chennai': {'lat': 13.0827, 'lng': 80.2707},
    'hyderabad': {'lat': 17.3850, 'lng': 78.4867},
    'pune': {'lat': 18.5204, 'lng': 73.8567},
    'kolkata': {'lat': 22.5726, 'lng': 88.3639},
    'ahmedabad': {'lat': 23.0225, 'lng': 72.5714},
    'jaipur': {'lat': 26.9124, 'lng': 75.7873},
    'goa': {'lat': 15.2993, 'lng': 74.1240},
    'kochi': {'lat': 9.9312, 'lng': 76.2673},
}


def build_absolute_url(request, url):
    if not url:
        return None
    if str(url).startswith(('http://', 'https://')):
        return str(url)
    return request.build_absolute_uri(url) if request else str(url)


def get_primary_image_url(obj, request):
    image = obj.images.first()
    if image and image.image:
        return build_absolute_url(request, image.image.url)
    return build_absolute_url(request, obj.image_url)


def get_specs_payload(obj):
    return {
        'seats': obj.seats,
        'transmission': obj.transmission,
        'fuel': obj.fuel,
        'mileage': obj.mileage,
        'year': obj.year,
    }


def get_location_coordinates(location):
    value = (location or '').lower()
    for key, coords in LOCATION_COORDINATES.items():
        if key in value:
            return coords
    return None


class CarImageSerializer(serializers.ModelSerializer):
    """Serializer for car images."""

    image_url = serializers.SerializerMethodField()

    class Meta:
        model = CarImage
        fields = ['id', 'image_url', 'caption', 'order', 'uploaded_at']

    def get_image_url(self, obj):
        request = self.context.get('request')
        if request and obj.image:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url if obj.image else None


class CarListSerializer(serializers.ModelSerializer):
    """Serializer for car listings (compact view)."""

    image_url = serializers.SerializerMethodField()
    specs = serializers.SerializerMethodField()
    is_available = serializers.SerializerMethodField()
    total_bookings = serializers.SerializerMethodField()
    images = CarImageSerializer(many=True, read_only=True)
    owner_name = serializers.SerializerMethodField()
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = [
            'id', 'make_model', 'car_type', 'location', 'price_per_day',
            'image_url', 'specs', 'rating', 'is_available', 'total_bookings',
            'condition', 'approval_status', 'owner', 'owner_name', 'images',
            'coordinates',
        ]

    def get_image_url(self, obj):
        return get_primary_image_url(obj, self.context.get('request'))

    def get_specs(self, obj):
        return {
            'seats': obj.seats,
            'transmission': obj.transmission,
            'fuel': obj.fuel,
        }

    def get_is_available(self, obj):
        return getattr(obj, '_is_available', obj.is_active)

    def get_total_bookings(self, obj):
        return getattr(obj, '_total_bookings', obj.bookings.count())

    def get_owner_name(self, obj):
        return obj.owner.full_name if obj.owner else 'SwiftRentals'

    def get_coordinates(self, obj):
        return get_location_coordinates(obj.location)


class CarDetailSerializer(serializers.ModelSerializer):
    """Full car detail serializer."""

    image_url = serializers.SerializerMethodField()
    specs = serializers.SerializerMethodField()
    is_available = serializers.SerializerMethodField()
    total_bookings = serializers.SerializerMethodField()
    images = CarImageSerializer(many=True, read_only=True)
    owner_name = serializers.SerializerMethodField()
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = [
            'id', 'make_model', 'car_type', 'location', 'price_per_day',
            'description', 'image_url', 'specs', 'rating', 'is_available',
            'total_bookings', 'condition', 'approval_status',
            'owner', 'owner_name', 'images', 'coordinates', 'created_at',
        ]

    def get_image_url(self, obj):
        return get_primary_image_url(obj, self.context.get('request'))

    def get_specs(self, obj):
        return get_specs_payload(obj)

    def get_is_available(self, obj):
        return getattr(obj, '_is_available', obj.is_active)

    def get_total_bookings(self, obj):
        return getattr(obj, '_total_bookings', obj.bookings.count())

    def get_owner_name(self, obj):
        return obj.owner.full_name if obj.owner else 'SwiftRentals'

    def get_coordinates(self, obj):
        return get_location_coordinates(obj.location)


class CarAdminSerializer(serializers.ModelSerializer):
    """Serializer for admin CRUD operations."""

    specs = serializers.SerializerMethodField()
    images = CarImageSerializer(many=True, read_only=True)
    owner_name = serializers.SerializerMethodField()
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = '__all__'

    def get_owner_name(self, obj):
        return obj.owner.full_name if obj.owner else 'SwiftRentals'

    def get_specs(self, obj):
        return get_specs_payload(obj)

    def get_coordinates(self, obj):
        return get_location_coordinates(obj.location)


class OwnerCarSerializer(serializers.ModelSerializer):
    """Serializer for owner car CRUD (excludes approval_status — admin only)."""

    specs = serializers.SerializerMethodField()
    images = CarImageSerializer(many=True, read_only=True)
    owner_name = serializers.SerializerMethodField()
    coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = [
            'id', 'make_model', 'car_type', 'location', 'price_per_day',
            'description', 'image_url', 'seats', 'transmission', 'fuel',
            'mileage', 'year', 'condition', 'approval_status',
            'rating', 'is_active', 'specs', 'images', 'owner_name',
            'coordinates', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'approval_status', 'rating', 'created_at', 'updated_at']

    def get_specs(self, obj):
        return get_specs_payload(obj)

    def get_owner_name(self, obj):
        return obj.owner.full_name if obj.owner else 'SwiftRentals'

    def get_coordinates(self, obj):
        return get_location_coordinates(obj.location)
