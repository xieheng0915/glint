"""Serializers for users, auth, and public profiles."""
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework.exceptions import AuthenticationFailed
from rest_framework import serializers
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.settings import api_settings

from .permissions import PUBLIC_ACCOUNT_REQUIRED, is_public_user

User = get_user_model()


def build_file_url(request, file_field):
    if not file_field:
        return None

    url = file_field.url
    if request is None:
        return url
    return request.build_absolute_uri(url)


class AuthorMiniSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar', 'is_verified']

    def get_avatar(self, obj):
        return build_file_url(self.context.get('request'), obj.avatar)


class UserProfileSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    post_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'bio',
            'avatar',
            'is_verified',
            'follower_count',
            'following_count',
            'post_count',
            'is_following',
        ]

    def get_avatar(self, obj):
        return build_file_url(self.context.get('request'), obj.avatar)

    def get_follower_count(self, obj):
        return obj.followers.count()

    def get_following_count(self, obj):
        return obj.following.count()

    def get_post_count(self, obj):
        return obj.posts.filter(status='published').count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False

        if request.user.pk == obj.pk:
            return False

        return obj.followers.filter(follower=request.user).exists()


class CurrentUserSerializer(UserProfileSerializer):
    class Meta(UserProfileSerializer.Meta):
        fields = UserProfileSerializer.Meta.fields + ['email']


class PublicTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if not is_public_user(self.user):
            raise AuthenticationFailed(PUBLIC_ACCOUNT_REQUIRED)
        return data


class PublicTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = self.token_class(attrs['refresh'])
        user_id = refresh.get(api_settings.USER_ID_CLAIM)
        user_field = api_settings.USER_ID_FIELD
        user = User.objects.filter(**{user_field: user_id}).first()

        if not is_public_user(user):
            raise AuthenticationFailed(PUBLIC_ACCOUNT_REQUIRED)

        return super().validate(attrs)


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['username', 'bio', 'avatar']
        extra_kwargs = {
            'username': {'required': False},
            'bio': {'required': False, 'allow_blank': True},
            'avatar': {'required': False, 'allow_null': True},
        }

    def validate_username(self, value):
        user = self.context['request'].user
        if User.objects.exclude(pk=user.pk).filter(username=value).exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return value


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            password=validated_data['password'],
        )
