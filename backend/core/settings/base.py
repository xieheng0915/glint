"""
基础 Django 配置，dev/prod 都继承自这里。
"""
import os
from pathlib import Path
import environ
import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration
from sentry_sdk.integrations.celery import CeleryIntegration
from django.urls import reverse_lazy

BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
)
environ.Env.read_env(BASE_DIR.parent / '.env')

# ============================================================
# Core
# ============================================================
SECRET_KEY = env('DJANGO_SECRET_KEY')
DEBUG = env('DJANGO_DEBUG')
ALLOWED_HOSTS = env.list('DJANGO_ALLOWED_HOSTS', default=['*'])
CSRF_TRUSTED_ORIGINS = env.list('CSRF_TRUSTED_ORIGINS', default=[])

if env.bool('DJANGO_TRUST_X_FORWARDED_PROTO', default=False):
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# ============================================================
# Applications
# ============================================================
DJANGO_APPS = [
    'unfold',  # 必须在 django.contrib.admin 之前
    'unfold.contrib.filters',
    'unfold.contrib.forms',
    'unfold.contrib.import_export',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
]

THIRD_PARTY_APPS = [
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'drf_spectacular',
    'django_celery_beat',
    'django_celery_results',
    'django_prometheus',
    'storages',
    'imagekit',
    'import_export',
    'axes',
]

LOCAL_APPS = [
    'apps.users',
    'apps.posts',
    'apps.media',
    'apps.ai',
    'apps.common',
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

# ============================================================
# Middleware
# ============================================================
MIDDLEWARE = [
    'django_prometheus.middleware.PrometheusBeforeMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'axes.middleware.AxesMiddleware',
    'django_prometheus.middleware.PrometheusAfterMiddleware',
]

ROOT_URLCONF = 'core.urls'
WSGI_APPLICATION = 'core.wsgi.application'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# ============================================================
# Database (django-prometheus 包装,自动暴露指标)
# ============================================================
DATABASES = {
    'default': {
        **env.db('DATABASE_URL'),
        'ENGINE': 'django_prometheus.db.backends.postgresql',
        'CONN_MAX_AGE': 0,
        'OPTIONS': {
            'pool': {
                'min_size': 2,
                'max_size': 10,
            },
        },
    }
}

# ============================================================
# Auth
# ============================================================
AUTH_USER_MODEL = 'users.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
     'OPTIONS': {'min_length': 12}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Argon2 是 OWASP 当前推荐的密码哈希
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.Argon2PasswordHasher',
    'django.contrib.auth.hashers.PBKDF2PasswordHasher',
]

AUTHENTICATION_BACKENDS = [
    'axes.backends.AxesStandaloneBackend',  # 必须在最前
    'django.contrib.auth.backends.ModelBackend',
]

# 防暴力破解
AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = 1  # hours

# ============================================================
# DRF
# ============================================================
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.CursorPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '60/min',
        'user': '300/min',
    },
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'Glint API',
    'DESCRIPTION': 'API for the blog platform',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'COMPONENT_SPLIT_REQUEST': True,
}

from datetime import timedelta
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
}

# ============================================================
# CORS
# ============================================================
CORS_ALLOWED_ORIGINS = env.list('CORS_ALLOWED_ORIGINS', default=[])
CORS_ALLOW_CREDENTIALS = True

# ============================================================
# Cache (Redis)
# ============================================================
CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': env('REDIS_URL'),
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
        },
    }
}

# ============================================================
# Celery
# ============================================================
CELERY_BROKER_URL = env('CELERY_BROKER_URL')
CELERY_RESULT_BACKEND = env('CELERY_RESULT_BACKEND')
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TIMEZONE = 'UTC'
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_TIME_LIMIT = 30 * 60  # 30 minutes (for video transcoding)
CELERY_BEAT_SCHEDULER = 'django_celery_beat.schedulers:DatabaseScheduler'

# ============================================================
# Static & Media
# ============================================================
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ============================================================
# I18N
# ============================================================
LANGUAGE_CODE = 'zh-hans'
TIME_ZONE = 'Asia/Tokyo'
USE_I18N = True
USE_TZ = True

# ============================================================
# Sentry
# ============================================================
SENTRY_DSN = env('SENTRY_DSN_BACKEND', default='')
if SENTRY_DSN:
    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration(), CeleryIntegration()],
        traces_sample_rate=0.1,
        profiles_sample_rate=0.1,
        send_default_pii=False,
    )

