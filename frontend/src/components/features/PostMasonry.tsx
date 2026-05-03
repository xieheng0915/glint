'use client';

import { Masonry } from 'masonic';
import Image from 'next/image';
import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: string | null;
  cover_aspect_ratio: number;
  author: { id: string; username: string; avatar: string | null };
  like_count: number;
  view_count: number;
}

function PostCard({ data: post }: { index: number; data: Post; width: number }) {
  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group block overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-lg dark:bg-zinc-900"
    >
      {post.cover_image && (
        <div
          className="relative w-full bg-zinc-100 dark:bg-zinc-800"
          style={{ aspectRatio: post.cover_aspect_ratio }}
        >
          <Image
            src={post.cover_image}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      )}
      <div className="p-4">
        <h3 className="line-clamp-2 font-semibold">{post.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-zinc-500">
          {post.excerpt}
        </p>
        <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
          <span>@{post.author.username}</span>
          <span>♡ {post.like_count}</span>
        </div>
      </div>
    </Link>
  );
}

export function PostMasonry() {
  const { data, fetchNextPage, hasNextPage, isFetching } = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: async ({ pageParam }) => {
      const url = pageParam ? `/api/v1/posts/posts/?cursor=${pageParam}` : '/api/v1/posts/posts/';
      const res = await api.get(url);
      return res.data;
    },
    getNextPageParam: (last) => {
      if (!last.next) return undefined;
      const url = new URL(last.next);
      return url.searchParams.get('cursor');
    },
    initialPageParam: null as string | null,
  });

  const posts = data?.pages.flatMap((p) => p.results) ?? [];

  return (
    <div className="container mx-auto px-4 py-8">
      <Masonry
        items={posts}
        columnGutter={16}
        columnWidth={300}
        overscanBy={2}
        render={PostCard}
        onRender={(startIdx, stopIdx, items) => {
          // 滚动到底部时加载下一页
          if (stopIdx >= items.length - 5 && hasNextPage && !isFetching) {
            fetchNextPage();
          }
        }}
      />
      {isFetching && (
        <div className="py-8 text-center text-zinc-500">加载中...</div>
      )}
    </div>
  );
}
