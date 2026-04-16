from datetime import timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from bookings.models import Booking
from cars.models import Car
from payments.models import Payment


class BookingAndPaymentFlowTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email='owner@example.com',
            full_name='Owner User',
            password='strongpass123',
            role='owner',
        )
        self.renter = User.objects.create_user(
            email='renter@example.com',
            full_name='Renter User',
            password='strongpass123',
            role='renter',
        )
        self.other_renter = User.objects.create_user(
            email='other@example.com',
            full_name='Other Renter',
            password='strongpass123',
            role='renter',
        )
        self.admin = User.objects.create_user(
            email='admin@example.com',
            full_name='Admin User',
            password='strongpass123',
            role='admin',
            is_staff=True,
        )
        self.car = Car.objects.create(
            owner=self.owner,
            make_model='Toyota Camry',
            car_type='Sedan',
            location='Chennai',
            price_per_day='100.00',
            approval_status='approved',
            is_active=True,
            seats=5,
            transmission='Automatic',
            fuel='Petrol',
            year=2024,
        )
        self.future_start = timezone.now().date() + timedelta(days=5)
        self.future_end = self.future_start + timedelta(days=3)

    def test_search_excludes_cars_with_overlapping_confirmed_bookings(self):
        Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='confirmed',
        )

        response = self.client.get('/api/cars/', {
            'start_date': self.future_start.isoformat(),
            'end_date': self.future_end.isoformat(),
        })

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_create_booking_blocks_overlapping_confirmed_booking(self):
        Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='confirmed',
        )
        self.client.force_authenticate(user=self.other_renter)

        response = self.client.post('/api/bookings/', {
            'car_id': self.car.id,
            'start_date': self.future_start.isoformat(),
            'end_date': self.future_end.isoformat(),
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertIn('already booked', response.data['detail'])

    def test_process_payment_confirms_booking_and_creates_completed_payment(self):
        booking = Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='pending',
        )
        self.client.force_authenticate(user=self.renter)

        response = self.client.post('/api/payments/process/', {
            'booking_id': booking.booking_id,
            'card_number': '4242 4242 4242 4242',
            'expiry': '12/30',
            'cvv': '123',
            'card_holder': 'Renter User',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        booking.refresh_from_db()
        payment = Payment.objects.get(booking=booking)
        self.assertEqual(booking.status, 'confirmed')
        self.assertEqual(payment.status, 'completed')
        self.assertEqual(payment.card_last_four, '4242')

    def test_payment_conflict_cancels_pending_booking_when_inventory_changes(self):
        pending_booking = Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='pending',
        )
        Booking.objects.create(
            user=self.other_renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='confirmed',
        )
        self.client.force_authenticate(user=self.renter)

        response = self.client.post('/api/payments/process/', {
            'booking_id': pending_booking.booking_id,
            'card_number': '4242 4242 4242 4242',
            'expiry': '12/30',
            'cvv': '123',
            'card_holder': 'Renter User',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        pending_booking.refresh_from_db()
        self.assertEqual(pending_booking.status, 'cancelled')

    def test_owner_scope_lists_bookings_for_owned_cars_with_renter_details(self):
        booking = Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='confirmed',
        )
        self.client.force_authenticate(user=self.owner)

        response = self.client.get('/api/bookings/', {'scope': 'owned'})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['booking_id'], booking.booking_id)
        self.assertEqual(response.data[0]['renter_name'], self.renter.full_name)
        self.assertEqual(response.data[0]['renter_email'], self.renter.email)

    def test_cancel_confirmed_booking_refunds_payment(self):
        booking = Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='confirmed',
        )
        payment = Payment.objects.create(
            booking=booking,
            amount='300.00',
            status='completed',
            card_last_four='4242',
        )
        self.client.force_authenticate(user=self.renter)

        response = self.client.post(f'/api/bookings/{booking.booking_id}/cancel/', {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        booking.refresh_from_db()
        payment.refresh_from_db()
        self.assertEqual(booking.status, 'cancelled')
        self.assertEqual(payment.status, 'refunded')

    def test_admin_can_cancel_active_booking(self):
        booking = Booking.objects.create(
            user=self.renter,
            car=self.car,
            start_date=self.future_start,
            end_date=self.future_end,
            total_price='300.00',
            status='pending',
        )
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(f'/api/bookings/{booking.booking_id}/cancel/', {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        booking.refresh_from_db()
        self.assertEqual(booking.status, 'cancelled')
