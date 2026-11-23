from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from offices.models import Office


class InventoryApiTests(APITestCase):
    def setUp(self):
        office = Office.objects.create(
            name='Test Office',
            officeMail='office@example.com',
            street='Main Street',
            city='Cagayan de Oro',
            province='Misamis Oriental',
            region='Northern Mindanao',
        )
        self.user = get_user_model().objects.create_user(
            email='staff@example.com',
            password='test-password-123',
            first_name='Test',
            last_name='User',
            office=office,
            position='Staff',
            acc_lvl=1,
        )

    def test_inventory_endpoints_require_authentication(self):
        response = self.client.get('/api/v1/inventory/items/')

        self.assertEqual(response.status_code, 401)

    def test_jwt_login_returns_profile_for_the_frontend(self):
        response = self.client.post(
            '/api/v1/auth/jwt/create/',
            {'email': self.user.email, 'password': 'test-password-123'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        profile_response = self.client.get('/api/v1/auth/users/me/')

        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.data['email'], self.user.email)
        self.assertEqual(profile_response.data['office'], self.user.office_id)

    def test_public_signup_creates_an_active_non_admin_account(self):
        response = self.client.post(
            '/api/v1/users/signup/',
            {
                'email': 'newperson@example.com',
                'first_name': 'New',
                'last_name': 'Person',
                'password': 'SafeSIAMS-Passphrase-742!',
                'position': 'Staff',
                'office': self.user.office_id,
                'acc_lvl': 0,
                'is_staff': True,
                'is_superuser': True,
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        self.assertNotIn('password', response.data)
        user = get_user_model().objects.get(email='newperson@example.com')
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertEqual(user.acc_lvl, 3)
        self.assertTrue(user.check_password('SafeSIAMS-Passphrase-742!'))

        duplicate_response = self.client.post(
            '/api/v1/users/signup/',
            {
                'email': 'NEWPERSON@example.com',
                'first_name': 'Duplicate',
                'last_name': 'Person',
                'password': 'SafeSIAMS-Passphrase-742!',
                'position': 'Staff',
                'office': self.user.office_id,
            },
            format='json',
        )
        self.assertEqual(duplicate_response.status_code, 400)

    def test_inventory_item_request_and_maintenance_round_trip(self):
        self.client.force_authenticate(self.user)
        asset_response = self.client.post(
            '/api/v1/inventory/assets/',
            {
                'name': 'Registered Laptop',
                'category': 'Laptop',
                'condition': 'Good',
                'custodian': 'Test User',
                'cost': 45000,
                'status': 'Active',
            },
            format='json',
        )
        self.assertEqual(asset_response.status_code, 201)
        self.assertTrue(asset_response.data['id'].startswith('ASSET-'))
        self.assertEqual(asset_response.data['cost'], 45000)

        item_response = self.client.post(
            '/api/v1/inventory/items/',
            {
                'name': 'Test Laptop',
                'quantity': 4,
                'remark': 'Working',
                'hasSizeVariations': False,
            },
            format='json',
        )

        self.assertEqual(item_response.status_code, 201)
        item = item_response.data
        self.assertEqual(item['quantity'], 4)
        self.assertTrue(item['id'].startswith('DICT-'))

        request_response = self.client.post(
            '/api/v1/inventory/requests/',
            {
                'item': item['pk'],
                'type': 'Issuance',
                'description': 'Laptop needed for field work.',
                'requester': 'Test User',
                'division': 'Field Operations',
            },
            format='json',
        )
        self.assertEqual(request_response.status_code, 201)
        self.assertEqual(request_response.data['assetId'], item['id'])

        status_response = self.client.patch(
            f"/api/v1/inventory/requests/{request_response.data['pk']}/",
            {'status': 'Approved'},
            format='json',
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.data['status'], 'Approved')

        maintenance_response = self.client.post(
            '/api/v1/inventory/maintenance/',
            {
                'item': item['pk'],
                'issue': 'Battery needs replacement.',
                'priority': 'Medium',
                'reportedBy': 'Test User',
                'assignedTo': 'ICT Support',
                'scheduledDate': None,
            },
            format='json',
        )
        self.assertEqual(maintenance_response.status_code, 201)
        self.assertEqual(maintenance_response.data['assetName'], 'Test Laptop')
