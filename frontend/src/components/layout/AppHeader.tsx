'use client';

import {
  Bell,
  Feather,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import {
  chineseBrandFont,
  englishBrandFont,
  useLanguage,
  type Language,
} from '@/lib/language';
import { cn } from '@/lib/utils';

const navItems = {
  zh: ['推荐', '关注', '旅行', '手帐', '摄影', '插画', '生活', '灵感', '咖啡', '花园'],
  en: ['for you', 'following', 'travel', 'journal', 'photo', 'sketch', 'life'],
};

const headerCopy = {
  zh: {
    brand: '光影流年',
    search: '搜索灵感、文章、用户...',
    filter: '筛选',
    create: '发布',
    notifications: '通知',
  },
  en: {
    brand: 'Glint',
    search: 'Search inspiration, posts, users',
    filter: 'Filter',
    create: 'Create post',
    notifications: 'Notifications',
  },
};

export function AppHeader() {
  const { language, setLanguage, theme } = useLanguage();
  const copy = headerCopy[language];
  const items = navItems[language];
  const isNight = theme === 'night';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b backdrop-blur-2xl',
        isNight
          ? 'border-white/12 bg-[#13101b]/82 text-white'
          : 'border-[#e7e0ef] bg-white/76',
      )}
    >
      <div className="mx-auto flex h-20 min-w-[1024px] max-w-[1840px] items-center gap-4 px-8">
        <Link href="/" className="mr-2 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ede6fa] text-[#7653be]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span
            className={cn(
              'inline-block whitespace-nowrap tracking-normal',
              language === 'en' ? 'text-[36px] font-semibold' : 'text-[34px] font-normal',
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

        <button
          type="button"
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition',
            isNight
              ? 'border-white/15 bg-white/10 text-white hover:border-white/35'
              : 'border-[#ded4ea] bg-white/74 text-[#60586e] hover:border-[#c6b8de] hover:text-[#4e347f]',
          )}
          aria-label={copy.filter}
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>

        <label
          className={cn(
            'flex h-11 w-[270px] items-center gap-3 rounded-full border px-4 text-sm',
            isNight
              ? 'border-white/15 bg-white/10 text-white/70'
              : 'border-[#ddd4e7] bg-white/74 text-[#8b8494]',
          )}
        >
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <input
            className={cn(
              'w-full bg-transparent outline-none',
              isNight ? 'placeholder:text-white/48' : 'placeholder:text-[#aaa2b5]',
            )}
            placeholder={copy.search}
            type="search"
          />
        </label>

        <nav className="flex flex-1 items-center justify-center gap-1.5 overflow-hidden">
          {items.map((item, index) => (
            <button
              key={item}
              type="button"
              className={cn(
                'h-11 whitespace-nowrap rounded-full font-medium',
                language === 'zh' ? 'px-4 text-[13px]' : 'px-5 text-sm',
                index === 0
                  ? isNight
                    ? 'bg-white/16 text-white shadow-sm'
                    : 'bg-[#ded1f7] text-[#4e347f] shadow-sm'
                  : isNight
                    ? 'border border-white/14 bg-white/8 text-white/76 transition hover:border-white/32 hover:text-white'
                    : 'border border-[#ddd4e7] bg-white/70 text-[#5f596a] transition hover:border-[#c6b8de] hover:text-[#4e347f]',
              )}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full transition',
              isNight ? 'text-white hover:bg-white/10' : 'text-[#30283a] hover:bg-[#f1ecf7]',
            )}
            href="/posts/new"
            aria-label={copy.create}
          >
            <Feather className="h-5 w-5" aria-hidden="true" />
          </Link>
          <button
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full transition',
              isNight ? 'text-white hover:bg-white/10' : 'text-[#30283a] hover:bg-[#f1ecf7]',
            )}
            type="button"
            aria-label={copy.notifications}
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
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
          <Avatar alt="Current user" src={null} />
        </div>
      </div>
    </header>
  );
}
