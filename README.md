# Glint — 内容创作社区

瀑布流式博客平台，支持图片/视频上传、用户管理、内容创作。

## 技术栈

- **前台**: Next.js 15 + React 19 + TypeScript + Tailwind 4 + shadcn/ui
- **瀑布流**: masonic (虚拟化)
- **后端**: Django 5.1 + DRF + drf-spectacular (OpenAPI)
- **Admin**: Django Admin + Unfold 主题
- **数据库**: PostgreSQL 16
- **缓存/队列**: Redis 7 + Celery
- **对象存储**: 开发本地，生产 Cloudflare R2
- **媒体处理**: Pillow (图) + FFmpeg+NVENC (视频)
- **监控**: Sentry + Prometheus + Grafana + OpenTelemetry

## 快速启动

### 前置要求

- Docker + Docker Compose
- Node 20+ (本地前端开发)
- Python 3.12+ (本地后端开发)

### 第一次启动

```bash
# 1. 复制环境变量模板
cp .env.example .env
# 编辑 .env，至少填一个随机的 DJANGO_SECRET_KEY
s
# 2. 启动所有服务
docker compose up -d

# 3. 等待 30 秒后初始化数据库
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py createsuperuser
```

### 访问

- 前台:        http://localhost:3000
- Django Admin: http://localhost:8000/admin/
- API 文档:    http://localhost:8000/api/docs/
- Grafana:    http://localhost:3001 (admin/admin)
- Prometheus: http://localhost:9090

### 同步前端类型

每次后端 API 变更后，在 `frontend/` 目录跑：

```bash
npm run generate-types
```

## 项目结构

```
glint/
├── backend/                # Django + DRF
│   ├── core/              # 项目配置 (settings, urls, celery)
│   ├── apps/              # 业务应用
│   │   ├── users/         # 用户、认证
│   │   ├── posts/         # 文章
│   │   ├── media/         # 媒体上传
│   │   └── common/        # 共享工具
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/              # Next.js
│   ├── src/
│   │   ├── app/          # App Router 页面
│   │   ├── components/   # UI + 业务组件
│   │   ├── lib/          # API 客户端、工具
│   │   ├── types/        # 自动生成的 API 类型
│   │   └── hooks/        # 自定义 hooks
│   └── package.json
├── infra/                # 基础设施配置
│   ├── prometheus/
│   ├── grafana/
│   ├── otel-collector/
│   └── caddy/            # 生产反向代理
└── docker-compose.yml
```

## 开发节奏

- Week 1: 脚手架 + 数据模型
- Week 2: Django Admin 配置 + DRF API
- Week 3: 前台瀑布流 + 文章页
- Week 4: 上传 + 媒体处理 (Celery + FFmpeg)
- Week 5: 用户系统 (JWT + OAuth)
- Week 6: 监控 + 部署

## 测试用账号
- 前台： helen@glint.local,  name' helen_pub, passwd: testpasswd
- 后台:  xieheng0915@gmail.com name:helen, passwd: admin
