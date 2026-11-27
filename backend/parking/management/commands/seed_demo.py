from django.core.management.base import BaseCommand
from django.db import transaction

from parking.models import ParkingArea, ParkingSlot, ParkingStatusHistory, VehicleParkingRecord


class Command(BaseCommand):
    help = "Create the finalized design's demonstration parking areas, slots, status history, and fictional vehicle records."

    @transaction.atomic
    def handle(self, *args, **options):
        front, _ = ParkingArea.objects.get_or_create(
            area_code="front-faculty",
            defaults={"area_name": "Front Faculty Parking", "area_type": ParkingArea.AreaType.FACULTY, "description": "Confirmed 11 slot layout from the finalized design."},
        )
        event, _ = ParkingArea.objects.get_or_create(
            area_code="event-overflow",
            defaults={"area_name": "Event / Overflow Parking", "area_type": ParkingArea.AreaType.EVENT, "description": "Eight provisional demo slots shown closed in the finalized design.", "event_enabled": False},
        )

        front_slots = [
            ("FF-01", "available", 350, 389), ("FF-02", "occupied", 478, 389), ("FF-03", "available", 606, 389),
            ("FF-04", "occupied", 350, 451), ("FF-05", "occupied", 478, 451), ("FF-06", "available", 606, 451),
            ("FF-07", "occupied", 350, 513), ("FF-08", "available", 478, 513), ("FF-09", "occupied", 606, 513),
            ("FF-10", "occupied", 350, 575), ("FF-11", "available", 478, 575),
        ]
        created_slots = []
        for order, (code, initial_status, x, y) in enumerate(front_slots, start=1):
            slot, created = ParkingSlot.objects.get_or_create(
                parking_area=front,
                slot_code=code,
                defaults={"status": initial_status, "position_x": x, "position_y": y, "display_order": order},
            )
            created_slots.append((slot, created))

        event_positions = [(264 + i * 79, 260) for i in range(8)]
        for order, (code, (x, y)) in enumerate(zip((f"EP-{i:02}" for i in range(1, 9)), event_positions), start=1):
            ParkingSlot.objects.get_or_create(
                parking_area=event,
                slot_code=code,
                defaults={"status": ParkingSlot.Status.AVAILABLE, "position_x": x, "position_y": y, "display_order": order},
            )

        for slot, created in created_slots:
            if created:
                ParkingStatusHistory.objects.create(parking_slot=slot, previous_status=None, new_status=slot.status, remarks="Demo seed baseline")
                if slot.status == ParkingSlot.Status.OCCUPIED:
                    number = int(slot.slot_code[-2:])
                    VehicleParkingRecord.objects.get_or_create(
                        parking_slot=slot,
                        exit_time__isnull=True,
                        defaults={"plate_number": f"DEMO-{number:03}", "vehicle_type": "Car"},
                    )

        self.stdout.write(self.style.SUCCESS(
            f"Demo data ready: {front.slots.count()} Front Faculty slots and {event.slots.count()} closed provisional event slots. No user credentials were created."
        ))
