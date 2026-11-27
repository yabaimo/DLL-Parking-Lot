from django.urls import path

from . import views

urlpatterns = [
    path("dashboard/summary/", views.dashboard_summary, name="dashboard-summary"),
    path("parking-areas/", views.parking_areas, name="parking-areas"),
    path("parking-areas/<int:pk>/", views.parking_area_detail, name="parking-area-detail"),
    path("parking-areas/<int:pk>/slots/", views.parking_area_slots, name="parking-area-slots"),
    path("parking-slots/", views.parking_slots, name="parking-slots"),
    path("parking-slots/<int:pk>/", views.parking_slot_detail, name="parking-slot-detail"),
    path("parking-slots/<int:pk>/status/", views.update_slot_status, name="parking-slot-status"),
    path("vehicle-records/", views.vehicle_records, name="vehicle-records"),
    path("vehicle-records/entry/", views.record_vehicle_entry, name="vehicle-entry"),
    path("vehicle-records/<int:pk>/exit/", views.record_vehicle_exit, name="vehicle-exit"),
    path("event-settings/", views.event_settings, name="event-settings"),
    path("event-settings/update/", views.update_event_settings, name="event-settings-update"),
    path("audit-logs/", views.audit_logs, name="audit-logs"),
]
