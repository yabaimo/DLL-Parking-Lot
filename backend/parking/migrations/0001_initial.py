from django.conf import settings
from django.db import migrations, models
from django.db.models import Q
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(
            name="ParkingArea",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("area_code", models.SlugField(max_length=40, unique=True)),
                ("area_name", models.CharField(max_length=120)),
                ("description", models.TextField(blank=True)),
                ("area_type", models.CharField(choices=[("faculty", "Faculty"), ("student", "Student"), ("event", "Event / Overflow")], max_length=16)),
                ("is_active", models.BooleanField(default=True)),
                ("event_enabled", models.BooleanField(default=False)),
                ("event_name", models.CharField(blank=True, max_length=120)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ["area_code"]},
        ),
        migrations.CreateModel(
            name="ParkingSlot",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("slot_code", models.CharField(max_length=24)),
                ("status", models.CharField(choices=[("available", "Available"), ("occupied", "Occupied"), ("unverified", "Unverified")], default="unverified", max_length=16)),
                ("position_x", models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ("position_y", models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ("rotation", models.DecimalField(decimal_places=2, default=0, max_digits=7)),
                ("display_order", models.PositiveIntegerField(default=0)),
                ("is_active", models.BooleanField(default=True)),
                ("last_updated_at", models.DateTimeField(auto_now=True, db_index=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("last_updated_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="updated_parking_slots", to=settings.AUTH_USER_MODEL)),
                ("parking_area", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="slots", to="parking.parkingarea")),
            ],
            options={"ordering": ["parking_area__area_code", "display_order", "slot_code"]},
        ),
        migrations.CreateModel(
            name="ParkingStatusHistory",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("previous_status", models.CharField(blank=True, choices=[("available", "Available"), ("occupied", "Occupied"), ("unverified", "Unverified")], max_length=16, null=True)),
                ("new_status", models.CharField(choices=[("available", "Available"), ("occupied", "Occupied"), ("unverified", "Unverified")], max_length=16)),
                ("remarks", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("parking_slot", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="status_history", to="parking.parkingslot")),
                ("updated_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="parking_status_changes", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="VehicleParkingRecord",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("plate_number", models.CharField(max_length=24)),
                ("vehicle_type", models.CharField(blank=True, max_length=40)),
                ("entry_time", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("exit_time", models.DateTimeField(blank=True, db_index=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("exit_recorded_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="recorded_vehicle_exits", to=settings.AUTH_USER_MODEL)),
                ("parking_slot", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="vehicle_records", to="parking.parkingslot")),
                ("recorded_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="recorded_vehicle_entries", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-entry_time"]},
        ),
        migrations.AddConstraint(
            model_name="parkingslot",
            constraint=models.UniqueConstraint(fields=("parking_area", "slot_code"), name="unique_slot_code_per_area"),
        ),
        migrations.AddConstraint(
            model_name="vehicleparkingrecord",
            constraint=models.UniqueConstraint(condition=Q(("exit_time__isnull", True)), fields=("parking_slot",), name="one_active_vehicle_per_slot"),
        ),
    ]
