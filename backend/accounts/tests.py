from django.contrib.auth.models import User
from rest_framework.test import APIClient, APITestCase


class PersonnelAuthenticationTests(APITestCase):
    def test_csrf_login_me_and_logout(self):
        User.objects.create_user(username="login-staff", password="A-long-test-password-42")
        client = APIClient(enforce_csrf_checks=True)

        csrf_response = client.get("/api/auth/csrf/")
        self.assertEqual(csrf_response.status_code, 200)
        csrf_token = csrf_response.data["csrfToken"]

        login_response = client.post(
            "/api/auth/login/",
            {"username": "login-staff", "password": "A-long-test-password-42"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertEqual(login_response.data["user"]["role"], "personnel")

        me_response = client.get("/api/auth/me/")
        self.assertEqual(me_response.status_code, 200)
        self.assertEqual(me_response.data["user"]["username"], "login-staff")

        logout_token = client.cookies["csrftoken"].value
        logout_response = client.post("/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=logout_token)
        self.assertEqual(logout_response.status_code, 204)
        signed_out_response = client.get("/api/auth/me/")
        self.assertEqual(signed_out_response.status_code, 200)
        self.assertIsNone(signed_out_response.data["user"])
