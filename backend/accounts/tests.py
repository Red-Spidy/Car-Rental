from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class RegistrationAndAdminTests(APITestCase):
    def test_register_returns_tokens_and_selected_role(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'renter@example.com',
            'full_name': 'Renter One',
            'password': 'strongpass123',
            'confirm_password': 'strongpass123',
            'role': 'renter',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', response.data['tokens'])
        self.assertEqual(response.data['user']['role'], 'renter')
        self.assertTrue(User.objects.filter(email='renter@example.com', role='renter').exists())

    def test_admin_role_update_keeps_staff_flag_in_sync(self):
        admin = User.objects.create_user(
            email='admin@example.com',
            full_name='Admin User',
            password='strongpass123',
            role='admin',
            is_staff=True,
        )
        managed_user = User.objects.create_user(
            email='owner@example.com',
            full_name='Owner User',
            password='strongpass123',
            role='owner',
        )
        self.client.force_authenticate(user=admin)

        promote_response = self.client.put(
            f'/api/auth/admin/users/{managed_user.id}/',
            {'role': 'admin'},
            format='json',
        )
        self.assertEqual(promote_response.status_code, status.HTTP_200_OK)
        managed_user.refresh_from_db()
        self.assertEqual(managed_user.role, 'admin')
        self.assertTrue(managed_user.is_staff)

        demote_response = self.client.put(
            f'/api/auth/admin/users/{managed_user.id}/',
            {'role': 'renter'},
            format='json',
        )
        self.assertEqual(demote_response.status_code, status.HTTP_200_OK)
        managed_user.refresh_from_db()
        self.assertEqual(managed_user.role, 'renter')
        self.assertFalse(managed_user.is_staff)
