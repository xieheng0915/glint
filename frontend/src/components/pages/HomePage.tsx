'use client';

import {
  Bookmark,
  Clock,
  Compass,
  Home,
  Layers,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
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
import { useLanguage } from '@/lib/language';

const copy = {
  zh: {
    search: '搜索灵感、文章、用户...',
    filter: '筛选',
    primaryNav: [
      { label: '首页', icon: Home },
      { label: '发现', icon: Compass },
      { label: '关注', icon: Users },
      { label: '收藏', icon: Bookmark },
      { label: '稍后阅读', icon: Bookmark },
      { label: '最近浏览', icon: Clock },
    ],
    categories: '分类',
    tags: '标签',
    noCategories: '暂无分类。',
    noTags: '暂无标签。',
    loginTitle: '记录美好，分享灵感',
    loginSubtitle: '登录后解锁更多个性化内容',
    loginCta: '立即登录',
    feedKicker: '首页',
    feedTitle: '最新灵感流',
    feedDescription: '收集旅行、手帐、摄影、插画和生活里的闪光瞬间。',
    loading: '正在加载已发布内容',
    loadMore: '加载更多',
    start: '开始新创作',
  },
  en: {
    search: 'Search inspiration, posts, users',
    filter: 'Filter',
    primaryNav: [
      { label: 'Home', icon: Home },
      { label: 'Discover', icon: Compass },
      { label: 'Following', icon: Users },
      { label: 'Saved', icon: Bookmark },
      { label: 'Later', icon: Clock },
    ],
    categories: 'Categories',
    tags: 'Tags',
    noCategories: 'No categories yet.',
    noTags: 'No tags yet.',
    loginTitle: 'Record light, share inspiration',
    loginSubtitle: 'Sign in for a more personal feed',
    loginCta: 'Sign in',
    feedKicker: 'Home feed',
    feedTitle: 'Fresh glints from the community',
    feedDescription:
      'A quiet feed for field notes, essays, sketches, photographs, and small useful sparks.',
    loading: 'Loading published posts',
    loadMore: 'Load more',
    start: 'Start a new post',
  },
};

const fallbackCategories = ['旅行', '手帐', '摄影', '插画', '生活', '灵感', '咖啡', '花园'];

export function HomePage() {
  const { language } = useLanguage();
  const text = copy[language];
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
  const visibleCategories = categories.length
    ? categories.map((category) => category.name)
    : language === 'zh'
      ? fallbackCategories
      : [];

  return (
    <main className="mx-auto grid min-w-[1024px] max-w-[1840px] grid-cols-[330px_1fr] gap-10 px-8 py-8">
      <aside className="glint-panel sticky top-28 h-[calc(100vh-8.5rem)] rounded-[8px] p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#ded4ea] bg-white/72 text-[#60586e] transition hover:border-[#c6b8de] hover:text-[#4e347f]"
            aria-label={text.filter}
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
          <label className="flex h-11 flex-1 items-center gap-3 rounded-full border border-[#ddd4e7] bg-white/72 px-4 text-sm text-[#8a8494]">
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
            <input
              className="w-full bg-transparent outline-none placeholder:text-[#aaa2b5]"
              placeholder={text.search}
              type="search"
            />
          </label>
        </div>

        <nav className="mt-6 space-y-2">
          {text.primaryNav.map((item, index) => (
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
            {text.categories}
          </div>
          <div className="space-y-2">
            {categoriesQuery.isLoading ? (
              <div className="h-24 animate-pulse rounded-[8px] bg-white/55" />
            ) : visibleCategories.length ? (
              visibleCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="flex h-10 w-full items-center justify-between rounded-[8px] px-3 text-sm text-[#625a70] transition hover:bg-white/70"
                >
                  <span>{category}</span>
                  <Plus className="h-4 w-4 text-[#9a8ab7]" aria-hidden="true" />
                </button>
              ))
            ) : (
              <p className="text-sm leading-6 text-[#8a8493]">
                {text.noCategories}
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 border-t border-[#e7e0ef] pt-6">
          <div className="mb-4 text-sm font-semibold text-[#514164]">{text.tags}</div>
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
                {text.noTags}
              </span>
            ) : null}
          </div>
        </div>

        <div
          className="absolute inset-x-5 bottom-5 overflow-hidden rounded-[8px] border border-[#dfd4ef] px-5 py-4 text-white shadow-[0_16px_34px_rgba(125,92,198,0.24)]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(110,75,179,0.74), rgba(110,75,179,0.34)), url(/images/mainpage-fuji-sakura.png)',
            backgroundPosition: 'left 2px bottom -8px',
            backgroundSize: '780px auto',
          }}
        >
          <p className="text-sm font-semibold">{text.loginTitle}</p>
          <p className="mt-1 text-xs text-white/84">{text.loginSubtitle}</p>
          <Link
            href="/posts/new"
            className="mt-4 inline-flex rounded-full bg-[#7d5cc6] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6d4db6]"
          >
            {text.loginCta}
          </Link>
        </div>

        <Link
          href="/posts/new"
          className="absolute bottom-[166px] left-5 right-5 overflow-hidden rounded-[8px] border border-[#d9cdec] px-5 py-4 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:scale-[1.01]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(88,55,151,0.78), rgba(125,92,198,0.3)), url(/images/mainpage-fuji-sakura.png)',
            backgroundPosition: 'left 2px bottom -8px',
            backgroundSize: '780px auto',
          }}
        >
          {text.start}
        </Link>
      </aside>

      <section className="min-w-0">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              {text.feedKicker}
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#2f2938]">
              {text.feedTitle}
            </h1>
          </div>
          <p className="max-w-md text-right text-sm leading-6 text-[#746f7d]">
            {text.feedDescription}
          </p>
        </div>

        {postsQuery.isLoading ? (
          <LoadingState label={text.loading} />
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
                  {text.loadMore}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
