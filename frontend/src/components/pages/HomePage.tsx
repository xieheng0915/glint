'use client';

import {
  Bookmark,
  Clock,
  Compass,
  Feather,
  Home,
  Loader2,
  Menu,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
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
      { label: '首页', icon: Home },
      { label: '发布', icon: Feather },
      { label: '发现', icon: Compass },
      { label: '关注', icon: Users },
      { label: '收藏', icon: Bookmark },
      { label: '最近浏览', icon: Clock },
    ],
    feedKicker: '首页',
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
    passwordHelp: '至少 10 个字符，避免常见密码或纯数字密码。',
    settings: '设置',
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
      { label: 'Home', icon: Home },
      { label: 'Create', icon: Feather },
      { label: 'Discover', icon: Compass },
      { label: 'Following', icon: Users },
      { label: 'Saved', icon: Bookmark },
    ],
    feedKicker: 'Home feed',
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
    passwordHelp: 'Use at least 10 characters. Avoid common or numeric-only passwords.',
    settings: 'Settings',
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

export function HomePage() {
  const router = useRouter();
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
  const [authVersion, setAuthVersion] = useState(0);

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  const postsQuery = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: ({ pageParam }) => getPosts(pageParam),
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
      }
    },
  });

  const posts = postsQuery.data?.pages.flatMap((page) => page.results) ?? [];

  function resetAuthFeedback() {
    if (authMutation.isError || authMutation.isSuccess) {
      authMutation.reset();
    }
  }

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetAuthFeedback();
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
    setAuthMode('register');
    setAuthModalOpen(true);
  }

  function openAccountAuth() {
    setAuthRedirectToComposer(false);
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
        'mx-auto grid min-w-[1024px] max-w-[1840px] grid-cols-[330px_1fr] gap-10 px-8 py-8',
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
      <aside
        className={cn(
          'glint-panel sticky top-28 h-[calc(100vh-8.5rem)] rounded-[8px] p-5',
          isNight
            ? 'border-white/12 bg-[#15111f]/72 text-white shadow-[0_24px_70px_rgba(0,0,0,0.28)]'
            : '',
        )}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition',
              isNight
                ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
                : 'border-[#ded4ea] bg-white/72 text-[#60586e] hover:border-[#c6b8de] hover:text-[#4e347f]',
            )}
            aria-label={text.filter}
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
          <label
            className={cn(
              'flex h-11 flex-1 items-center gap-3 rounded-full border px-4 text-sm',
              isNight
                ? 'border-white/15 bg-white/10 text-white/70'
                : 'border-[#ddd4e7] bg-white/72 text-[#8a8494]',
            )}
          >
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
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

        <nav className="mt-6 space-y-2">
          {text.primaryNav.map((item, index) => {
            const isCreateItem = item.label === (language === 'zh' ? '发布' : 'Create');

            return (
              <button
                key={item.label}
                type="button"
                onClick={isCreateItem ? openComposer : undefined}
                disabled={isCreateItem && hasToken && currentUserQuery.isLoading}
                className={cn(
                  'flex h-11 w-full items-center gap-3 whitespace-nowrap rounded-[8px] px-4',
                  language === 'zh' ? 'text-[13px]' : 'text-sm',
                  index === 0
                    ? isNight
                      ? 'bg-white/16 font-medium text-white'
                      : 'bg-[#eee7f8] font-medium text-[#7352bb]'
                    : isNight
                      ? 'text-white/78 transition hover:bg-white/10 hover:text-white'
                      : 'text-[#5f596a] transition hover:bg-white/70',
                  isCreateItem &&
                    (isNight ? 'font-medium text-white' : 'font-medium text-[#7352bb]'),
                )}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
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
              'mt-5 flex h-12 w-full items-center gap-3 rounded-[8px] border px-3 text-sm font-medium transition',
              isNight
                ? 'border-white/12 bg-white/8 text-white hover:border-white/30 hover:bg-white/12'
                : 'border-[#dfd5ea] bg-white/64 text-[#514164] hover:border-[#c6b8de] hover:bg-white',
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

        <div className="absolute bottom-5 left-5 right-5">
          {settingsOpen ? (
            <div
              className={cn(
                'mb-3 overflow-hidden rounded-[8px] border p-2 shadow-[0_18px_44px_rgba(68,54,86,0.16)]',
                isNight
                  ? 'border-white/12 bg-[#211a2d]/96 text-white'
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
                  'flex h-11 w-full items-center justify-between rounded-[8px] px-3 text-sm transition',
                  isNight
                    ? 'text-white/82 hover:bg-white/10'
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
                  'mt-1 flex h-11 w-full items-center justify-between rounded-[8px] px-3 text-sm transition',
                  isNight
                    ? 'text-white/82 hover:bg-white/10'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span>{text.template}</span>
              </button>
              <button
                type="button"
                onClick={toggleMode}
                className={cn(
                  'mt-1 flex h-11 w-full items-center justify-between rounded-[8px] px-3 text-sm transition',
                  isNight
                    ? 'text-white/82 hover:bg-white/10'
                    : 'text-[#5f596a] hover:bg-[#f3eef8]',
                )}
              >
                <span>{text.mode}</span>
                <span className="flex items-center gap-2 text-xs">
                  <span className={isNight ? 'text-white/72' : 'text-[#8a8493]'}>
                    {isNight ? text.day : text.night}
                  </span>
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
                </span>
              </button>
              <button
                type="button"
                onClick={currentUserQuery.data ? signOut : openAccountAuth}
                disabled={hasToken && currentUserQuery.isLoading}
                className={cn(
                  'mt-1 flex h-11 w-full items-center justify-between rounded-[8px] px-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-55',
                  isNight
                    ? 'text-white/82 hover:bg-white/10'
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
              'flex h-12 w-full items-center gap-3 rounded-[8px] border px-4 text-sm font-medium shadow-sm transition',
              isNight
                ? 'border-white/15 bg-white/10 text-white hover:border-white/35 hover:bg-white/14'
                : 'border-[#dfd5ea] bg-white/72 text-[#514164] hover:border-[#c6b8de] hover:bg-white',
            )}
            aria-expanded={settingsOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            {text.settings}
          </button>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-7 flex items-end justify-between">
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
                'mt-2 text-4xl font-semibold tracking-normal',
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
    {authModalOpen ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#2f2938]/34 px-6 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-auth-title"
      >
        <div className="w-full max-w-[420px] rounded-[8px] border border-[#e7e0ef] bg-white/96 p-6 shadow-[0_28px_70px_rgba(47,41,56,0.24)]">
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

          <form onSubmit={submitAuth} className="space-y-3">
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
              type="email"
              value={authEmail}
              onChange={(event) => {
                resetAuthFeedback();
                setAuthEmail(event.target.value);
              }}
              className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm outline-none focus:border-[#a88bd1]"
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
                className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm outline-none focus:border-[#a88bd1]"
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
              className="h-11 w-full rounded-[8px] border border-[#ddd4e7] bg-white px-3 text-sm outline-none focus:border-[#a88bd1]"
              placeholder={text.password}
              autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
              minLength={authMode === 'register' ? 10 : undefined}
              required
            />

            {authMode === 'register' ? (
              <p className="text-xs leading-5 text-[#8a8493]">{text.passwordHelp}</p>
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
