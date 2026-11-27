from django.contrib import admin
from django.db import transaction

from .models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord
from .utils import write_audit


@admin.register(ParkingArea)
class ParkingAreaAdmin(admin.ModelAdmin):
    list_display = ("area_code", "area_name", "area_type", "capacity", "is_active", "event_enabled")
    list_filter = ("area_type", "is_active", "event_enabled")
    search_fields = ("area_code", "area_name")
    readonly_fields = ("created_at", "updated_at")

    def save_model(self, request, obj, form, change):
        previous_event_state = ParkingArea.objects.filter(pk=obj.pk).values_list("event_enabled", flat=True).first() if change else None
        super().save_model(request, obj, form, change)
        action = "parking_area_updated" if change else "parking_area_created"
        write_audit(request.user, action, "parking_area", obj.pk, f"{obj.area_name} saved in Django Admin")
        if previous_event_state is not None and previous_event_state != obj.event_enabled:
            write_audit(request.user, "event_parking_enabled" if obj.event_enabled else "event_parking_disabled", "parking_area", obj.pk, f"Event parking {('enabled' if obj.event_enabled else 'disabled')} in Django Admin")

    def delete_model(self, request, obj):
        write_audit(request.user, "parking_area_deleted", "parking_area", obj.pk, f"{obj.area_name} deleted in Django Admin")
        super().delete_model(request, obj)


@admin.register(ParkingSlot)
class ParkingSlotAdmin(admin.ModelAdmin):
    list_display = ("slot_code", "parking_area", "status", "is_active", "last_updated_by", "last_updated_at")
    list_filter = ("parking_area", "status", "is_active")
    search_fields = ("slot_code",)

    def save_model(self, request, obj, form, change):
        old_status = ParkingSlot.objects.filter(pk=obj.pk).values_list("status", flat=True).first() if change else None
        with transaction.atomic():
            if change and old_status != obj.status:
                obj.last_updated_by = request.user
            super().save_model(request, obj, form, change)
            if not change:
                ParkingStatusHistory.objects.create(parking_slot=obj, previous_status=None, new_status=obj.status, updated_by=request.user, remarks="Initial status set in Django Admin")
            elif old_status != obj.status:
                ParkingStatusHistory.objects.create(parking_slot=obj, previous_status=old_status, new_status=obj.status, updated_by=request.user, remarks="Status updated in Django Admin")
            write_audit(request.user, "parking_slot_updated" if change else "parking_slot_created", "parking_slot", obj.pk, f"{obj.slot_code} saved in Django Admin")

    def delete_model(self, request, obj):
        write_audit(request.user, "parking_slot_deleted", "parking_slot", obj.pk, f"{obj.slot_code} deleted in Django Admin")
        super().delete_model(request, obj)


@admin.register(ParkingStatusHistory)
class ParkingStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("parking_slot", "previous_status", "new_status", "updated_by", "created_at")
    list_filter = ("new_status", "created_at")
    readonly_fields = ("parking_slot", "previous_status", "new_status", "updated_by", "remarks", "created_at")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(VehicleParkingRecord)
class VehicleParkingRecordAdmin(admin.ModelAdmin):
    list_display = ("plate_number", "parking_slot", "entry_time", "exit_time", "recorded_by")
    list_filter = ("vehicle_type", "entry_time", "exit_time")
    search_fields = ("plate_number", "parking_slot__slot_code")
    readonly_fields = ("entry_time", "created_at", "updated_at")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
