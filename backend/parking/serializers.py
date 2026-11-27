from rest_framework import serializers

from .models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord


class ParkingAreaSerializer(serializers.ModelSerializer):
    total_slots = serializers.SerializerMethodField()
    available_slots = serializers.SerializerMethodField()
    occupied_slots = serializers.SerializerMethodField()
    unverified_slots = serializers.SerializerMethodField()
    occupancy_percentage = serializers.SerializerMethodField()
    latest_update = serializers.SerializerMethodField()
    is_provisional = serializers.SerializerMethodField()
    temporarily_closed = serializers.SerializerMethodField()

    class Meta:
        model = ParkingArea
        fields = ["id", "area_code", "area_name", "description", "area_type", "is_active", "event_enabled", "event_name", "temporarily_closed", "total_slots", "available_slots", "occupied_slots", "unverified_slots", "occupancy_percentage", "latest_update", "is_provisional"]

    def get_slots(self, area):
        return area.slots.filter(is_active=True)

    def get_total_slots(self, area):
        return self.get_slots(area).count()

    def get_available_slots(self, area):
        return self.get_slots(area).filter(status=ParkingSlot.Status.AVAILABLE).count()

    def get_occupied_slots(self, area):
        return self.get_slots(area).filter(status=ParkingSlot.Status.OCCUPIED).count()

    def get_unverified_slots(self, area):
        return self.get_slots(area).filter(status=ParkingSlot.Status.UNVERIFIED).count()

    def get_occupancy_percentage(self, area):
        total = self.get_total_slots(area)
        return round(self.get_occupied_slots(area) * 100 / total) if total else 0

    def get_latest_update(self, area):
        latest_slot = self.get_slots(area).order_by("-last_updated_at").values_list("last_updated_at", flat=True).first()
        candidates = [value for value in (latest_slot, area.updated_at) if value is not None]
        return max(candidates) if candidates else None

    def get_is_provisional(self, area):
        return area.area_type == ParkingArea.AreaType.EVENT

    def get_temporarily_closed(self, area):
        event_mode = self.context.get("event_mode_enabled")
        if event_mode is None:
            event_mode = ParkingArea.event_parking_is_enabled()
        return area.area_type == ParkingArea.AreaType.FACULTY and event_mode


class ParkingSlotSerializer(serializers.ModelSerializer):
    area_name = serializers.CharField(source="parking_area.area_name", read_only=True)
    area_code = serializers.CharField(source="parking_area.area_code", read_only=True)
    area_type = serializers.CharField(source="parking_area.area_type", read_only=True)
    event_enabled = serializers.BooleanField(source="parking_area.event_enabled", read_only=True)
    temporarily_closed = serializers.SerializerMethodField()

    class Meta:
        model = ParkingSlot
        fields = ["id", "parking_area", "area_name", "area_code", "area_type", "event_enabled", "temporarily_closed", "slot_code", "status", "position_x", "position_y", "rotation", "display_order", "is_active", "last_updated_at", "created_at"]
        read_only_fields = ["last_updated_at", "created_at"]

    def get_temporarily_closed(self, slot):
        event_mode = self.context.get("event_mode_enabled")
        if event_mode is None:
            event_mode = ParkingArea.event_parking_is_enabled()
        return slot.parking_area.area_type == ParkingArea.AreaType.FACULTY and event_mode


class ParkingStatusHistorySerializer(serializers.ModelSerializer):
    slot_code = serializers.CharField(source="parking_slot.slot_code", read_only=True)
    area_name = serializers.CharField(source="parking_slot.parking_area.area_name", read_only=True)
    updated_by_name = serializers.CharField(source="updated_by.get_username", read_only=True, allow_null=True)

    class Meta:
        model = ParkingStatusHistory
        fields = ["id", "parking_slot", "slot_code", "area_name", "previous_status", "new_status", "updated_by", "updated_by_name", "remarks", "created_at"]


class VehicleRecordSerializer(serializers.ModelSerializer):
    slot_code = serializers.CharField(source="parking_slot.slot_code", read_only=True)
    area_name = serializers.CharField(source="parking_slot.parking_area.area_name", read_only=True)
    recorded_by_name = serializers.CharField(source="recorded_by.get_username", read_only=True, allow_null=True)

    class Meta:
        model = VehicleParkingRecord
        fields = ["id", "parking_slot", "slot_code", "area_name", "plate_number", "vehicle_type", "entry_time", "exit_time", "recorded_by", "recorded_by_name", "exit_recorded_by", "created_at", "updated_at"]
        read_only_fields = fields
