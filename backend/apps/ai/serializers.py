"""Serializers for generated content history."""
from rest_framework import serializers

from .models import GeneratedContent


class GenerateContentSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=4000, trim_whitespace=True)
    mode = serializers.ChoiceField(choices=[choice[0] for choice in GeneratedContent.MODE_CHOICES])
    source_content = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        trim_whitespace=False,
    )
    tone = serializers.ChoiceField(
        choices=[choice[0] for choice in GeneratedContent.TONE_CHOICES],
        required=False,
        allow_null=True,
    )
    language = serializers.ChoiceField(
        choices=[choice[0] for choice in GeneratedContent.LANGUAGE_CHOICES],
        required=False,
        default='en',
    )


class GeneratedContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedContent
        fields = [
            'id',
            'prompt',
            'mode',
            'source_content',
            'tone',
            'language',
            'generated_text',
            'suggestions',
            'created_at',
        ]


class GenerateContentResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedContent
        fields = ['id', 'generated_text', 'suggestions']
