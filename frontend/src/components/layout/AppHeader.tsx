'use client';

import {
  Bell,
  Feather,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import {
  clearAuthTokens,
  getCurrentUser,
  getTags,
  getStoredAccessToken,
  onAuthChanged,
} from '@/lib/api';
import {
  chineseBrandFont,
  englishBrandFont,
  useLanguage,
  type Language,
} from '@/lib/language';
import { cn } from '@/lib/utils';

type TopicNavItem = {
  key: string;
  label: string;
  topic?: string;
  feed?: 'following';
};

const topicNavCopy = {
  zh: {
    recommended: '推荐',
    following: '关注',
  },
  en: {
    recommended: 'for you',
    following: 'following',
  },
};

const englishTagLabels: Record<string, string> = {
  architecture: 'architecture',
  coffee: 'coffee',
  food: 'food',
  garden: 'garden',
  illustration: 'sketch',
  inspiration: 'inspiration',
  journal: 'journal',
  lifestyle: 'life',
  nature: 'nature',
  photography: 'photo',
  travel: 'travel',
};

const headerCopy = {
  zh: {
    brand: '光影流年',
    create: '发布',
    notifications: '通知',
  },
  en: {
    brand: 'Glint',
    create: 'Create post',
    notifications: 'Notifications',
  },
};

export function AppHeader() {
  const queryClient = useQueryClient();
  const { language, setLanguage, theme } = useLanguage();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const copy = headerCopy[language];
  const isNight = theme === 'night';
  const hideTopicNav = /^\/posts\/[^/]+\/edit\/?$/.test(pathname);
  const activeTopic = searchParams.get('topic');
  const activeFeed = searchParams.get('feed');
  const [mounted, setMounted] = useState(false);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const syncAuthState = () => setHasToken(Boolean(getStoredAccessToken()));

    syncAuthState();
    return onAuthChanged(syncAuthState);
  }, []);

  const currentUserQuery = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  });

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
    enabled: !hideTopicNav,
    refetchInterval: 10 * 1000,
    refetchOnWindowFocus: 'always',
    staleTime: 0,
  });

  const topicTags = tagsQuery.data ?? [];
  const items: TopicNavItem[] = [
    {
      key: 'recommended',
      label: topicNavCopy[language].recommended,
    },
    ...topicTags.map((tag) => ({
      key: `tag-${tag.slug}`,
      label: language === 'en' ? englishTagLabels[tag.slug] ?? tag.name : tag.name,
      topic: tag.slug,
    })),
  ];

  useEffect(() => {
    if (!currentUserQuery.isError) return;
    clearAuthTokens();
    setHasToken(false);
    queryClient.removeQueries({ queryKey: ['current-user'] });
  }, [currentUserQuery.isError, queryClient]);

  function getTopicHref(item: TopicNavItem) {
    const params = new URLSearchParams();
    if (item.topic) params.set('topic', item.topic);
    if (item.feed) params.set('feed', item.feed);
    const query = params.toString();
    return query ? `/?${query}` : '/';
  }

  function isTopicActive(item: TopicNavItem) {
    if (item.feed) return activeFeed === item.feed;
    if (item.topic) return !activeFeed && activeTopic === item.topic;
    return !activeFeed && !activeTopic;
  }

  if (!mounted) {
    return (
      <header
        suppressHydrationWarning
        className="glint-app-header sticky top-0 z-40 h-20 border-b border-white/12 bg-[#13101b] text-white backdrop-blur-2xl"
      />
    );
  }

  return (
    <header
      className={cn(
        'glint-app-header sticky top-0 z-40 border-b backdrop-blur-2xl',
        isNight
          ? 'border-white/12 bg-[#13101b]/82 text-white'
          : 'border-[#e7e0ef] bg-white/76',
      )}
    >
      <div className="mx-auto flex h-[clamp(4.25rem,5.6vw,5rem)] w-full max-w-[1840px] items-center gap-[clamp(0.5rem,1vw,1rem)] px-[clamp(1rem,2vw,2rem)]">
        <Link href="/" className="mr-[clamp(0.25rem,0.8vw,0.5rem)] flex items-center gap-[clamp(0.5rem,1vw,0.75rem)]">
          <span className="flex h-[clamp(2.25rem,3vw,2.75rem)] w-[clamp(2.25rem,3vw,2.75rem)] items-center justify-center rounded-full bg-[#ede6fa] text-[#7653be]">
            <Sparkles className="h-[clamp(1rem,1.4vw,1.25rem)] w-[clamp(1rem,1.4vw,1.25rem)]" aria-hidden="true" />
          </span>
          <span
            className={cn(
              'inline-block whitespace-nowrap tracking-normal',
              language === 'en'
                ? 'text-[clamp(1.75rem,2.6vw,2.25rem)] font-semibold'
                : 'text-[clamp(1.625rem,2.45vw,2.125rem)] font-normal',
              isNight ? 'text-white' : 'text-[#514164]',
            )}
            style={{
              fontFamily: language === 'en' ? englishBrandFont : chineseBrandFont,
              textShadow: '0 6px 18px rgba(125, 92, 198, 0.18)',
              transform: language === 'zh' ? 'skew(-7deg)' : undefined,
              transformOrigin: 'center',
            }}
          >
            {copy.brand}
          </span>
        </Link>

        {hideTopicNav ? (
          <div className="flex-1" />
        ) : (
          <nav className="glint-scrollbar flex min-w-0 flex-1 items-center gap-[clamp(0.25rem,0.6vw,0.375rem)] overflow-x-auto overflow-y-hidden px-1 py-2">
            {items.map((item) => {
              const isActive = isTopicActive(item);

              return (
                <Link
                  key={item.key}
                  href={getTopicHref(item)}
                  className={cn(
                    'flex h-[clamp(2.25rem,3vw,2.75rem)] shrink-0 items-center whitespace-nowrap rounded-full font-medium',
                    language === 'zh'
                      ? 'px-[clamp(0.75rem,1.2vw,1rem)] text-[clamp(12px,0.9vw,13px)]'
                      : 'px-[clamp(0.9rem,1.5vw,1.25rem)] text-[clamp(13px,0.95vw,14px)]',
                    isActive
                      ? isNight
                        ? 'bg-white/16 text-white shadow-sm'
                        : 'bg-[#ded1f7] text-[#4e347f] shadow-sm'
                      : isNight
                        ? 'border border-white/14 bg-white/8 text-white/76 transition hover:border-white/32 hover:text-white'
                        : 'border border-[#ddd4e7] bg-white/70 text-[#5f596a] transition hover:border-[#c6b8de] hover:text-[#4e347f]',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-[clamp(0.5rem,1vw,1rem)]">
          <Link
            className={cn(
              'flex h-[clamp(2.25rem,3vw,2.75rem)] w-[clamp(2.25rem,3vw,2.75rem)] items-center justify-center rounded-full transition',
              isNight ? 'text-white hover:bg-white/10' : 'text-[#30283a] hover:bg-[#f1ecf7]',
            )}
            href="/posts/new"
            aria-label={copy.create}
            title={copy.create}
          >
            <Feather className="h-[clamp(1rem,1.4vw,1.25rem)] w-[clamp(1rem,1.4vw,1.25rem)]" aria-hidden="true" />
          </Link>
          <button
            className={cn(
              'flex h-[clamp(2.25rem,3vw,2.75rem)] w-[clamp(2.25rem,3vw,2.75rem)] items-center justify-center rounded-full transition',
              isNight ? 'text-white hover:bg-white/10' : 'text-[#30283a] hover:bg-[#f1ecf7]',
            )}
            type="button"
            aria-label={copy.notifications}
          >
            <Bell className="h-[clamp(1rem,1.4vw,1.25rem)] w-[clamp(1rem,1.4vw,1.25rem)]" aria-hidden="true" />
          </button>
          <div
            className={cn(
              'flex h-10 items-center rounded-full border p-1 text-xs font-medium',
              isNight
                ? 'border-white/14 bg-white/8 text-white/70'
                : 'border-[#ddd4e7] bg-white/70 text-[#6d647a]',
            )}
          >
            {(['zh', 'en'] as Language[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLanguage(item)}
                className={
                  language === item
                    ? isNight
                      ? 'h-8 rounded-full bg-white/18 px-3 text-white'
                      : 'h-8 rounded-full bg-[#ded1f7] px-3 text-[#4e347f]'
                    : isNight
                      ? 'h-8 rounded-full px-3 transition hover:bg-white/10'
                      : 'h-8 rounded-full px-3 transition hover:bg-white'
                }
              >
                {item === 'zh' ? '中' : 'EN'}
              </button>
            ))}
          </div>
          {currentUserQuery.data ? (
            <Link href="/me" aria-label={currentUserQuery.data.username}>
              <Avatar
                alt={currentUserQuery.data.username}
                src={currentUserQuery.data.avatar}
              />
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
