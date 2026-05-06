"""Media views - 预签名直传上传流程

工作流:
1. POST /upload/init/   -> 后端生成预签名 URL,返回给前端
2. 前端 PUT 文件直接上传到 S3/R2 (不经过 Django,不消耗后端带宽)
3. POST /upload/complete/ -> 通知后端上传完成,触发 Celery 任务做后处理
"""
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import serializers as drf_serializers
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.shortcuts import get_object_or_404
from urllib.parse import urlparse

from apps.users.permissions import IsPublicUser

from .models import Media
from .tasks import process_image, process_video


class InitiateUploadSerializer(drf_serializers.Serializer):
    filename = drf_serializers.CharField(max_length=255)
    content_type = drf_serializers.CharField(max_length=100)
    file_size = drf_serializers.IntegerField(min_value=1, max_value=500 * 1024 * 1024)  # 500MB
    media_type = drf_serializers.ChoiceField(choices=['image', 'video'])


def build_storage_url(request, value):
    if not value:
        return None

    url = value
    if not url.startswith(('http://', 'https://', '/')):
        try:
            url = default_storage.url(value)
        except Exception:
            url = value

    return url


class InitiateUploadView(APIView):
    permission_classes = [IsPublicUser]

    def post(self, request):
        serializer = InitiateUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # 创建 Media 记录
        media = Media.objects.create(
            owner=request.user,
            media_type=data['media_type'],
            mime_type=data['content_type'],
            file_size=data['file_size'],
            status='uploading',
        )

        file_key = f'uploads/{request.user.id}/{media.id}/{data["filename"]}'

        # 生成预签名 URL
        # 开发环境用本地存储,直接返回相对路径让前端 POST 到 Django
        # 生产环境用 R2,生成真正的预签名 URL
        if hasattr(default_storage, 'bucket'):
            # S3-compatible storage (R2)
            url = default_storage.bucket.meta.client.generate_presigned_url(
                'put_object',
                Params={
                    'Bucket': default_storage.bucket_name,
                    'Key': file_key,
                    'ContentType': data['content_type'],
                },
                ExpiresIn=3600,
            )
            upload_method = 'PUT'
        else:
            # 本地存储 - 用 Django 自己接收
            url = f'/api/v1/media/upload/local/{media.id}/'
            upload_method = 'POST'

        media.original_url = file_key
        media.save(update_fields=['original_url'])

        return Response({
            'media_id': str(media.id),
            'upload_url': url,
            'upload_method': upload_method,
            'file_key': file_key,
        })


class CompleteUploadSerializer(drf_serializers.Serializer):
    media_id = drf_serializers.UUIDField()


class CompleteUploadView(APIView):
    permission_classes = [IsPublicUser]

    def post(self, request):
        serializer = CompleteUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        media = Media.objects.get(id=serializer.validated_data['media_id'], owner=request.user)

        media.status = 'processing'
        media.save(update_fields=['status'])

        # 触发异步处理
        if media.media_type == 'image':
            process_image.delay(str(media.id))
        elif media.media_type == 'video':
            process_video.delay(str(media.id))

        return Response({'status': 'processing', 'media_id': str(media.id)},
                        status=status.HTTP_202_ACCEPTED)


class LocalUploadView(APIView):
    permission_classes = [IsPublicUser]

    def post(self, request, pk):
        media = get_object_or_404(
            Media,
            id=pk,
            owner=request.user,
            status='uploading',
        )
        uploaded_file = request.FILES.get('file')

        if uploaded_file is None:
            if not request.body:
                return Response(
                    {'detail': 'No file was provided.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            filename = media.original_url.rsplit('/', 1)[-1]
            uploaded_file = ContentFile(request.body, name=filename)

        if default_storage.exists(media.original_url):
            default_storage.delete(media.original_url)

        saved_path = default_storage.save(media.original_url, uploaded_file)
        media.original_url = saved_path
        media.file_size = getattr(uploaded_file, 'size', media.file_size)
        media.mime_type = (
            getattr(uploaded_file, 'content_type', None)
            or request.content_type
            or media.mime_type
        )
        media.save(update_fields=['original_url', 'file_size', 'mime_type'])

        return Response({'status': 'uploaded', 'media_id': str(media.id)})


def storage_name_from_url(value):
    if not value:
        return None

    name = value
    if name.startswith(('http://', 'https://')):
        name = urlparse(name).path

    media_url = settings.MEDIA_URL or '/media/'
    if media_url and name.startswith(media_url):
        name = name[len(media_url):]
    elif name.startswith('/'):
        name = name.lstrip('/')

    return name or None


class MediaDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsPublicUser]

    def get_queryset(self):
        return Media.objects.filter(owner=self.request.user)

    def get_serializer_class(self):
        # 简单的 inline serializer
        class MediaSerializer(drf_serializers.ModelSerializer):
            original_url = drf_serializers.SerializerMethodField()

            class Meta:
                model = Media
                fields = ['id', 'media_type', 'status', 'original_url',
                         'variants', 'width', 'height', 'duration',
                         'created_at']

            def get_original_url(self, obj):
                return build_storage_url(self.context.get('request'), obj.original_url)

        return MediaSerializer

    def perform_destroy(self, instance):
        storage_names = [storage_name_from_url(instance.original_url)]
        storage_names.extend(
            storage_name_from_url(value)
            for value in (instance.variants or {}).values()
            if isinstance(value, str)
        )

        for storage_name in {name for name in storage_names if name}:
            if default_storage.exists(storage_name):
                default_storage.delete(storage_name)

        instance.delete()
