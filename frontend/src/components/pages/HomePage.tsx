'use client';

import {
  Bookmark,
  Compass,
  Feather,
  Loader2,
  Menu,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  getPosts,
  getStoredAccessToken,
  loginUser,
  registerUser,
} from '@/lib/api';
import {
  brandFont,
  getTemplateImage,
  useLanguage,
} from '@/lib/language';
import { cn } from '@/lib/utils';

type AuthMode = 'sign-in' | 'register';

const copy = {
  zh: {
    search: '搜索灵感、文章、用户...',
    filter: '筛选',
    primaryNav: [
      { label: '发现', icon: Compass },
      { label: '发布', icon: Feather },
      { label: '关注', icon: Users },
      { label: '收藏', icon: Bookmark },
    ],
    feedKicker: '发现',
    feedTitle: '最新灵感流',
    feedDescription: '收集旅行、手帐、摄影、插画和生活里的闪光瞬间。',
    loading: '正在加载已发布内容',
    loadMore: '加载更多',
    emptyTitle: '还没有发布内容',
    emptyMessage: '当 API 返回已发布文章时，它们会出现在这里。',
    authTitle: '登录后开始创作',
    authDescription: '注册或登录你的账号，然后继续进入创作页面。',
    email: '邮箱',
    username: '用户名',
    password: '密码',
    register: '注册',
    signIn: '登录',
    signOut: '退出登录',
    createAccount: '创建账号',
    passwordHelp: '至少 12 个字符，并包含一个大写字母、一个数字和一个特殊字符。',
    passwordRulesTitle: '密码规则',
    passwordInvalid: '密码不符合规则，请确认下面四项都满足。',
    passwordRules: [
      '至少 12 个字符',
      '至少 1 个大写字母',
      '至少 1 个数字',
      '至少 1 个特殊字符',
    ],
    settings: '个人设置',
    me: '我',
    profile: '个人资料',
    template: '模板',
    mode: '模式',
    night: '夜光',
    day: '白天',
    accountAuthTitle: '登录账号',
    accountAuthDescription: '登录后可以发布内容，也能保存你的创作记录。',
    checking: '检查中',
  },
  en: {
    search: 'Search inspiration, posts, users',
    filter: 'Filter',
    primaryNav: [
      { label: 'Discover', icon: Compass },
      { label: 'Create', icon: Feather },
      { label: 'Following', icon: Users },
      { label: 'Saved', icon: Bookmark },
    ],
    feedKicker: 'Discover',
    feedTitle: 'Fresh glints from the community',
    feedDescription:
      'A quiet feed for field notes, essays, sketches, photographs, and small useful sparks.',
    loading: 'Loading published posts',
    loadMore: 'Load more',
    emptyTitle: 'No published posts yet',
    emptyMessage: 'Published posts will appear here when the API returns them.',
    authTitle: 'Sign in to start creating',
    authDescription: 'Create or sign in to your account, then continue to the composer.',
    email: 'Email',
    username: 'Username',
    password: 'Password',
    register: 'Register',
    signIn: 'Sign in',
    signOut: 'Sign out',
    createAccount: 'Create account',
    passwordHelp:
      'Use at least 12 characters with one uppercase letter, one number, and one special character.',
    passwordRulesTitle: 'Password rules',
    passwordInvalid: 'Password does not meet the rules. Please satisfy all four items below.',
    passwordRules: [
      'At least 12 characters',
      'At least 1 uppercase letter',
      'At least 1 number',
      'At least 1 special character',
    ],
    settings: 'Personal settings',
    me: 'me',
    profile: 'Profile',
    template: 'Templates',
    mode: 'Mode',
    night: 'Night',
    day: 'Day',
    accountAuthTitle: 'Sign in',
    accountAuthDescription: 'Sign in to publish, save drafts, and keep your creative history.',
    checking: 'Checking',
  },
};

