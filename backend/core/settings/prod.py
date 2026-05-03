"""Production settings - 上线时切到 R2 存储"""
from .base import *  # noqa

DEBUG = False

# ============================================================
# 安全
# ============================================================
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'

# ============================================================
# 对象存储: Cloudflare R2
# ============================================================
STORAGES = {
    'default': {
        'BACKEND': 'storages.backends.s3.S3Storage',
        'OPTIONS': {
            'access_key': env('R2_ACCESS_KEY'),
            'secret_key': env('R2_SECRET_KEY'),
            'bucket_name': env('R2_BUCKET'),
            'endpoint_url': env('R2_ENDPOINT'),
            'region_name': 'auto',
            'custom_domain': env('R2_PUBLIC_DOMAIN'),
            'querystring_auth': False,
            'object_parameters': {
                'CacheControl': 'public, max-age=31536000',
            },
            'default_acl': None,
            'addressing_style': 'virtual',
            'signature_version': 's3v4',
        },
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

# ============================================================
# Logging
# ============================================================
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'json': {
            'format': '{"time":"%(asctime)s","level":"%(levelname)s","logger":"%(name)s","message":"%(message)s"}',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'json',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'INFO',
    },
}
