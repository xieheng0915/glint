'use client';

import { Bookmark, Heart, Loader2, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { PostGrid } from '@/components/posts/PostGrid';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  cursorFromUrl,
  getApiErrorMessage,
  getCurrentUser,
  getMyPosts,
  getStoredAccessToken,
  type ManagedPost,
  type PostCard,
} from '@/lib/api';
import { compactNumber } from '@/lib/format';
import { brandFont, getTemplateImage, useLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

const copy = {
  zh: {
    title: '我的主页',
    subtitle: '这里展示你发布和保存过的创作痕迹。',
    signatureFallback: '还没有个人签名。',
    likes: '获赞',
    followers: '粉丝',
    saved: '收藏',
    loading: '正在加载个人主页',
    loadingPosts: '正在加载作品',
    loadMore: '加载更多',
    emptyTitle: '还没有帖子',
    emptyMessage: '发布内容后，它们会出现在这里。',
    authTitle: '需要登录',
    authMessage: '登录后可以查看自己的个人主页。',
    goHome: '返回首页',
  },
  en: {
    title: 'My profile',
    subtitle: 'A personal stream of the posts you have made.',
    signatureFallback: 'No signature yet.',
    likes: 'Likes',
    followers: 'Followers',
    saved: 'Saved',
    loading: 'Loading profile',
    loadingPosts: 'Loading posts',
    loadMore: 'Load more',
    emptyTitle: 'No posts yet',
    emptyMessage: 'Your posts will appear here after publishing.',
    authTitle: 'Sign in required',
    authMessage: 'Sign in to view your profile.',
    goHome: 'Back home',
  },
};

function toPostCard(post: ManagedPost): PostCard {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    cover_image: post.cover_image,
    cover_aspect_ratio: post.cover_aspect_ratio,
    author: {
      id: '',
      username: '',
      avatar: null,
      is_verified: false,
    },
    category: post.category,
    view_count: post.view_count,
    like_count: post.like_count,
    published_at: post.published_at ?? post.updated_at,
  };
}

