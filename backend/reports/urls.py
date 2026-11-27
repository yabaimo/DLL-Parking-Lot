from django.urls import path

from . import views

urlpatterns = [
    path("occupancy/", views.occupancy_report, name="report-occupancy"),
    path("vehicle-activity/", views.vehicle_activity_report, name="report-vehicle-activity"),
    path("status-history/", views.status_history_report, name="report-status-history"),
]
