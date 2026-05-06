"""API views for auth, profiles, and following."""
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.posts.models import Post
from apps.posts.serializers import PostListSerializer
from apps.posts.views import PostCursorPagination

from .models import Follow, GlobalTemplate, UserTemplate
from .permissions import IsPublicUser
from .serializers import (
    CurrentUserSerializer,
    GlobalTemplateSerializer,
    ProfileUpdateSerializer,
    PublicTokenObtainPairSerializer,
    PublicTokenRefreshSerializer,
    RegisterSerializer,
    UserTemplateSerializer,
    UserProfileSerializer,
)

User = get_user_model()


class PublicTokenObtainPairView(TokenObtainPairView):
    serializer_class = PublicTokenObtainPairSerializer


class PublicTokenRefreshView(TokenRefreshView):
    serializer_class = PublicTokenRefreshSerializer


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class CurrentUserView(generics.RetrieveAPIView):
    serializer_class = CurrentUserSerializer
    permission_classes = [IsPublicUser]

    def get_object(self):
        return self.request.user


class ProfileView(APIView):
    permission_classes = [IsPublicUser]

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(CurrentUserSerializer(request.user, context={'request': request}).data)


class MyTemplatesView(generics.ListCreateAPIView):
    serializer_class = UserTemplateSerializer
    permission_classes = [IsPublicUser]
    parser_classes = [MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        return UserTemplate.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class GlobalTemplateListView(generics.ListAPIView):
    serializer_class = GlobalTemplateSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return GlobalTemplate.objects.filter(is_active=True).order_by('sort_order', 'name')


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.AllowAny]
    lookup_url_kwarg = 'username'

    def get_queryset(self):
        return User.objects.all()

    def get_object(self):
        return get_object_or_404(self.get_queryset(), username=self.kwargs['username'])


class UserPostsView(generics.ListAPIView):
    serializer_class = PostListSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = PostCursorPagination

    def get_queryset(self):
        user = get_object_or_404(User, username=self.kwargs['username'])
        return (
            Post.objects.filter(author=user, status='published')
            .select_related('author', 'category', 'cover_media')
            .prefetch_related('tags')
        )


class FollowToggleView(APIView):
    permission_classes = [IsPublicUser]

    def post(self, request, username):
        target = get_object_or_404(User, username=username)
        if target.pk == request.user.pk:
            return Response(
                {'detail': 'You cannot follow yourself.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        follow, created = Follow.objects.get_or_create(
            follower=request.user,
            following=target,
        )
        if created:
            following = True
        else:
            follow.delete()
            following = False

        return Response(
            {
                'following': following,
                'follower_count': target.followers.count(),
            }
        )
