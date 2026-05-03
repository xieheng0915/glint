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

# 开发时邮件输出到控制台
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
