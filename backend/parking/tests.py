from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from parking.models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord


class ParkingApiTests(APITestCase):
    def setUp(self):
        self.area = ParkingArea.objects.create(area_code="test-front", area_name="Test Front", area_type=ParkingArea.AreaType.FACULTY)
        self.slot = ParkingSlot.objects.create(parking_area=self.area, slot_code="T-01", status=ParkingSlot.Status.AVAILABLE)

    def test_public_summary_uses_database_counts(self):
        response = self.client.get("/api/dashboard/summary/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_active_slots"], 1)
        self.assertEqual(response.data["available_slots"], 1)

    def test_anonymous_user_cannot_update_a_slot(self):
        response = self.client.patch(f"/api/parking-slots/{self.slot.pk}/status/", {"status": "occupied"}, format="json")
        self.assertEqual(response.status_code, 403)
        self.slot.refresh_from_db()
        self.assertEqual(self.slot.status, ParkingSlot.Status.AVAILABLE)

    def test_authorized_personnel_update_creates_history(self):
        user = User.objects.create_user(username="parking-staff", password="A-long-test-password-42")
        self.client.force_authenticate(user=user)
        response = self.client.patch(f"/api/parking-slots/{self.slot.pk}/status/", {"status": "occupied"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "occupied")
        history = ParkingStatusHistory.objects.get(parking_slot=self.slot)
        self.assertEqual(history.previous_status, "available")
        self.assertEqual(history.new_status, "occupied")
        self.assertEqual(history.updated_by, user)

    def test_vehicle_entry_updates_slot_and_is_private(self):
        public_response = self.client.get("/api/vehicle-records/")
        self.assertEqual(public_response.status_code, 403)

        user = User.objects.create_user(username="vehicle-staff", password="A-long-test-password-42")
        self.client.force_authenticate(user=user)
        response = self.client.post("/api/vehicle-records/entry/", {
            "parking_slot": self.slot.pk,
            "plate_number": "DEMO-TEST-01",
            "vehicle_type": "Car",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.slot.refresh_from_db()
        self.assertEqual(self.slot.status, ParkingSlot.Status.OCCUPIED)
        self.assertEqual(VehicleParkingRecord.objects.filter(parking_slot=self.slot, exit_time__isnull=True).count(), 1)

    def test_open_vehicle_record_blocks_direct_available_update(self):
        user = User.objects.create_user(username="vehicle-staff", password="A-long-test-password-42")
        record = VehicleParkingRecord.objects.create(parking_slot=self.slot, plate_number="DEMO-TEST-02", recorded_by=user)
        self.client.force_authenticate(user=user)
        response = self.client.patch(f"/api/parking-slots/{self.slot.pk}/status/", {"status": "available"}, format="json")
        self.assertEqual(response.status_code, 409)
        record.refresh_from_db()
        self.assertIsNone(record.exit_time)