export function MyProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const templateImage = getTemplateImage(template);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  const currentUserQuery = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  });

  useEffect(() => {
    if (currentUserQuery.isError) {
      clearAuthTokens();
      setHasToken(false);
      queryClient.removeQueries({ queryKey: ['current-user'] });
    }
  }, [currentUserQuery.isError, queryClient]);

  const postsQuery = useInfiniteQuery({
    queryKey: ['my-posts', 'profile'],
    queryFn: ({ pageParam }) => getMyPosts(undefined, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => cursorFromUrl(lastPage.next),
    enabled: Boolean(currentUserQuery.data),
  });
  const hasMorePosts = postsQuery.hasNextPage;
  const isFetchingMorePosts = postsQuery.isFetchingNextPage;
  const fetchMorePosts = postsQuery.fetchNextPage;

  useEffect(() => {
    if (hasMorePosts && !isFetchingMorePosts) {
      fetchMorePosts();
    }
  }, [fetchMorePosts, hasMorePosts, isFetchingMorePosts]);

  const currentUser = currentUserQuery.data;
  const managedPosts = postsQuery.data?.pages.flatMap((page) => page.results) ?? [];
  const totalLikes = managedPosts.reduce((total, post) => total + post.like_count, 0);
  const savedTotal = 0;
  const postCards = managedPosts.map((post) => ({
    ...toPostCard(post),
    author: currentUser
      ? {
          id: currentUser.id,
          username: currentUser.username,
          avatar: currentUser.avatar,
          is_verified: currentUser.is_verified,
        }
      : toPostCard(post).author,
  }));

  return (
    <main
      className={cn(
        'min-h-[calc(100vh-5rem)] px-8 py-10',
        isNight ? 'text-white' : '',
      )}
      style={{
        backgroundImage: `${
          isNight
            ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.94), rgba(24, 18, 35, 0.86))'
            : 'linear-gradient(90deg, rgba(251, 249, 253, 0.76), rgba(255, 255, 255, 0.58))'
        }, url(${templateImage})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        fontFamily: language === 'zh' ? brandFont : undefined,
      }}
    >
      <div className="mx-auto min-w-[1024px] max-w-[1640px]">
        {!hasToken || currentUserQuery.isError ? (
          <section
            className={cn(
              'glint-panel rounded-[8px] p-10 text-center',
              isNight ? 'border-white/12 bg-[#15111f]/72' : '',
            )}
          >
            <h1 className={cn('text-3xl font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
              {text.authTitle}
            </h1>
            <p className={cn('mt-3 text-sm', isNight ? 'text-white/70' : 'text-[#746f7d]')}>
              {text.authMessage}
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-6 h-11 rounded-full bg-[#7d5cc6] px-6 text-sm font-semibold text-white"
            >
              {text.goHome}
            </button>
          </section>
        ) : currentUserQuery.isLoading ? (
          <section className="glint-panel flex min-h-56 items-center justify-center rounded-[8px] text-sm text-[#746f7d]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {text.loading}
          </section>
        ) : currentUser ? (
          <>
            <section
              className={cn(
                'glint-panel rounded-[8px] p-8',
                isNight ? 'border-white/12 bg-[#15111f]/72' : '',
              )}
            >
              <div className="flex items-center gap-6">
                <Avatar
                  alt={currentUser.username}
                  src={currentUser.avatar}
                  size="lg"
                  className={isNight ? 'ring-white/20' : ''}
                />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-medium', isNight ? 'text-white/60' : 'text-[#9b8ab9]')}>
                    {text.title}
                  </p>
                  <h1
                    className={cn(
                      'mt-1 truncate text-4xl font-semibold tracking-normal',
                      isNight ? 'text-white' : 'text-[#2f2938]',
                    )}
                  >
                    {currentUser.username}
                  </h1>
                  <p className={cn('mt-3 max-w-2xl text-sm leading-6', isNight ? 'text-white/72' : 'text-[#746f7d]')}>
                    {currentUser.bio || text.signatureFallback}
                  </p>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-3 gap-3">
                {[
                  { label: text.likes, value: totalLikes, icon: Heart },
                  { label: text.followers, value: currentUser.follower_count, icon: Users },
                  { label: text.saved, value: savedTotal, icon: Bookmark },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={cn(
                        'rounded-[8px] border p-4',
                        isNight ? 'border-white/12 bg-white/8' : 'border-[#e5ddec] bg-white/62',
                      )}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className={isNight ? 'text-white/64' : 'text-[#82788f]'}>
                          {item.label}
                        </span>
                        <Icon className="h-4 w-4 text-[#9b8ab9]" aria-hidden="true" />
                      </div>
                      <p className={cn('mt-3 text-3xl font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
                        {compactNumber(item.value)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mt-9">
              {postsQuery.isLoading ? (
                <div className="glint-panel flex min-h-44 items-center justify-center rounded-[8px] text-sm text-[#746f7d]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  {text.loadingPosts}
                </div>
              ) : postsQuery.isError ? (
                <ErrorState message={getApiErrorMessage(postsQuery.error)} />
              ) : postCards.length ? (
                <>
                  <PostGrid
                    posts={postCards}
                    tone={isNight ? 'night' : 'day'}
                    variant="coverOnly"
                  />
                  {postsQuery.hasNextPage ? (
                    <div className="mt-8 flex justify-center">
                      <button
                        type="button"
                        onClick={() => postsQuery.fetchNextPage()}
                        disabled={postsQuery.isFetchingNextPage}
                        className="inline-flex h-11 items-center rounded-full border border-[#d8cde6] bg-white/80 px-6 text-sm font-medium text-[#5d4d76] shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {postsQuery.isFetchingNextPage ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : null}
                        {text.loadMore}
                      </button>
                    </div>
                  ) : null}
                </>
              ) : (
                <div
                  className={cn(
                    'rounded-[8px] border border-dashed p-10 text-center',
                    isNight ? 'border-white/18 bg-white/8 text-white' : 'border-[#d9cdec] bg-white/60',
                  )}
                >
                  <p className={cn('text-base font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
                    {text.emptyTitle}
                  </p>
                  <p className={cn('mt-2 text-sm', isNight ? 'text-white/72' : 'text-[#777184]')}>
                    {text.emptyMessage}
                  </p>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
