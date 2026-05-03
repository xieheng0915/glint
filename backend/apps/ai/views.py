"""API views for generated content."""
from rest_framework import generics, permissions, status
from rest_framework.pagination import CursorPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import GeneratedContent
from .serializers import (
    GenerateContentResponseSerializer,
    GenerateContentSerializer,
    GeneratedContentSerializer,
)
from .services import generate_content


class GeneratedContentCursorPagination(CursorPagination):
    page_size = 20
    ordering = '-created_at'
    cursor_query_param = 'cursor'


class GenerateContentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = GenerateContentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        generated_text, suggestions = generate_content(
            prompt=data['prompt'],
            mode=data['mode'],
            source_content=data.get('source_content') or '',
            tone=data.get('tone'),
            language=data.get('language', 'en'),
        )
        item = GeneratedContent.objects.create(
            user=request.user,
            prompt=data['prompt'],
            mode=data['mode'],
            source_content=data.get('source_content') or None,
            tone=data.get('tone'),
            language=data.get('language', 'en'),
            generated_text=generated_text,
            suggestions=suggestions,
        )
        return Response(
            GenerateContentResponseSerializer(item).data,
            status=status.HTTP_201_CREATED,
        )


class GeneratedContentListView(generics.ListAPIView):
    serializer_class = GeneratedContentSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = GeneratedContentCursorPagination

    def get_queryset(self):
        return GeneratedContent.objects.filter(user=self.request.user)


class GeneratedContentDetailView(generics.DestroyAPIView):
    serializer_class = GeneratedContentSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'
    lookup_url_kwarg = 'id'

    def get_queryset(self):
        return GeneratedContent.objects.filter(user=self.request.user)
