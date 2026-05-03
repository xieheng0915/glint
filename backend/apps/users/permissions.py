"""Permissions for public-facing user accounts."""
from rest_framework import permissions


PUBLIC_ACCOUNT_REQUIRED = 'Use a regular account for the public app.'


def is_public_user(user):
    return bool(
        user
        and user.is_authenticated
        and not user.is_staff
        and not user.is_superuser
    )


class IsPublicUser(permissions.BasePermission):
    message = PUBLIC_ACCOUNT_REQUIRED

    def has_permission(self, request, view):
        return is_public_user(request.user)


class PublicUserOrReadOnly(permissions.BasePermission):
    message = PUBLIC_ACCOUNT_REQUIRED

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_public_user(request.user)
