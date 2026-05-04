'use client';

import {
  Bell,
  SlidersHorizontal,
  Feather,
  Menu,
  Search,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import { useLanguage, type Language } from '@/lib/language';

const navItems = {
  zh: ['for you', 'following', '旅行', '手帐', '摄影', '插画', '生活', '灵感', '咖啡', '花园'],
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
  const { language, setLanguage } = useLanguage();
  const copy = headerCopy[language];
  const items = navItems[language];

  return (
    <header className="sticky top-0 z-40 border-b border-[#e7e0ef] bg-white/76 backdrop-blur-2xl">
      <div className="mx-auto flex h-20 min-w-[1024px] max-w-[1840px] items-center gap-5 px-8">
        <button
          className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-[#f0ecf7] text-[#30283a] shadow-sm transition hover:bg-[#e8e0f3]"
          type="button"
          aria-label="Open navigation"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>

        <Link href="/" className="mr-4 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ede6fa] text-[#7653be]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-3xl font-semibold tracking-normal text-[#514164]">
            {copy.brand}
          </span>
        </Link>

        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#ded4ea] bg-white/74 text-[#60586e] transition hover:border-[#c6b8de] hover:text-[#4e347f]"
          aria-label={copy.filter}
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>

        <label className="flex h-11 w-[300px] items-center gap-3 rounded-full border border-[#ddd4e7] bg-white/74 px-4 text-sm text-[#8b8494]">
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <input
            className="w-full bg-transparent outline-none placeholder:text-[#aaa2b5]"
            placeholder={copy.search}
            type="search"
          />
        </label>

        <nav className="flex flex-1 items-center justify-center gap-2">
          {items.map((item, index) => (
            <button
              key={item}
              type="button"
              className={
                index === 0
                  ? 'h-11 rounded-full bg-[#ded1f7] px-6 text-sm font-medium text-[#4e347f] shadow-sm'
                  : 'h-11 rounded-full border border-[#ddd4e7] bg-white/70 px-5 text-sm text-[#5f596a] transition hover:border-[#c6b8de] hover:text-[#4e347f]'
              }
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#30283a] transition hover:bg-[#f1ecf7]"
            href="/posts/new"
            aria-label={copy.create}
          >
            <Feather className="h-5 w-5" aria-hidden="true" />
          </Link>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#30283a] transition hover:bg-[#f1ecf7]"
            type="button"
            aria-label={copy.notifications}
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex h-10 items-center rounded-full border border-[#ddd4e7] bg-white/70 p-1 text-xs font-medium text-[#6d647a]">
            {(['zh', 'en'] as Language[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLanguage(item)}
                className={
                  language === item
                    ? 'h-8 rounded-full bg-[#ded1f7] px-3 text-[#4e347f]'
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
