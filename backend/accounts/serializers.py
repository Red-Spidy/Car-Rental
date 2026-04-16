"""Serializers for user registration, login, and profile."""

from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for user registration with role selection."""

    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['email', 'full_name', 'phone', 'role', 'password', 'confirm_password']

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate_role(self, value):
        if value not in ('renter', 'owner'):
            raise serializers.ValidationError('Role must be either "renter" or "owner".')
        return value

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    """Serializer for user login."""

    email = serializers.EmailField()
    password = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user profile data."""

    profile_picture_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'phone', 'role',
            'profile_picture_url', 'address', 'is_staff', 'created_at',
        ]
        read_only_fields = ['id', 'email', 'role', 'is_staff', 'created_at']

    def get_profile_picture_url(self, obj):
        if obj.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_picture.url)
            return obj.profile_picture.url
        return None


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for profile updates with file uploads."""

    class Meta:
        model = User
        fields = ['full_name', 'phone', 'address', 'profile_picture']

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class AdminUserSerializer(serializers.ModelSerializer):
    """Serializer for admin user management."""

    profile_picture_url = serializers.SerializerMethodField()
    total_bookings = serializers.SerializerMethodField()
    total_cars = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'phone', 'role',
            'profile_picture_url', 'address', 'is_active', 'is_staff',
            'created_at', 'total_bookings', 'total_cars',
        ]
        read_only_fields = ['id', 'email', 'created_at']

    def get_profile_picture_url(self, obj):
        if obj.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_picture.url)
        return None

    def get_total_bookings(self, obj):
        return obj.bookings.count()

    def get_total_cars(self, obj):
        if hasattr(obj, 'owned_cars'):
            return obj.owned_cars.count()
        return 0
