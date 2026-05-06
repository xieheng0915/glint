"""Development settings - 本地开发用"""
from .base import *  # noqa

DEBUG = True

# 开发用本地文件存储,不需要 R2 配置
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
    },
}

# Debug toolbar
INSTALLED_APPS += ['debug_toolbar', 'django_extensions']
MIDDLEWARE.insert(2, 'debug_toolbar.middleware.DebugToolbarMiddleware')
INTERNAL_IPS = ['127.0.0.1', 'localhost']

ALLOWED_HOSTS += [
    host for host in [
        'ing-jews-partly-namely.trycloudflare.com',
    ]
    if host not in ALLOWED_HOSTS
]

CORS_ALLOWED_ORIGINS += [
    origin for origin in [
        'https://ing-jews-partly-namely.trycloudflare.com',
    ]
    if origin not in CORS_ALLOWED_ORIGINS
]

# Django admin/API 在非 localhost 域名下提交表单时需要通过 CSRF Origin 校验。
# 如果 tunnel 域名变了，优先更新 .env 里的 CSRF_TRUSTED_ORIGINS。
CSRF_TRUSTED_ORIGINS = env.list('CSRF_TRUSTED_ORIGINS', default=[
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
])
CSRF_TRUSTED_ORIGINS += [
    origin for origin in [
        'https://ing-jews-partly-namely.trycloudflare.com',
    ]
    if origin not in CSRF_TRUSTED_ORIGINS
]

# 开发时邮件输出到控制台
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
