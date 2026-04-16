from datetime import timedelta

from rest_framework import status
from rest_framework.test import APITestCase
from django.utils import timezone

from accounts.models import User
from cars.models import Car


class CarWorkflowTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email='owner@example.com',
            full_name='Owner User',
            password='strongpass123',
            role='owner',
        )
        self.car = Car.objects.create(
            owner=self.owner,
            make_model='Honda City',
            car_type='Sedan',
            location='Bangalore',
            price_per_day='80.00',
            approval_status='approved',
            is_active=True,
            seats=5,
            transmission='Automatic',
            fuel='Petrol',
            year=2024,
        )

    def test_owner_update_returns_listing_to_pending_review(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.put(f'/api/cars/owner/{self.car.id}/', {
            'price_per_day': 95,
            'description': 'Freshly updated listing',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.car.refresh_from_db()
        self.assertEqual(self.car.approval_status, 'pending')
        self.assertEqual(response.data['approval_status'], 'pending')

    def test_car_detail_marks_unavailable_for_requested_dates(self):
        renter = User.objects.create_user(
            email='renter@example.com',
            full_name='Renter User',
            password='strongpass123',
            role='renter',
        )
        start_date = timezone.now().date() + timedelta(days=3)
        end_date = start_date + timedelta(days=2)
        self.car.bookings.create(
            user=renter,
            start_date=start_date,
            end_date=end_date,
            total_price='160.00',
            status='confirmed',
        )

        response = self.client.get(
            f'/api/cars/{self.car.id}/',
            {'start_date': start_date.isoformat(), 'end_date': end_date.isoformat()},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data['is_available'])
