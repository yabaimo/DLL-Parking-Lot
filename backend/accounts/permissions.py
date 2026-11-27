from rest_framework.permissions import BasePermission


def user_role(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return "administrator"
    try:
        return user.profile.role
    except AttributeError:
        return None


class IsParkingPersonnel(BasePermission):
    def has_permission(self, request, view):
        return user_role(request.user) in {"administrator", "personnel"}


class IsAdministrator(BasePermission):
    def has_permission(self, request, view):
        return user_role(request.user) == "administrator"
