from datetime import datetime, time, timedelta

from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsParkingPersonnel
from parking.models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord
from parking.serializers import ParkingStatusHistorySerializer, VehicleRecordSerializer


def report_window(request):
    today = timezone.localdate()
    start_value = request.query_params.get("date_from")
    end_value = request.query_params.get("date_to")
    start = parse_date(start_value) if start_value else today - timedelta(days=6)
    end = parse_date(end_value) if end_value else today
    if (start_value and start is None) or (end_value and end is None):
        return None, None, "Use YYYY-MM-DD for date filters."
    if end < start:
        return None, None, "date_to must be on or after date_from."
    if (end - start).days > 365:
        return None, None, "Date ranges are limited to 366 days."
    return start, end, None


def report_slots(request):
    slots = ParkingSlot.objects.filter(
        is_active=True,
        parking_area__is_active=True,
    ).filter(
        ~Q(parking_area__area_type=ParkingArea.AreaType.EVENT)
        | Q(parking_area__event_enabled=True)
    )
    area_code = request.query_params.get("area")
    if area_code:
        slots = slots.filter(parking_area__area_code=area_code)
    return slots


@api_view(["GET"])
@permission_classes([IsParkingPersonnel])
def occupancy_report(request):
    start, end, error = report_window(request)
    if error:
        return Response({"detail": error}, status=400)
    slots = list(report_slots(request).select_related("parking_area"))
    slot_ids = [slot.pk for slot in slots]
    start_at = timezone.make_aware(datetime.combine(start, time.min))
    end_at = timezone.make_aware(datetime.combine(end + timedelta(days=1), time.min))
    histories = list(ParkingStatusHistory.objects.filter(parking_slot_id__in=slot_ids, created_at__lt=end_at).order_by("created_at", "id"))
    states = {}
    for history in histories:
        if history.created_at < start_at:
            states[history.parking_slot_id] = history.new_status
    history_by_day = {}
    for history in histories:
        if history.created_at >= start_at:
            day = timezone.localtime(history.created_at).date()
            history_by_day.setdefault(day, []).append(history)

    results = []
    day = start
    while day <= end:
        for slot in slots:
            if slot.pk not in states and day == start and not any(h.parking_slot_id == slot.pk and h.created_at < start_at for h in histories):
                # Slots without earlier history have a known snapshot only on the current day.
                if day == timezone.localdate():
                    states[slot.pk] = slot.status
        for history in history_by_day.get(day, []):
            states[history.parking_slot_id] = history.new_status
        counts = {"available": 0, "occupied": 0, "unverified": 0}
        for state in states.values():
            if state in counts:
                counts[state] += 1
        total = sum(counts.values())
        results.append({
            "date": day.isoformat(),
            "total_slots": total,
            "available_slots": counts["available"],
            "occupied_slots": counts["occupied"],
            "unverified_slots": counts["unverified"],
            "occupancy_percentage": round(counts["occupied"] * 100 / total) if total else 0,
        })
        day += timedelta(days=1)
    return Response(results)


@api_view(["GET"])
@permission_classes([IsParkingPersonnel])
def vehicle_activity_report(request):
    start, end, error = report_window(request)
    if error:
        return Response({"detail": error}, status=400)
    start_at = timezone.make_aware(datetime.combine(start, time.min))
    end_at = timezone.make_aware(datetime.combine(end + timedelta(days=1), time.min))
    records = VehicleParkingRecord.objects.select_related("parking_slot", "parking_slot__parking_area", "recorded_by").filter(entry_time__gte=start_at, entry_time__lt=end_at)
    area = request.query_params.get("area")
    if area:
        records = records.filter(parking_slot__parking_area__area_code=area)
    return Response(VehicleRecordSerializer(records[:1000], many=True).data)


@api_view(["GET"])
@permission_classes([IsParkingPersonnel])
def status_history_report(request):
    start, end, error = report_window(request)
    if error:
        return Response({"detail": error}, status=400)
    start_at = timezone.make_aware(datetime.combine(start, time.min))
    end_at = timezone.make_aware(datetime.combine(end + timedelta(days=1), time.min))
    histories = ParkingStatusHistory.objects.select_related("parking_slot", "parking_slot__parking_area", "updated_by").filter(created_at__gte=start_at, created_at__lt=end_at)
    area = request.query_params.get("area")
    if area:
        histories = histories.filter(parking_slot__parking_area__area_code=area)
    return Response(ParkingStatusHistorySerializer(histories[:1000], many=True).data)