# ============================================================
# Unfold (Admin theme)
# ============================================================
UNFOLD = {
    'SITE_TITLE': 'Glint Admin',
    'SITE_HEADER': 'Glint',
    'SITE_ICON': f'{STATIC_URL}glint/icon.svg',
    'SITE_FAVICONS': [
        {
            'rel': 'icon',
            'href': f'{STATIC_URL}glint/icon.svg',
            'type': 'image/svg+xml',
        },
    ],
    'STYLES': [
        f'{STATIC_URL}glint/admin.css',
    ],
    'SHOW_HISTORY': True,
    'SHOW_VIEW_ON_SITE': True,
    'SIDEBAR': {
        'show_search': True,
        'command_search': True,
        'show_all_applications': False,
        'navigation': [
            {
                'title': '内容管理',
                'separator': True,
                'items': [
                    {
                        'title': '帖子',
                        'icon': 'article',
                        'link': reverse_lazy('admin:posts_post_changelist'),
                    },
                    {
                        'title': '标签',
                        'icon': 'sell',
                        'link': reverse_lazy('admin:posts_tag_changelist'),
                    },
                    {
                        'title': '分类',
                        'icon': 'category',
                        'link': reverse_lazy('admin:posts_category_changelist'),
                    },
                    {
                        'title': '评论',
                        'icon': 'forum',
                        'link': reverse_lazy('admin:posts_comment_changelist'),
                    },
                    {
                        'title': '媒体',
                        'icon': 'perm_media',
                        'link': reverse_lazy('admin:media_app_media_changelist'),
                    },
                ],
            },
            {
                'title': '用户与权限',
                'separator': True,
                'items': [
                    {
                        'title': '用户',
                        'icon': 'group',
                        'link': reverse_lazy('admin:users_user_changelist'),
                    },
                    {
                        'title': '关注关系',
                        'icon': 'person_add',
                        'link': reverse_lazy('admin:users_follow_changelist'),
                    },
                    {
                        'title': '权限组',
                        'icon': 'admin_panel_settings',
                        'link': reverse_lazy('admin:auth_group_changelist'),
                    },
                ],
            },
            {
                'title': '数据看板',
                'separator': True,
                'items': [
                    {
                        'title': '用户数据',
                        'icon': 'monitoring',
                        'link': reverse_lazy('admin:users_user_changelist'),
                    },
                    {
                        'title': '帖子数据',
                        'icon': 'query_stats',
                        'link': reverse_lazy('admin:posts_post_changelist'),
                    },
                    {
                        'title': '点赞明细',
                        'icon': 'favorite',
                        'link': reverse_lazy('admin:posts_like_changelist'),
                    },
                    {
                        'title': '收藏明细',
                        'icon': 'star',
                        'link': reverse_lazy('admin:posts_bookmark_changelist'),
                    },
                ],
            },
            {
                'title': '模板',
                'separator': True,
                'items': [
                    {
                        'title': '全局模板',
                        'icon': 'wallpaper',
                        'link': reverse_lazy('admin:users_globaltemplate_changelist'),
                    },
                    {
                        'title': '用户模板',
                        'icon': 'image',
                        'link': reverse_lazy('admin:users_usertemplate_changelist'),
                    },
                ],
            },
            {
                'title': '访问审计',
                'separator': True,
                'items': [
                    {
                        'title': '访问尝试',
                        'icon': 'login',
                        'link': reverse_lazy('admin:axes_accessattempt_changelist'),
                    },
                    {
                        'title': '访问失败',
                        'icon': 'report',
                        'link': reverse_lazy('admin:axes_accessfailurelog_changelist'),
                    },
                    {
                        'title': '后台操作日志',
                        'icon': 'history',
                        'link': reverse_lazy('admin:admin_logentry_changelist'),
                    },
                ],
            },
            {
                'title': '定期任务',
                'separator': True,
                'items': [
                    {
                        'title': '自动归档策略',
                        'icon': 'archive',
                        'link': reverse_lazy('admin:posts_autoarchivepolicy_changelist'),
                    },
                    {
                        'title': 'Celery 任务',
                        'icon': 'schedule',
                        'link': reverse_lazy('admin:django_celery_beat_periodictask_changelist'),
                    },
                    {
                        'title': 'Crontab 计划',
                        'icon': 'calendar_month',
                        'link': reverse_lazy('admin:django_celery_beat_crontabschedule_changelist'),
                    },
                    {
                        'title': '间隔计划',
                        'icon': 'timer',
                        'link': reverse_lazy('admin:django_celery_beat_intervalschedule_changelist'),
                    },
                ],
            },
        ],
    },
    'COLORS': {
        'primary': {
            '50': '250 245 255',
            '500': '124 58 237',
            '600': '109 40 217',
            '900': '76 29 149',
        },
    },
}
