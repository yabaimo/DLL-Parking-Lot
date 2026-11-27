from datetime import datetime, time, timedelta
import re

from django.db import transaction
from django.db.models import Count, Max, Q
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.permissions import IsAdministrator, IsParkingPersonnel, user_role
from audit.models import AuditLog
from .models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord
from .serializers import ParkingAreaSerializer, ParkingSlotSerializer, ParkingStatusHistorySerializer, VehicleRecordSerializer
from .utils import write_audit


def operational_slots():
    slots = ParkingSlot.objects.filter(is_active=True, parking_area__is_active=True).filter(
        Q(parking_area__area_type__in=[ParkingArea.AreaType.FACULTY, ParkingArea.AreaType.STUDENT])
        | Q(parking_area__area_type=ParkingArea.AreaType.EVENT, parking_area__event_enabled=True)
    )
    if ParkingArea.event_parking_is_enabled():
        slots = slots.exclude(parking_area__area_type=ParkingArea.AreaType.FACULTY)
    return slots


def parking_serializer_context():
    return {"event_mode_enabled": ParkingArea.event_parking_is_enabled()}


@api_view(["GET"])
@permission_classes([AllowAny])
def dashboard_summary(request):
    slots = operational_slots()
    counts = slots.aggregate(
        total=Count("id"),
        available=Count("id", filter=Q(status=ParkingSlot.Status.AVAILABLE)),
        occupied=Count("id", filter=Q(status=ParkingSlot.Status.OCCUPIED)),
        unverified=Count("id", filter=Q(status=ParkingSlot.Status.UNVERIFIED)),
        latest=Max("last_updated_at"),
    )
    latest_area_update = ParkingArea.objects.filter(is_active=True).aggregate(latest=Max("updated_at"))["latest"]
    latest_update = max(value for value in (counts["latest"], latest_area_update) if value is not None) if counts["latest"] or latest_area_update else None
    total = counts["total"] or 0
    occupied = counts["occupied"] or 0
    return Response({
        "total_active_slots": total,
        "available_slots": counts["available"] or 0,
        "occupied_slots": occupied,
        "unverified_slots": counts["unverified"] or 0,
        "occupancy_percentage": round(occupied * 100 / total) if total else 0,
        "last_updated_at": latest_update,
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def parking_areas(request):
    areas = ParkingArea.objects.filter(is_active=True).prefetch_related("slots")
    return Response(ParkingAreaSerializer(areas, many=True, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def parking_area_detail(request, pk):
    try:
        area = ParkingArea.objects.get(pk=pk, is_active=True)
    except ParkingArea.DoesNotExist:
        return Response({"detail": "Parking area not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(ParkingAreaSerializer(area, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def parking_area_slots(request, pk):
    slots = ParkingSlot.objects.filter(parking_area_id=pk, parking_area__is_active=True, is_active=True).select_related("parking_area")
    if not slots.exists():
        if not ParkingArea.objects.filter(pk=pk, is_active=True).exists():
            return Response({"detail": "Parking area not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(ParkingSlotSerializer(slots, many=True, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def parking_slots(request):
    slots = ParkingSlot.objects.filter(parking_area__is_active=True, is_active=True).select_related("parking_area")
    area_code = request.query_params.get("area")
    if area_code:
        slots = slots.filter(parking_area__area_code=area_code)
    return Response(ParkingSlotSerializer(slots, many=True, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def parking_slot_detail(request, pk):
    try:
        slot = ParkingSlot.objects.select_related("parking_area").get(pk=pk, is_active=True, parking_area__is_active=True)
    except ParkingSlot.DoesNotExist:
        return Response({"detail": "Parking slot not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(ParkingSlotSerializer(slot, context=parking_serializer_context()).data)


@api_view(["PATCH"])
@permission_classes([IsParkingPersonnel])
def update_slot_status(request, pk):
    new_status = request.data.get("status")
    if new_status not in ParkingSlot.Status.values:
        return Response({"detail": "Choose Available, Occupied, or Unverified."}, status=status.HTTP_400_BAD_REQUEST)
    remarks = request.data.get("remarks", "")
    if not isinstance(remarks, str):
        return Response({"detail": "Remarks must be text."}, status=status.HTTP_400_BAD_REQUEST)
    remarks = remarks[:500]
    try:
        with transaction.atomic():
            slot = ParkingSlot.objects.select_for_update().select_related("parking_area").get(pk=pk, is_active=True, parking_area__is_active=True)
            if slot.parking_area.area_type == ParkingArea.AreaType.EVENT and not slot.parking_area.event_enabled:
                return Response({"detail": "Event parking is closed."}, status=status.HTTP_409_CONFLICT)
            if slot.parking_area.area_type == ParkingArea.AreaType.FACULTY and ParkingArea.event_parking_is_enabled() and new_status != ParkingSlot.Status.AVAILABLE:
                return Response({"detail": "Front faculty parking is closed while event parking is open."}, status=status.HTTP_409_CONFLICT)
            if new_status == ParkingSlot.Status.AVAILABLE and slot.vehicle_records.filter(exit_time__isnull=True).exists():
                return Response({"detail": "Record the vehicle exit before marking this slot available."}, status=status.HTTP_409_CONFLICT)
            previous = slot.status
            if previous != new_status:
                slot.status = new_status
                slot.last_updated_by = request.user
                slot.save(update_fields=["status", "last_updated_by", "last_updated_at"])
                ParkingStatusHistory.objects.create(parking_slot=slot, previous_status=previous, new_status=new_status, updated_by=request.user, remarks=remarks)
                write_audit(request.user, "slot_status_updated", "parking_slot", slot.pk, f"{slot.slot_code}: {previous} → {new_status}")
    except ParkingSlot.DoesNotExist:
        return Response({"detail": "Parking slot not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(ParkingSlotSerializer(slot, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([IsParkingPersonnel])
def vehicle_records(request):
    records = VehicleParkingRecord.objects.select_related("parking_slot", "parking_slot__parking_area", "recorded_by")
    active = request.query_params.get("active")
    if active == "true":
        records = records.filter(exit_time__isnull=True)
    elif active == "false":
        records = records.filter(exit_time__isnull=False)
    area = request.query_params.get("area")
    if area:
        records = records.filter(parking_slot__parking_area__area_code=area)
    return Response(VehicleRecordSerializer(records[:500], many=True).data)


@api_view(["POST"])
@permission_classes([IsParkingPersonnel])
def record_vehicle_entry(request):
    slot_id = request.data.get("parking_slot")
    plate_value = request.data.get("plate_number", "")
    vehicle_type_value = request.data.get("vehicle_type", "")
    if not isinstance(plate_value, str) or not isinstance(vehicle_type_value, str):
        return Response({"detail": "Enter text for the plate number and vehicle type."}, status=status.HTTP_400_BAD_REQUEST)
    plate = plate_value.strip().upper()
    vehicle_type = vehicle_type_value.strip()[:40]
    try:
        slot_id = int(slot_id)
    except (TypeError, ValueError):
        slot_id = None
    if not slot_id or not re.fullmatch(r"[A-Z0-9 -]{1,24}", plate):
        return Response({"detail": "Select a slot and enter a valid plate number."}, status=status.HTTP_400_BAD_REQUEST)
    if vehicle_type not in {"Car", "Motorcycle", "Other"}:
        return Response({"detail": "Choose Car, Motorcycle, or Other as the vehicle type."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        with transaction.atomic():
            slot = ParkingSlot.objects.select_for_update().select_related("parking_area").get(pk=slot_id, is_active=True, parking_area__is_active=True)
            if slot.parking_area.area_type == ParkingArea.AreaType.EVENT and not slot.parking_area.event_enabled:
                return Response({"detail": "Event parking is closed."}, status=status.HTTP_409_CONFLICT)
            if slot.parking_area.area_type == ParkingArea.AreaType.FACULTY and ParkingArea.event_parking_is_enabled():
                return Response({"detail": "Front faculty parking is closed while event parking is open."}, status=status.HTTP_409_CONFLICT)
            if slot.status != ParkingSlot.Status.AVAILABLE or slot.vehicle_records.filter(exit_time__isnull=True).exists():
                return Response({"detail": "Only an available slot can receive an entry."}, status=status.HTTP_409_CONFLICT)
            record = VehicleParkingRecord.objects.create(parking_slot=slot, plate_number=plate, vehicle_type=vehicle_type, recorded_by=request.user)
            slot.status = ParkingSlot.Status.OCCUPIED
            slot.last_updated_by = request.user
            slot.save(update_fields=["status", "last_updated_by", "last_updated_at"])
            ParkingStatusHistory.objects.create(parking_slot=slot, previous_status=ParkingSlot.Status.AVAILABLE, new_status=ParkingSlot.Status.OCCUPIED, updated_by=request.user, remarks="Vehicle entry recorded")
            write_audit(request.user, "vehicle_entry_recorded", "vehicle_record", record.pk, f"Entry recorded at {slot.slot_code}")
    except ParkingSlot.DoesNotExist:
        return Response({"detail": "Parking slot not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(VehicleRecordSerializer(record).data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsParkingPersonnel])
def record_vehicle_exit(request, pk):
    try:
        with transaction.atomic():
            record = VehicleParkingRecord.objects.select_for_update().select_related("parking_slot", "parking_slot__parking_area").get(pk=pk)
            slot = ParkingSlot.objects.select_for_update().get(pk=record.parking_slot_id)
            is_administrator = user_role(request.user) == "administrator"
            if record.recorded_by_id != request.user.pk and not is_administrator:
                return Response({"detail": "Only the account that recorded this vehicle entry or an administrator can record its exit."}, status=status.HTTP_403_FORBIDDEN)
            if record.exit_time:
                return Response({"detail": "This vehicle already has an exit record."}, status=status.HTTP_409_CONFLICT)
            record.exit_time = timezone.now()
            record.exit_recorded_by = request.user
            record.save(update_fields=["exit_time", "exit_recorded_by", "updated_at"])
            previous = slot.status
            slot.status = ParkingSlot.Status.AVAILABLE
            slot.last_updated_by = request.user
            slot.save(update_fields=["status", "last_updated_by", "last_updated_at"])
            ParkingStatusHistory.objects.create(parking_slot=slot, previous_status=previous, new_status=ParkingSlot.Status.AVAILABLE, updated_by=request.user, remarks="Vehicle exit recorded")
            write_audit(request.user, "vehicle_exit_recorded", "vehicle_record", record.pk, f"Exit recorded from {slot.slot_code}")
    except VehicleParkingRecord.DoesNotExist:
        return Response({"detail": "Vehicle record not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(VehicleRecordSerializer(record).data)


@api_view(["GET"])
@permission_classes([IsParkingPersonnel])
def event_settings(request):
    area = ParkingArea.objects.filter(area_type=ParkingArea.AreaType.EVENT, is_active=True).first()
    if not area:
        return Response({"detail": "Event parking is not configured."}, status=status.HTTP_404_NOT_FOUND)
    return Response(ParkingAreaSerializer(area, context=parking_serializer_context()).data)


@api_view(["PATCH"])
@permission_classes([IsAdministrator])
def update_event_settings(request):
    area = ParkingArea.objects.filter(area_type=ParkingArea.AreaType.EVENT, is_active=True).first()
    if not area:
        return Response({"detail": "Event parking is not configured."}, status=status.HTTP_404_NOT_FOUND)
    enabled = request.data.get("event_enabled")
    if not isinstance(enabled, bool):
        return Response({"detail": "event_enabled must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
    event_name_value = request.data.get("event_name", area.event_name)
    if not isinstance(event_name_value, str):
        return Response({"detail": "Event name must be text."}, status=status.HTTP_400_BAD_REQUEST)
    event_name = event_name_value.strip()[:120]
    if enabled and not event_name:
        return Response({"detail": "Enter an event name before opening event parking."}, status=status.HTTP_400_BAD_REQUEST)
    previous = area.event_enabled
    area.event_enabled = enabled
    area.event_name = event_name if enabled else ""
    area.save(update_fields=["event_enabled", "event_name", "updated_at"])
    if previous != enabled:
        write_audit(request.user, "event_parking_enabled" if enabled else "event_parking_disabled", "parking_area", area.pk, f"Event parking {('enabled' if enabled else 'disabled')}: {event_name}")
    return Response(ParkingAreaSerializer(area, context=parking_serializer_context()).data)


@api_view(["GET"])
@permission_classes([IsAdministrator])
def audit_logs(request):
    logs = AuditLog.objects.select_related("user")[:500]
    return Response([{"id": row.pk, "user": row.user.get_username() if row.user else None, "action": row.action, "entity_type": row.entity_type, "entity_id": row.entity_id, "description": row.description, "created_at": row.created_at} for row in logs])
