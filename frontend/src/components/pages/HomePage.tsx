'use client';

import {
  Bookmark,
  Clock,
  Compass,
  Home,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { PostGrid } from '@/components/posts/PostGrid';
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  cursorFromUrl,
  getApiErrorMessage,
  getCategories,
  getPosts,
  getTags,
} from '@/lib/api';

const primaryNav = [
  { label: 'Home', icon: Home },
  { label: 'Discover', icon: Compass },
  { label: 'Following', icon: Users },
  { label: 'Saved', icon: Bookmark },
  { label: 'Later', icon: Clock },
];

export function HomePage() {
  const postsQuery = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: ({ pageParam }) => getPosts(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => cursorFromUrl(lastPage.next),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
  });

  const posts = postsQuery.data?.pages.flatMap((page) => page.results) ?? [];
  const categories = categoriesQuery.data ?? [];
  const tags = tagsQuery.data ?? [];

  return (
    <main className="mx-auto grid min-w-[1024px] max-w-[1840px] grid-cols-[330px_1fr] gap-10 px-8 py-8">
      <aside className="glint-panel sticky top-28 h-[calc(100vh-8.5rem)] rounded-[8px] p-5">
        <div className="flex items-center gap-3 rounded-full border border-[#ddd4e7] bg-white/70 px-4 py-3 text-sm text-[#8a8493]">
          <Sparkles className="h-5 w-5 text-[#7d5cc6]" aria-hidden="true" />
          <span>Curated light, notes, and fieldwork</span>
        </div>

        <nav className="mt-6 space-y-2">
          {primaryNav.map((item, index) => (
            <button
              key={item.label}
              type="button"
              className={
                index === 0
                  ? 'flex h-11 w-full items-center gap-3 rounded-[8px] bg-[#eee7f8] px-4 text-sm font-medium text-[#7352bb]'
                  : 'flex h-11 w-full items-center gap-3 rounded-[8px] px-4 text-sm text-[#5f596a] transition hover:bg-white/70'
              }
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-7 border-t border-[#e7e0ef] pt-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#514164]">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Categories
          </div>
          <div className="space-y-2">
            {categoriesQuery.isLoading ? (
              <div className="h-24 animate-pulse rounded-[8px] bg-white/55" />
            ) : categories.length ? (
              categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="flex h-10 w-full items-center justify-between rounded-[8px] px-3 text-sm text-[#625a70] transition hover:bg-white/70"
                >
                  <span>{category.name}</span>
                  <Plus className="h-4 w-4 text-[#9a8ab7]" aria-hidden="true" />
                </button>
              ))
            ) : (
              <p className="text-sm leading-6 text-[#8a8493]">
                No categories yet.
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 border-t border-[#e7e0ef] pt-6">
          <div className="mb-4 text-sm font-semibold text-[#514164]">Tags</div>
          <div className="flex flex-wrap gap-2">
            {tags.slice(0, 9).map((tag) => (
              <button
                key={tag.id}
                type="button"
                className="rounded-full border border-[#ded4ea] bg-white/60 px-3 py-1.5 text-xs text-[#6d647a] transition hover:border-[#c3b1de]"
              >
                {tag.name}
              </button>
            ))}
            {!tagsQuery.isLoading && !tags.length ? (
              <span className="text-sm leading-6 text-[#8a8493]">
                No tags yet.
              </span>
            ) : null}
          </div>
        </div>

        <Link
          href="/posts/new"
          className="absolute inset-x-5 bottom-5 rounded-[8px] bg-[#7d5cc6] px-5 py-4 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6]"
        >
          Start a new post
        </Link>
      </aside>

      <section className="min-w-0">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              Home feed
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#2f2938]">
              Fresh glints from the community
            </h1>
          </div>
          <p className="max-w-md text-right text-sm leading-6 text-[#746f7d]">
            A quiet feed for field notes, essays, sketches, photographs, and small
            useful sparks.
          </p>
        </div>

        {postsQuery.isLoading ? (
          <LoadingState label="Loading published posts" />
        ) : postsQuery.isError ? (
          <ErrorState message={getApiErrorMessage(postsQuery.error)} />
        ) : (
          <>
            <PostGrid posts={posts} />

            {postsQuery.hasNextPage ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => postsQuery.fetchNextPage()}
                  disabled={postsQuery.isFetchingNextPage}
                  className="inline-flex h-11 items-center rounded-full border border-[#d8cde6] bg-white/80 px-6 text-sm font-medium text-[#5d4d76] shadow-sm transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {postsQuery.isFetchingNextPage ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  Load more
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
