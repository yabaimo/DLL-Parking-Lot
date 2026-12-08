from django.conf import settings
from django.http import FileResponse
from django.urls import re_path
from django.views.decorators.http import require_safe

from .urls import urlpatterns as django_urlpatterns


@require_safe
def frontend(request):
    return FileResponse((settings.FRONTEND_DIST / "index.html").open("rb"))


urlpatterns = [
    *django_urlpatterns,
    re_path(r"^(?!(?:admin|api|static|assets)(?:/|$)).*$", frontend),
]
