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
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  cursorFromUrl,
  getApiErrorMessage,
  getCategories,
  getCurrentUser,
  getPosts,
  getStoredAccessToken,
  getTags,
  loginUser,
  registerUser,
} from '@/lib/api';
import { useLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

type AuthMode = 'sign-in' | 'register';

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
    feedKicker: '首页',
    feedTitle: '最新灵感流',
    feedDescription: '收集旅行、手帐、摄影、插画和生活里的闪光瞬间。',
    loading: '正在加载已发布内容',
    loadMore: '加载更多',
    start: '开始新创作',
    authTitle: '登录后开始创作',
    authDescription: '注册或登录你的账号，然后继续进入创作页面。',
    email: '邮箱',
    username: '用户名',
    password: '密码',
    register: '注册',
    signIn: '登录',
    createAccount: '创建账号',
    passwordHelp: '至少 10 个字符，避免常见密码或纯数字密码。',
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
    feedKicker: 'Home feed',
    feedTitle: 'Fresh glints from the community',
    feedDescription:
      'A quiet feed for field notes, essays, sketches, photographs, and small useful sparks.',
    loading: 'Loading published posts',
    loadMore: 'Load more',
    start: 'Start a new post',
    authTitle: 'Sign in to start creating',
    authDescription: 'Create or sign in to your account, then continue to the composer.',
    email: 'Email',
    username: 'Username',
    password: 'Password',
    register: 'Register',
    signIn: 'Sign in',
    createAccount: 'Create account',
    passwordHelp: 'Use at least 10 characters. Avoid common or numeric-only passwords.',
  },
};

const fallbackCategories = ['旅行', '手帐', '摄影', '插画', '生活', '灵感', '咖啡', '花园'];

export function HomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language } = useLanguage();
  const text = copy[language];
  const [hasToken, setHasToken] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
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

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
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
      setAuthVersion((version) => version + 1);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      router.push('/posts/new');
    },
  });

  const posts = postsQuery.data?.pages.flatMap((page) => page.results) ?? [];
  const categories = categoriesQuery.data ?? [];
  const tags = tagsQuery.data ?? [];
  const visibleCategories = categories.length
    ? categories.map((category) => category.name)
    : language === 'zh'
      ? fallbackCategories
      : [];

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

    setAuthModalOpen(true);
  }

  return (
    <>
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
              className={cn(
                'flex h-11 w-full items-center gap-3 rounded-[8px] px-4 whitespace-nowrap',
                language === 'zh' ? 'text-[13px]' : 'text-sm',
                index === 0
                  ? 'bg-[#eee7f8] font-medium text-[#7352bb]'
                  : 'text-[#5f596a] transition hover:bg-white/70',
              )}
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
                  className={cn(
                    'flex h-10 w-full items-center justify-between rounded-[8px] px-3 text-[#625a70] transition hover:bg-white/70',
                    language === 'zh' ? 'text-[13px]' : 'text-sm',
                  )}
                >
                  <span className="whitespace-nowrap">{category}</span>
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

        <button
          type="button"
          onClick={openComposer}
          disabled={hasToken && currentUserQuery.isLoading}
          className="absolute bottom-5 left-5 right-5 overflow-hidden rounded-[8px] border border-[#d9cdec] px-5 py-5 text-left text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:scale-[1.01]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(88,55,151,0.78), rgba(125,92,198,0.3)), url(/images/mainpage-fuji-sakura.png)',
            backgroundPosition: 'left 2px bottom -8px',
            backgroundSize: '780px auto',
          }}
        >
          <span className="flex items-center whitespace-nowrap">
            {hasToken && currentUserQuery.isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {text.start}
          </span>
        </button>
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
                {text.authTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#746f7d]">
                {text.authDescription}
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
