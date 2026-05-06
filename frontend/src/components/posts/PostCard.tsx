'use client';

import { Eye, Heart, PlayCircle, Star } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { compactNumber } from '@/lib/format';
import {
  togglePostBookmark,
  togglePostLike,
  type PostCard as PostCardType,
} from '@/lib/api';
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
  const queryClient = useQueryClient();
  const aspectRatio = post.cover_aspect_ratio || 1.18;
  const isCoverOnly = variant === 'coverOnly';
  const isNight = tone === 'night';
  const [liked, setLiked] = useState(Boolean(post.liked_by_me));
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [bookmarked, setBookmarked] = useState(Boolean(post.bookmarked_by_me));
  const [bookmarkCount, setBookmarkCount] = useState(post.bookmark_count);

  useEffect(() => {
    setLiked(Boolean(post.liked_by_me));
    setLikeCount(post.like_count);
    setBookmarked(Boolean(post.bookmarked_by_me));
    setBookmarkCount(post.bookmark_count);
  }, [post.bookmark_count, post.bookmarked_by_me, post.like_count, post.liked_by_me]);

  const likeMutation = useMutation({
    mutationFn: () => togglePostLike(post.slug),
    onSuccess: (data) => {
      setLiked(data.liked);
      setLikeCount(data.like_count);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['post', post.slug] });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: () => togglePostBookmark(post.slug),
    onSuccess: (data) => {
      setBookmarked(data.bookmarked);
      setBookmarkCount(data.bookmark_count);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['post', post.slug] });
    },
  });

  return (
    <article
      className={cn(
        'group block min-w-0 transition hover:-translate-y-0.5',
        isCoverOnly
          ? 'w-full bg-transparent shadow-none ring-0'
          : 'overflow-hidden rounded-[18px] bg-white shadow-[0_12px_34px_rgba(68,54,86,0.11)] ring-1 ring-[#e8e0ef] hover:shadow-[0_16px_46px_rgba(68,54,86,0.15)]',
        className,
      )}
    >
      <Link href={`/posts/${post.slug}`} className="block">
        <div
          className={cn(
            'relative overflow-hidden bg-[#eeeaf4]',
            isCoverOnly ? 'rounded-[18px]' : 'rounded-[18px]',
          )}
          style={{ aspectRatio }}
        >
          {post.cover_image ? (
            <img
              src={post.cover_image}
              alt={post.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : post.cover_media_type === 'video' ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#1b1426,#4d3b74)] px-3 text-center text-white">
              <PlayCircle
                className={cn(isCoverOnly ? 'h-8 w-8' : 'h-12 w-12', 'text-white/88')}
                aria-hidden="true"
              />
              <span className={cn('line-clamp-2 font-medium text-white/82', isCoverOnly ? 'text-xs' : 'text-sm')}>
                {post.title}
              </span>
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#f2edf7,#e7f0f4)] text-sm text-[#8b8494]">
              No cover
            </div>
          )}
        </div>

        <div className={cn(isCoverOnly ? 'px-1.5 pt-2' : 'px-4 pt-4')}>
          {!isCoverOnly ? (
            <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-[#2f2938]">
              {post.title}
            </h3>
          ) : null}
          {post.excerpt ? (
            <p
              className={cn(
                'line-clamp-2',
                isCoverOnly ? 'text-xs leading-5' : 'text-sm leading-6',
                !isCoverOnly ? 'mt-2' : '',
                isCoverOnly && isNight ? 'text-white/70' : 'text-[#746f7d]',
              )}
            >
              {post.excerpt}
            </p>
          ) : null}
        </div>
      </Link>

      <div
        className={cn(
          'flex items-center justify-between text-xs',
          isCoverOnly ? 'mt-2 gap-2 px-1.5' : 'mt-3 gap-3 px-4 pb-4',
          isCoverOnly && isNight ? 'text-white/72' : 'text-[#8a8493]',
        )}
      >
        <Link
          href={`/posts/${post.slug}`}
          className={cn(
            'flex min-w-0 items-center transition hover:text-[#7352bb]',
            isCoverOnly ? 'gap-1.5' : 'gap-2',
          )}
        >
          <Avatar
            alt={post.author.username}
            src={post.author.avatar}
            size="sm"
            className={isCoverOnly ? 'h-6 w-6' : undefined}
          />
          <span className={cn('truncate', isCoverOnly ? 'max-w-[4.5rem]' : '')}>
            {post.author.username}
          </span>
        </Link>
        <span className={cn('flex shrink-0 items-center', isCoverOnly ? 'gap-1.5' : 'gap-3')}>
          <button
            type="button"
            onClick={() => likeMutation.mutate()}
            disabled={likeMutation.isPending}
            className="inline-flex items-center gap-1 transition hover:text-[#cc6d86] disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={liked ? 'Unlike post' : 'Like post'}
          >
            <Heart
              className={cn(isCoverOnly ? 'h-3.5 w-3.5' : 'h-4 w-4', liked ? 'fill-current text-[#cc6d86]' : '')}
              aria-hidden="true"
            />
            {compactNumber(likeCount)}
          </button>
          <button
            type="button"
            onClick={() => bookmarkMutation.mutate()}
            disabled={bookmarkMutation.isPending}
            className="inline-flex items-center gap-1 transition hover:text-[#7d5cc6] disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark post'}
          >
            <Star
              className={cn(isCoverOnly ? 'h-3.5 w-3.5' : 'h-4 w-4', bookmarked ? 'fill-current text-[#a995cc]' : '')}
              aria-hidden="true"
            />
            {compactNumber(bookmarkCount)}
          </button>
          <span className="inline-flex items-center gap-1">
            <Eye className={cn(isCoverOnly ? 'h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden="true" />
            {compactNumber(post.view_count)}
          </span>
        </span>
      </div>
    </article>
  );
}
