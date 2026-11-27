from django.contrib.auth import authenticate, get_user_model, login, logout
from django.db import IntegrityError
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .permissions import user_role
from .serializers import AuthUserSerializer, SignUpSerializer


@ensure_csrf_cookie
@api_view(["GET"])
@permission_classes([AllowAny])
def csrf_token(request):
    return Response({"csrfToken": get_token(request)})


@csrf_protect
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    identifier = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", ""))
    if not identifier or not password:
        return Response({"detail": "Enter your username and password."}, status=status.HTTP_400_BAD_REQUEST)

    User = get_user_model()
    username = identifier
    if "@" in identifier:
        user_match = User.objects.filter(email__iexact=identifier).order_by("pk").first()
        username = user_match.get_username() if user_match else identifier
    user = authenticate(request, username=username, password=password)
    if not user or not user.is_active or user_role(user) not in {"administrator", "personnel"}:
        return Response({"detail": "Invalid username or password."}, status=status.HTTP_400_BAD_REQUEST)
    login(request, user)
    return Response({"user": AuthUserSerializer(user).data})


@csrf_protect
@api_view(["POST"])
@permission_classes([AllowAny])
def signup_view(request):
    serializer = SignUpSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    try:
        user = serializer.save()
    except IntegrityError:
        return Response({"detail": "That username or email address is already in use."}, status=status.HTTP_400_BAD_REQUEST)
    login(request, user)
    return Response({"user": AuthUserSerializer(user).data}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    logout(request)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([AllowAny])
def me_view(request):
    if not request.user.is_authenticated:
        return Response({"user": None})
    if user_role(request.user) not in {"administrator", "personnel"}:
        return Response({"user": None})
    return Response({"user": AuthUserSerializer(request.user).data})
