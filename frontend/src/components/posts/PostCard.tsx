import { Eye, Heart, Star } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import { compactNumber } from '@/lib/format';
import type { PostCard as PostCardType } from '@/lib/api';
import { cn } from '@/lib/utils';

type PostCardProps = {
  post: PostCardType;
  className?: string;
  tone?: 'day' | 'night';
  variant?: 'default' | 'coverOnly';
};

export function PostCard({
  post,
  className,
  tone = 'day',
  variant = 'default',
}: PostCardProps) {
  const aspectRatio = post.cover_aspect_ratio || 1.18;
  const isCoverOnly = variant === 'coverOnly';
  const isNight = tone === 'night';

  return (
    <Link
      href={`/posts/${post.slug}`}
      className={cn(
        'group mb-7 block break-inside-avoid transition hover:-translate-y-0.5',
        isCoverOnly
          ? 'bg-transparent shadow-none ring-0'
          : 'overflow-hidden rounded-[8px] bg-white shadow-[0_14px_42px_rgba(68,54,86,0.12)] ring-1 ring-[#e8e0ef] hover:shadow-[0_18px_54px_rgba(68,54,86,0.16)]',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-[#eeeaf4]',
          isCoverOnly ? 'rounded-[8px]' : '',
        )}
        style={{ aspectRatio }}
      >
        {post.cover_image ? (
          <img
            src={post.cover_image}
            alt={post.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#f2edf7,#e7f0f4)] text-sm text-[#8b8494]">
            No cover
          </div>
        )}
      </div>

      <div className={cn(isCoverOnly ? 'px-1 pt-3' : 'p-4')}>
        <h3
          className={cn(
            'line-clamp-2 font-semibold leading-snug',
            isCoverOnly ? 'text-[17px]' : 'text-lg',
            isCoverOnly && isNight ? 'text-white' : 'text-[#2f2938]',
          )}
        >
          {post.title}
        </h3>
        {post.excerpt ? (
          <p
            className={cn(
              'mt-2 line-clamp-2 text-sm leading-6',
              isCoverOnly && isNight ? 'text-white/70' : 'text-[#746f7d]',
            )}
          >
            {post.excerpt}
          </p>
        ) : null}

        <div
          className={cn(
            'mt-3 flex items-center justify-between gap-3 text-xs',
            isCoverOnly && isNight ? 'text-white/72' : 'text-[#8a8493]',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Avatar alt={post.author.username} src={post.author.avatar} size="sm" />
            <span className="truncate">{post.author.username}</span>
          </span>
          <span className="flex shrink-0 items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-4 w-4" aria-hidden="true" />
              {compactNumber(post.like_count)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4" aria-hidden="true" />
              {post.category?.name ?? 'Post'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {compactNumber(post.view_count)}
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
