"""媒体处理 Celery 任务"""
import logging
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

logger = logging.getLogger(__name__)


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
    """生成视频预览产物。

    本地开发环境不一定有 CUDA/NVENC, 所以先尝试硬件编码, 再回退到 CPU。
    即使转码失败, 也保留原始视频可播放, 避免上传成功但帖子没有内容。
    """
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

            variants = {}
            processing_warnings = []

            # 截首帧做封面。这个不依赖 GPU, 应优先保证首页有可用 cover。
            thumbnail_result = subprocess.run([
                'ffmpeg', '-y',
                '-i', str(input_path),
                '-vframes', '1',
                '-q:v', '2',
                str(thumbnail),
            ], capture_output=True, text=True)
            if thumbnail_result.returncode == 0 and thumbnail.exists():
                with open(thumbnail, 'rb') as f:
                    path = f'media-variants/{media.id}/thumbnail.jpg'
                    saved = default_storage.save(path, ContentFile(f.read()))
                    variants['thumbnail'] = default_storage.url(saved)
            else:
                processing_warnings.append(
                    thumbnail_result.stderr.strip() or 'thumbnail generation failed'
                )

            # 用 ffprobe 拿时长
            result = subprocess.run([
                'ffprobe', '-v', 'error',
                '-show_entries', 'format=duration',
                '-of', 'default=noprint_wrappers=1:nokey=1',
                str(input_path),
            ], capture_output=True, text=True)
            if result.returncode == 0 and result.stdout.strip():
                media.duration = float(result.stdout.strip())

            dimensions = subprocess.run([
                'ffprobe', '-v', 'error',
                '-select_streams', 'v:0',
                '-show_entries', 'stream=width,height',
                '-of', 'csv=p=0:s=x',
                str(input_path),
            ], capture_output=True, text=True)
            if dimensions.returncode == 0 and 'x' in dimensions.stdout:
                width, height = dimensions.stdout.strip().split('x', 1)
                media.width = int(width)
                media.height = int(height)

            transcode_commands = [
                (
                    'h264_nvenc',
                    [
                        'ffmpeg', '-y',
                        '-i', str(input_path),
                        '-c:v', 'h264_nvenc',
                        '-preset', 'p4',
                        '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2',
                        '-c:a', 'aac',
                        '-b:a', '128k',
                        str(output_720p),
                    ],
                ),
                (
                    'libx264',
                    [
                        'ffmpeg', '-y',
                        '-i', str(input_path),
                        '-c:v', 'libx264',
                        '-preset', 'veryfast',
                        '-crf', '23',
                        '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2',
                        '-c:a', 'aac',
                        '-b:a', '128k',
                        str(output_720p),
                    ],
                ),
            ]

            for encoder, command in transcode_commands:
                transcode_result = subprocess.run(command, capture_output=True, text=True)
                if transcode_result.returncode == 0 and output_720p.exists():
                    with open(output_720p, 'rb') as f:
                        path = f'media-variants/{media.id}/720p.mp4'
                        saved = default_storage.save(path, ContentFile(f.read()))
                        variants['video_720p'] = default_storage.url(saved)
                    break

                processing_warnings.append(
                    f'{encoder}: {transcode_result.stderr.strip()}'
                )
                logger.warning(
                    'Video transcode with %s failed for media %s',
                    encoder,
                    media.id,
                )

            media.variants = variants
            media.status = 'ready'
            media.error_message = (
                ''
                if variants.get('video_720p') or variants.get('thumbnail')
                else '\n'.join(processing_warnings)[:2000]
            )
            media.save()

    except Exception as e:
        # 保留原始视频作为可用资源, 不让帖子因为后处理失败变成空白。
        media.status = 'ready'
        media.error_message = str(e)
        media.save()
        logger.exception('Video processing failed for media %s', media.id)
