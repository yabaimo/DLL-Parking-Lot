from django.conf import settings
from django.db import models
from django.db.models import Q


class ParkingArea(models.Model):
    class AreaType(models.TextChoices):
        FACULTY = "faculty", "Faculty"
        STUDENT = "student", "Student"
        EVENT = "event", "Event / Overflow"

    area_code = models.SlugField(max_length=40, unique=True)
    area_name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    area_type = models.CharField(max_length=16, choices=AreaType.choices)
    is_active = models.BooleanField(default=True)
    event_enabled = models.BooleanField(default=False)
    event_name = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["area_code"]

    def __str__(self):
        return self.area_name

    @classmethod
    def event_parking_is_enabled(cls):
        return cls.objects.filter(area_type=cls.AreaType.EVENT, is_active=True, event_enabled=True).exists()

    @property
    def temporarily_closed(self):
        return self.area_type == self.AreaType.FACULTY and self.event_parking_is_enabled()

    @property
    def capacity(self):
        return self.slots.filter(is_active=True).count()


class ParkingSlot(models.Model):
    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        OCCUPIED = "occupied", "Occupied"
        UNVERIFIED = "unverified", "Unverified"

    parking_area = models.ForeignKey(ParkingArea, on_delete=models.PROTECT, related_name="slots")
    slot_code = models.CharField(max_length=24)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.UNVERIFIED)
    position_x = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    position_y = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    rotation = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    last_updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="updated_parking_slots")
    last_updated_at = models.DateTimeField(auto_now=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["parking_area__area_code", "display_order", "slot_code"]
        constraints = [models.UniqueConstraint(fields=["parking_area", "slot_code"], name="unique_slot_code_per_area")]

    def __str__(self):
        return f"{self.parking_area.area_code}:{self.slot_code}"


class ParkingStatusHistory(models.Model):
    parking_slot = models.ForeignKey(ParkingSlot, on_delete=models.CASCADE, related_name="status_history")
    previous_status = models.CharField(max_length=16, choices=ParkingSlot.Status.choices, null=True, blank=True)
    new_status = models.CharField(max_length=16, choices=ParkingSlot.Status.choices)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="parking_status_changes")
    remarks = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class VehicleParkingRecord(models.Model):
    parking_slot = models.ForeignKey(ParkingSlot, on_delete=models.PROTECT, related_name="vehicle_records")
    plate_number = models.CharField(max_length=24)
    vehicle_type = models.CharField(max_length=40, blank=True)
    entry_time = models.DateTimeField(auto_now_add=True, db_index=True)
    exit_time = models.DateTimeField(null=True, blank=True, db_index=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="recorded_vehicle_entries")
    exit_recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="recorded_vehicle_exits")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-entry_time"]
        constraints = [models.UniqueConstraint(fields=["parking_slot"], condition=Q(exit_time__isnull=True), name="one_active_vehicle_per_slot")]

    def __str__(self):
        return f"{self.plate_number} — {self.parking_slot.slot_code}"
