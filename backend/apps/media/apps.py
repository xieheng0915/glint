from django.apps import AppConfig


class MediaConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.media'
    label = 'media_app'  # 避免和 settings.MEDIA_URL 等冲突