const registrationPasswordValidators = [
  (password: string) => password.length >= 12,
  (password: string) => /[A-Z]/.test(password),
  (password: string) => /\d/.test(password),
  (password: string) => /[^A-Za-z0-9]/.test(password),
];

function getRegistrationPasswordRules(password: string, labels: string[]) {
  return labels.map((label, index) => ({
    label,
    valid: registrationPasswordValidators[index]?.(password) ?? false,
  }));
}

function isRegistrationPasswordValid(password: string) {
  return registrationPasswordValidators.every((validator) => validator(password));
}

export function HomePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { language, setTheme, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const templateImage = getTemplateImage(template);
  const [hasToken, setHasToken] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRedirectToComposer, setAuthRedirectToComposer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordError, setAuthPasswordError] = useState(false);
  const [authRedirectFeed, setAuthRedirectFeed] = useState<'following' | 'saved' | null>(null);
  const [authVersion, setAuthVersion] = useState(0);
  const authEmailInputRef = useRef<HTMLInputElement>(null);
  const activeTopic = searchParams.get('topic');
  const requestedFeed = searchParams.get('feed');
  const activeFeed =
    requestedFeed === 'following' || requestedFeed === 'saved' ? requestedFeed : null;

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  useEffect(() => {
    if (!authModalOpen) return;

    const frame = requestAnimationFrame(() => {
      authEmailInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [authModalOpen, authMode]);

  const postsQuery = useInfiniteQuery({
    queryKey: ['posts', activeTopic, activeFeed],
    queryFn: ({ pageParam }) =>
      getPosts(pageParam, {
        topic: activeTopic,
        feed: activeFeed,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => cursorFromUrl(lastPage.next),
  });

  const currentUserQuery = useQuery({
    queryKey: ['current-user', authVersion],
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

  const authMutation = useMutation({
    mutationFn: () => {
      const email = authEmail.trim();
      if (authMode === 'sign-in') {
        return loginUser({ email, password: authPassword });
      }
      return registerUser({
        email,
        username: authUsername.trim(),
        password: authPassword,
      });
    },
    onSuccess: () => {
      setHasToken(true);
      setAuthPassword('');
      setAuthModalOpen(false);
      setSettingsOpen(false);
      setAuthVersion((version) => version + 1);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      if (authRedirectToComposer) {
        router.push('/posts/new');
      } else if (authRedirectFeed) {
        router.push(`/?feed=${authRedirectFeed}`);
      }
      setAuthRedirectFeed(null);
    },
  });

  const posts = postsQuery.data?.pages.flatMap((page) => page.results) ?? [];
  const authPasswordRules = getRegistrationPasswordRules(
    authPassword,
    text.passwordRules,
  );

  function resetAuthFeedback() {
    if (authMutation.isError || authMutation.isSuccess) {
      authMutation.reset();
    }
    setAuthPasswordError(false);
  }

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetAuthFeedback();
    if (authMode === 'register' && !isRegistrationPasswordValid(authPassword)) {
      setAuthPasswordError(true);
      return;
    }
    authMutation.mutate();
  }

  function openComposer() {
    if (hasToken && currentUserQuery.isLoading) {
      return;
    }

    if (currentUserQuery.data) {
      router.push('/posts/new');
      return;
    }

    setAuthRedirectToComposer(true);
    setAuthRedirectFeed(null);
    setAuthMode('register');
    setAuthModalOpen(true);
  }

  function openFeed(feed: 'following' | 'saved') {
    if (hasToken && currentUserQuery.isLoading) {
      return;
    }

    if (currentUserQuery.data) {
      router.push(`/?feed=${feed}`);
      return;
    }

    setAuthRedirectToComposer(false);
    setAuthRedirectFeed(feed);
    setAuthMode('sign-in');
    setSettingsOpen(false);
    setAuthModalOpen(true);
  }

  function openAccountAuth() {
    setAuthRedirectToComposer(false);
    setAuthRedirectFeed(null);
    setAuthMode('sign-in');
    setSettingsOpen(false);
    setAuthModalOpen(true);
  }

  function signOut() {
    clearAuthTokens();
    setHasToken(false);
    setSettingsOpen(false);
    setAuthVersion((version) => version + 1);
    queryClient.removeQueries({ queryKey: ['current-user'] });
  }

  function toggleMode() {
    setTheme(isNight ? 'day' : 'night');
  }

  return (
    <>
    <main
      className={cn(
        'mx-auto grid w-full max-w-[1840px] grid-cols-1 gap-[clamp(1rem,2vw,1.75rem)] px-[clamp(1rem,2vw,2rem)] py-[clamp(1rem,2vw,2rem)] lg:grid-cols-[clamp(7.5rem,10vw,9.5rem)_minmax(0,1fr)]',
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
      <aside
        className={cn(
          'hidden lg:block lg:sticky lg:top-[clamp(5.5rem,7vw,7rem)] lg:h-[calc(100vh_-_clamp(6.5rem,8vw,8.5rem))] rounded-[8px] py-1 pr-1',
          isNight ? 'text-white' : '',
        )}
      >
        <nav className="space-y-[clamp(0.375rem,0.7vw,0.5rem)]">
          {text.primaryNav.map((item) => {
            const isDiscoverItem = item.label === (language === 'zh' ? '发现' : 'Discover');
            const isCreateItem = item.label === (language === 'zh' ? '发布' : 'Create');
            const isFollowingItem = item.label === (language === 'zh' ? '关注' : 'Following');
            const isSavedItem = item.label === (language === 'zh' ? '收藏' : 'Saved');
            const isActive =
              (isDiscoverItem && !activeTopic && !activeFeed) ||
              (isFollowingItem && activeFeed === 'following') ||
              (isSavedItem && activeFeed === 'saved');
            const isAuthFeedItem = isFollowingItem || isSavedItem;
            const handleClick = () => {
              if (isDiscoverItem) {
                router.push('/');
                return;
              }
              if (isCreateItem) {
                openComposer();
                return;
              }
              if (isFollowingItem) {
                openFeed('following');
                return;
              }
              if (isSavedItem) {
                openFeed('saved');
              }
            };

            return (
              <button
                key={item.label}
                type="button"
                onClick={handleClick}
                disabled={(isCreateItem || isAuthFeedItem) && hasToken && currentUserQuery.isLoading}
                className={cn(
                  'flex h-[clamp(2.25rem,3vw,2.5rem)] w-full items-center gap-[clamp(0.375rem,0.8vw,0.625rem)] whitespace-nowrap rounded-[8px] px-[clamp(0.5rem,0.9vw,0.625rem)] transition',
                  language === 'zh'
                    ? 'text-[clamp(11px,0.85vw,12px)]'
                    : 'text-[clamp(12px,0.9vw,13px)]',
                  isActive
                    ? isNight
                      ? 'font-semibold text-[#d7c7ff]'
                      : 'font-semibold text-[#7352bb]'
                    : isNight
                      ? 'text-white/70 hover:text-white'
                      : 'text-[#5f596a] hover:text-[#7352bb]',
                  isCreateItem &&
                    (isNight ? 'font-medium text-[#d7c7ff]' : 'font-medium text-[#7352bb]'),
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon className="h-[clamp(0.875rem,1.1vw,1rem)] w-[clamp(0.875rem,1.1vw,1rem)]" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {currentUserQuery.data ? (
          <button
            type="button"
            onClick={() => router.push('/me')}
            className={cn(
              'mt-[clamp(0.75rem,1.3vw,1rem)] flex h-[clamp(2.25rem,3vw,2.5rem)] w-full items-center gap-2 rounded-[8px] px-[clamp(0.5rem,0.9vw,0.625rem)] text-[clamp(11px,0.85vw,12px)] font-medium transition',
              isNight
                ? 'text-white/82 hover:text-white'
                : 'text-[#514164] hover:text-[#7352bb]',
            )}
          >
            <Avatar
              alt={currentUserQuery.data.username}
              src={currentUserQuery.data.avatar}
              size="sm"
            />
            <span>{text.me}</span>
          </button>
        ) : null}

        <div className="absolute bottom-1 left-0 right-1">
          {settingsOpen ? (
            <div
              className={cn(
                'mb-3 overflow-hidden rounded-[8px] border p-1.5 shadow-[0_18px_44px_rgba(68,54,86,0.16)]',
                isNight
                  ? 'border-white/12 bg-[#0f0b17] text-white shadow-[0_18px_44px_rgba(0,0,0,0.34)]'
                  : 'border-[#e0d6eb] bg-white/95',
              )}
            >
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  router.push('/settings/profile');
                }}
                className={cn(
                  'flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                  isNight
                    ? 'text-white/82 hover:bg-[rgba(255,255,255,0.10)]'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span>{text.profile}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  router.push('/templates');
                }}
                className={cn(
                  'mt-1 flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                  isNight
                    ? 'text-white/82 hover:bg-[rgba(255,255,255,0.10)]'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span>{text.template}</span>
              </button>
              <button
                type="button"
                onClick={toggleMode}
                className={cn(
                  'mt-1 flex h-9 w-full items-center justify-start gap-2.5 rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                  isNight
                    ? 'text-white/82 hover:bg-[rgba(255,255,255,0.10)]'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      'relative h-5 w-9 rounded-full transition',
                      isNight ? 'bg-[#8d6cdf]' : 'bg-[#ded4ea]',
                    )}
                    aria-hidden="true"
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 h-4 w-4 rounded-full bg-[rgba(255,255,255,1)] shadow-sm transition',
                        isNight ? 'left-[18px]' : 'left-0.5',
                      )}
                    />
                  </span>
                  <span className={isNight ? 'text-white/72' : 'text-[#8a8493]'}>
                    {isNight ? text.day : text.night}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={currentUserQuery.data ? signOut : openAccountAuth}
                disabled={hasToken && currentUserQuery.isLoading}
                className={cn(
                  'mt-1 flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition disabled:cursor-not-allowed disabled:opacity-55',
                  isNight
                    ? 'text-white/82 hover:bg-[rgba(255,255,255,0.10)]'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span>
                  {hasToken && currentUserQuery.isLoading
                    ? text.checking
                    : currentUserQuery.data
                      ? text.signOut
                      : text.signIn}
                </span>
              </button>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setSettingsOpen((open) => !open)}
            className={cn(
              'flex h-[clamp(2.25rem,3vw,2.5rem)] w-full items-center gap-2 rounded-[8px] px-[clamp(0.5rem,0.9vw,0.625rem)] text-[clamp(11px,0.85vw,12px)] font-medium transition',
              isNight
                ? 'text-white/82 hover:text-white'
                : 'text-[#514164] hover:text-[#7352bb]',
            )}
            aria-expanded={settingsOpen}
          >
            <Menu className="h-[clamp(0.875rem,1.1vw,1rem)] w-[clamp(0.875rem,1.1vw,1rem)]" aria-hidden="true" />
            {text.settings}
          </button>
        </div>
      </aside>

      <section className="min-w-0 pb-24 lg:pb-0">
        <div className="mb-[clamp(1.25rem,2vw,1.75rem)] flex flex-wrap items-end justify-between gap-[clamp(0.75rem,1.5vw,1.25rem)]">
          <div>
            <p
              className={cn(
                'text-sm font-medium uppercase tracking-[0.18em]',
                isNight ? 'text-white/62' : 'text-[#9b8ab9]',
              )}
            >
              {text.feedKicker}
            </p>
            <h1
              className={cn(
                'mt-2 text-[clamp(2rem,3vw,2.25rem)] font-semibold tracking-normal',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
            >
              {text.feedTitle}
            </h1>
          </div>
          <p
            className={cn(
              'max-w-md text-right text-sm leading-6',
              isNight ? 'text-white/72' : 'text-[#746f7d]',
            )}
          >
            {text.feedDescription}
          </p>
        </div>

        <div className="mb-[clamp(1rem,1.8vw,1.5rem)] flex flex-wrap items-center gap-[clamp(0.5rem,1vw,0.75rem)]">
          <button
            type="button"
            className={cn(
              'flex h-[clamp(2.25rem,3vw,2.75rem)] w-[clamp(2.25rem,3vw,2.75rem)] shrink-0 items-center justify-center rounded-full border transition',
              isNight
                ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                : 'border-[#ded4ea] bg-white/74 text-[#60586e] hover:border-[#c6b8de] hover:text-[#4e347f]',
            )}
            aria-label={text.filter}
          >
            <SlidersHorizontal className="h-[clamp(1rem,1.4vw,1.25rem)] w-[clamp(1rem,1.4vw,1.25rem)]" aria-hidden="true" />
          </button>
          <label
            className={cn(
              'flex h-[clamp(2.25rem,3vw,2.75rem)] min-w-[min(100%,18rem)] max-w-[min(34rem,100%)] flex-1 items-center gap-3 rounded-full border px-[clamp(0.875rem,1.4vw,1rem)] text-[clamp(13px,0.95vw,14px)]',
              isNight
                ? 'border-white/15 bg-white/10 text-white/70'
                : 'border-[#ddd4e7] bg-white/74 text-[#8b8494]',
            )}
          >
            <Search className="h-[clamp(1rem,1.4vw,1.25rem)] w-[clamp(1rem,1.4vw,1.25rem)] shrink-0" aria-hidden="true" />
            <input
              className={cn(
                'w-full bg-transparent outline-none',
                isNight ? 'placeholder:text-white/48' : 'placeholder:text-[#aaa2b5]',
              )}
              placeholder={text.search}
              type="search"
            />
          </label>
        </div>

        {postsQuery.isLoading ? (
          <div
            className={cn(
              'flex min-h-48 items-center justify-center rounded-[8px] border border-dashed text-sm',
              isNight
                ? 'border-white/18 bg-white/8 text-white'
                : 'border-[#d9cdec] bg-white/55 text-[#777184]',
            )}
          >
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {text.loading}
          </div>
        ) : postsQuery.isError ? (
          <ErrorState message={getApiErrorMessage(postsQuery.error)} />
        ) : (
          <>
            {posts.length ? (
              <PostGrid
                posts={posts}
                tone={isNight ? 'night' : 'day'}
                variant="coverOnly"
              />
            ) : (
              <div
                className={cn(
                  'rounded-[8px] border border-dashed p-10 text-center',
                  isNight
                    ? 'border-white/18 bg-white/8 text-white'
                    : 'border-[#d9cdec] bg-white/60',
                )}
              >
                <p
                  className={cn(
                    'text-base font-semibold',
                    isNight ? 'text-white' : 'text-[#2f2938]',
                  )}
                >
                  {text.emptyTitle}
                </p>
                <p
                  className={cn(
                    'mt-2 text-sm',
                    isNight ? 'text-white/72' : 'text-[#777184]',
                  )}
                >
                  {text.emptyMessage}
                </p>
              </div>
            )}

            {postsQuery.hasNextPage ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => postsQuery.fetchNextPage()}
                  disabled={postsQuery.isFetchingNextPage}
                  className={cn(
                    'inline-flex h-11 items-center rounded-full border px-6 text-sm font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60',
                    isNight
                      ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                      : 'border-[#d8cde6] bg-white/80 text-[#5d4d76] hover:border-[#bba8d9]',
                  )}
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

    {/* Mobile settings sheet (lg:hidden) */}
    {settingsOpen ? (
      <div className="fixed inset-0 z-40 lg:hidden">
        <button
          type="button"
          aria-label="close"
          onClick={() => setSettingsOpen(false)}
          className="absolute inset-0 h-full w-full bg-black/30 backdrop-blur-sm"
        />
        <div
          className={cn(
            'absolute bottom-[4.75rem] left-3 right-3 overflow-hidden rounded-[12px] border p-2 shadow-[0_18px_44px_rgba(0,0,0,0.28)]',
            isNight
              ? 'border-white/12 bg-[#0f0b17] text-white'
              : 'border-[#e0d6eb] bg-white text-[#5f596a]',
          )}
        >
          {currentUserQuery.data ? (
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                router.push('/me');
              }}
              className={cn(
                'flex h-11 w-full items-center gap-2 rounded-[8px] px-3 text-sm transition',
                isNight ? 'hover:bg-white/10' : 'hover:bg-[#f3eef8]',
              )}
            >
              <Avatar
                alt={currentUserQuery.data.username}
                src={currentUserQuery.data.avatar}
                size="sm"
              />
              <span>{text.me}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              router.push('/settings/profile');
            }}
            className={cn(
              'flex h-11 w-full items-center rounded-[8px] px-3 text-sm transition',
              isNight ? 'hover:bg-white/10' : 'hover:bg-[#f3eef8]',
            )}
          >
            {text.profile}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              router.push('/templates');
            }}
            className={cn(
              'mt-1 flex h-11 w-full items-center rounded-[8px] px-3 text-sm transition',
              isNight ? 'hover:bg-white/10' : 'hover:bg-[#f3eef8]',
            )}
          >
            {text.template}
          </button>
          <button
            type="button"
            onClick={toggleMode}
            className={cn(
              'mt-1 flex h-11 w-full items-center gap-2.5 rounded-[8px] px-3 text-sm transition',
              isNight ? 'hover:bg-white/10' : 'hover:bg-[#f3eef8]',
            )}
          >
            <span
              className={cn(
                'relative h-5 w-9 rounded-full transition',
                isNight ? 'bg-[#8d6cdf]' : 'bg-[#ded4ea]',
              )}
              aria-hidden="true"
            >
              <span
                className={cn(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition',
                  isNight ? 'left-[18px]' : 'left-0.5',
                )}
              />
            </span>
            <span className={isNight ? 'text-white/72' : 'text-[#8a8493]'}>
              {isNight ? text.day : text.night}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              if (currentUserQuery.data) {
                signOut();
              } else {
                openAccountAuth();
              }
            }}
            disabled={hasToken && currentUserQuery.isLoading}
            className={cn(
              'mt-1 flex h-11 w-full items-center rounded-[8px] px-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-55',
              isNight ? 'hover:bg-white/10' : 'hover:bg-[#f3eef8]',
            )}
          >
            {hasToken && currentUserQuery.isLoading
              ? text.checking
              : currentUserQuery.data
                ? text.signOut
                : text.signIn}
          </button>
        </div>
      </div>
    ) : null}

    {/* Mobile bottom navigation (lg:hidden) */}
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden',
        isNight
          ? 'border-white/12 bg-[#0f0b17]/95 text-white backdrop-blur-xl'
          : 'border-[#e7e0ef] bg-white/95 text-[#5f596a] backdrop-blur-xl',
      )}
    >
      {([
        {
          key: 'discover',
          label: language === 'zh' ? '发现' : 'Discover',
          icon: Compass,
          active: !activeTopic && !activeFeed,
          onClick: () => router.push('/'),
        },
        {
          key: 'following',
          label: language === 'zh' ? '关注' : 'Following',
          icon: Users,
          active: activeFeed === 'following',
          onClick: () => openFeed('following'),
        },
        {
          key: 'create',
          label: language === 'zh' ? '发布' : 'Create',
          icon: Feather,
          active: false,
          onClick: () => openComposer(),
        },
        {
          key: 'saved',
          label: language === 'zh' ? '收藏' : 'Saved',
          icon: Bookmark,
          active: activeFeed === 'saved',
          onClick: () => openFeed('saved'),
        },
        {
          key: 'settings',
          label: text.settings,
          icon: Menu,
          active: settingsOpen,
          onClick: () => setSettingsOpen((open) => !open),
        },
      ] as const).map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={item.onClick}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'flex h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition',
            item.active
              ? isNight
                ? 'text-[#d7c7ff]'
                : 'text-[#7352bb]'
              : isNight
                ? 'text-white/64'
                : 'text-[#8a8493]',
          )}
        >
          <item.icon className="h-5 w-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{item.label}</span>
        </button>
      ))}
    </nav>
    {authModalOpen ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#2f2938]/34 px-6 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-auth-title"
      >
        <div className="w-full max-w-[420px] rounded-[8px] border border-[#e7e0ef] bg-white/96 p-6 text-[#2f2938] shadow-[0_28px_70px_rgba(47,41,56,0.24)]">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="home-auth-title" className="text-2xl font-semibold text-[#2f2938]">
                {authRedirectToComposer ? text.authTitle : text.accountAuthTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#746f7d]">
                {authRedirectToComposer
                  ? text.authDescription
                  : text.accountAuthDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8a8493] transition hover:bg-[#f1ecf7] hover:text-[#514164]"
              aria-label="Close"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={submitAuth} className="space-y-3" noValidate>
            <div className="grid grid-cols-2 gap-2 rounded-[8px] bg-[#f5f1f9] p-1">
              {(['register', 'sign-in'] as AuthMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    resetAuthFeedback();
                    setAuthMode(mode);
                  }}
                  className={cn(
                    'h-9 rounded-[7px] text-xs font-medium transition',
                    authMode === mode
                      ? 'bg-[#7d5cc6] text-white'
                      : 'text-[#6d647a] hover:bg-white/80',
                  )}
                >
                  {mode === 'register' ? text.register : text.signIn}
                </button>
              ))}
            </div>

            <input
              ref={authEmailInputRef}
              type="email"
              value={authEmail}
              onChange={(event) => {
                resetAuthFeedback();
                setAuthEmail(event.target.value);
              }}
              className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm text-[#2f2938] caret-[#7d5cc6] outline-none placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
              placeholder={text.email}
              autoComplete="email"
              required
            />

            {authMode === 'register' ? (
              <input
                value={authUsername}
                onChange={(event) => {
                  resetAuthFeedback();
                  setAuthUsername(event.target.value);
                }}
                className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm text-[#2f2938] caret-[#7d5cc6] outline-none placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                placeholder={text.username}
                autoComplete="username"
                required
              />
            ) : null}

            <input
              type="password"
              value={authPassword}
              onChange={(event) => {
                resetAuthFeedback();
                setAuthPassword(event.target.value);
              }}
              className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm text-[#2f2938] caret-[#7d5cc6] outline-none placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
              placeholder={text.password}
              autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
              required
            />

            {authMode === 'register' ? (
              <div
                className={cn(
                  'rounded-[8px] border px-3 py-2 text-xs leading-5',
                  authPasswordError
                    ? 'border-[#f1d2dc] bg-[#fff5f7] text-[#a45568]'
                    : 'border-[#e6deef] bg-[#faf7fd] text-[#8a8493]',
                )}
              >
                <p className="font-medium">{text.passwordRulesTitle}</p>
                {authPasswordError ? (
                  <p className="mt-1">{text.passwordInvalid}</p>
                ) : null}
                <ul className="mt-1 space-y-1">
                  {authPasswordRules.map((rule) => (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-2',
                        rule.valid ? 'text-[#4f7a58]' : '',
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          rule.valid ? 'bg-[#5f9f6e]' : 'bg-[#c8bdd5]',
                        )}
                        aria-hidden="true"
                      />
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {authMutation.isError ? (
              <p className="rounded-[8px] border border-[#f1d2dc] bg-[#fff5f7] px-3 py-2 text-xs leading-5 text-[#a45568]">
                {getApiErrorMessage(authMutation.error)}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={authMutation.isPending}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#7d5cc6] text-sm font-semibold text-white transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {authMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              {authMode === 'register' ? text.createAccount : text.signIn}
            </button>
          </form>
        </div>
      </div>
    ) : null}
    </>
  );
}
