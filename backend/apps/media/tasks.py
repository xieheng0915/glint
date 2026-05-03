"""媒体处理 Celery 任务"""
import subprocess
import tempfile
from pathlib import Path
from celery import shared_task
from django.conf import settings
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from PIL import Image
import io

from .models import Media


@shared_task
def process_image(media_id):
    """生成多尺寸缩略图"""
    media = Media.objects.get(id=media_id)
    media.status = 'processing'
    media.save(update_fields=['status'])

    try:
        # 从 storage 读原图
        with default_storage.open(media.original_url) as f:
            img = Image.open(f)
            img.load()

        media.width, media.height = img.size

        # 生成 3 个尺寸
        sizes = {'thumbnail_200': 200, 'medium_800': 800, 'large_1600': 1600}
        variants = {}

        for variant_name, max_size in sizes.items():
            if max(img.size) <= max_size and variant_name != 'thumbnail_200':
                continue  # 原图小于这个尺寸,跳过

            resized = img.copy()
            resized.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

            buffer = io.BytesIO()
            resized.save(buffer, format='WEBP', quality=85)
            buffer.seek(0)

            path = f'media-variants/{media.id}/{variant_name}.webp'
            saved_path = default_storage.save(path, ContentFile(buffer.read()))
            variants[variant_name] = default_storage.url(saved_path)

        media.variants = variants
        media.status = 'ready'
        media.save()

    except Exception as e:
        media.status = 'failed'
        media.error_message = str(e)
        media.save()
        raise


@shared_task
def process_video(media_id):
    """视频转码 - 利用 GPU 加速 (NVENC)"""
    media = Media.objects.get(id=media_id)
    media.status = 'processing'
    media.save(update_fields=['status'])

    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmpdir = Path(tmpdir)
            input_path = tmpdir / 'input'
            output_720p = tmpdir / 'output_720p.mp4'
            thumbnail = tmpdir / 'thumb.jpg'

            # 下载到临时文件
            with default_storage.open(media.original_url) as src, \
                 open(input_path, 'wb') as dst:
                dst.write(src.read())

            # 用 NVIDIA NVENC 硬件编码 (这台 NVIDIA station 优势)
            # 如果没有 GPU, 改成 -c:v libx264
            subprocess.run([
                'ffmpeg', '-y',
                '-i', str(input_path),
                '-c:v', 'h264_nvenc',  # NVENC GPU 编码
                '-preset', 'p4',
                '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease',
                '-c:a', 'aac',
                '-b:a', '128k',
                str(output_720p),
            ], check=True)

            # 截首帧做封面
            subprocess.run([
                'ffmpeg', '-y',
                '-i', str(input_path),
                '-vframes', '1',
                '-q:v', '2',
                str(thumbnail),
            ], check=True)

            # 用 ffprobe 拿时长
            result = subprocess.run([
                'ffprobe', '-v', 'error',
                '-show_entries', 'format=duration',
                '-of', 'default=noprint_wrappers=1:nokey=1',
                str(input_path),
            ], capture_output=True, text=True, check=True)
            media.duration = float(result.stdout.strip())

            # 上传产物到 storage
            variants = {}
            with open(output_720p, 'rb') as f:
                path = f'media-variants/{media.id}/720p.mp4'
                saved = default_storage.save(path, ContentFile(f.read()))
                variants['video_720p'] = default_storage.url(saved)

            with open(thumbnail, 'rb') as f:
                path = f'media-variants/{media.id}/thumbnail.jpg'
                saved = default_storage.save(path, ContentFile(f.read()))
                variants['thumbnail'] = default_storage.url(saved)

            media.variants = variants
            media.status = 'ready'
            media.save()

    except Exception as e:
        media.status = 'failed'
        media.error_message = str(e)
        media.save()
        raise
