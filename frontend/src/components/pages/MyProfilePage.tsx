'use client';

import { Camera, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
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
  updateProfile,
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
    avatar: '头像',
    uploadAvatar: '上传头像',
    avatarSaved: '头像已更新。',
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
    avatar: 'Avatar',
    uploadAvatar: 'Upload avatar',
    avatarSaved: 'Avatar updated.',
  },
};

function toPostCard(post: ManagedPost): PostCard {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    cover_image: post.cover_image,
    cover_media_type: post.cover_media_type,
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
    bookmark_count: post.bookmark_count,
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
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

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

  const avatarMutation = useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append('avatar', file);
      return updateProfile(body);
    },
    onSuccess: (user) => {
      setSavedMessage(text.avatarSaved);
      queryClient.setQueryData(['current-user'], user);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
    },
  });

  function uploadAvatar(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    setSavedMessage(null);
    avatarMutation.reset();
    avatarMutation.mutate(file);
  }

  return (
    <main
      className={cn(
        'min-h-[calc(100vh-5rem)] px-4 py-6 md:px-8 md:py-10',
        isNight ? 'glint-night-page text-white' : '',
      )}
      style={{
        backgroundColor: isNight ? '#0f0b17' : undefined,
        backgroundImage: isNight
          ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.98), rgba(18, 13, 27, 0.96))'
          : `linear-gradient(90deg, rgba(251, 249, 253, 0.76), rgba(255, 255, 255, 0.58)), url(${templateImage})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        fontFamily: language === 'zh' ? brandFont : undefined,
      }}
    >
      <div className="mx-auto w-full xl:min-w-[1024px] max-w-[1640px]">
        {!hasToken || currentUserQuery.isError ? (
          <section
            className={cn(
              'glint-panel rounded-[8px] p-6 text-center md:p-10',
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
                'glint-panel rounded-[8px] p-5 md:p-8',
                isNight ? 'border-white/12 bg-[#15111f]/72' : '',
              )}
            >
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-6 sm:text-left">
                <div className="flex shrink-0 flex-col items-center gap-3">
                  <Avatar
                    alt={currentUser.username}
                    src={currentUser.avatar}
                    size="lg"
                    className={isNight ? 'ring-white/20' : ''}
                  />
                  <label
                    className={cn(
                      'inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-xs font-medium transition',
                      avatarMutation.isPending ? 'cursor-wait opacity-70' : '',
                      isNight
                        ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                        : 'border-[#d7cbe7] bg-white/70 text-[#5d4d76] hover:border-[#bba8d9]',
                    )}
                  >
                    {avatarMutation.isPending ? (
                      <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {text.uploadAvatar}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        uploadAvatar(event.currentTarget.files);
                        event.currentTarget.value = '';
                      }}
                      disabled={avatarMutation.isPending}
                      aria-label={text.avatar}
                    />
                  </label>
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-medium', isNight ? 'text-white/60' : 'text-[#9b8ab9]')}>
                    {text.title}
                  </p>
                  <h1
                    className={cn(
                      'mt-1 truncate text-2xl font-semibold tracking-normal sm:text-4xl',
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

              {avatarMutation.isError ? (
                <div className="mt-5">
                  <ErrorState
                    title="Avatar could not be uploaded"
                    message={getApiErrorMessage(avatarMutation.error)}
                  />
                </div>
              ) : null}

              {savedMessage ? (
                <div className="mt-5 rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] px-4 py-3 text-sm text-[#4f7a58]">
                  {savedMessage}
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:justify-start">
                {[
                  { label: text.likes, value: totalLikes },
                  { label: text.followers, value: currentUser.follower_count },
                  { label: text.saved, value: savedTotal },
                ].map((item) => (
                  <div key={item.label} className="inline-flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        'text-lg font-semibold',
                        isNight ? 'text-white' : 'text-[#2f2938]',
                      )}
                    >
                      {compactNumber(item.value)}
                    </span>
                    <span className={cn('text-sm', isNight ? 'text-white/62' : 'text-[#746f7d]')}>
                      {item.label}
                    </span>
                  </div>
                ))}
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
