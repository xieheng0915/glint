'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { PostGrid } from '@/components/posts/PostGrid';
import { LoadingState } from '@/components/ui/StatusState';
import { cursorFromUrl, getPosts } from '@/lib/api';

export function PostMasonry() {
  const { data, fetchNextPage, hasNextPage, isFetching, isLoading } =
    useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: ({ pageParam }) => getPosts(pageParam),
    getNextPageParam: (last) => cursorFromUrl(last.next),
    initialPageParam: null as string | null,
  });

  const posts = data?.pages.flatMap((p) => p.results) ?? [];

  return (
    <div className="container mx-auto px-4 py-8">
      {isLoading ? <LoadingState label="Loading posts" /> : <PostGrid posts={posts} />}
      {hasNextPage ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetching}
            className="h-11 rounded-full border border-[#d8cde6] bg-white/80 px-6 text-sm font-medium text-[#5d4d76] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Load more
          </button>
        </div>
      ) : null}
      {isFetching && (
        <div className="py-8 text-center text-sm text-[#8a8493]">Loading</div>
      )}
    </div>
  );
}
