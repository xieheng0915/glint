import {
  Bell,
  Feather,
  Menu,
  Search,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';

const navItems = ['for you', 'following', 'travel', 'journal', 'photo', 'sketch', 'life'];

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e7e0ef] bg-white/76 backdrop-blur-2xl">
      <div className="mx-auto flex h-20 min-w-[1024px] max-w-[1840px] items-center gap-6 px-8">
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
            Glint
          </span>
        </Link>

        <label className="flex h-11 w-[320px] items-center gap-3 rounded-full border border-[#ddd4e7] bg-white/74 px-4 text-sm text-[#8b8494]">
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <input
            className="w-full bg-transparent outline-none placeholder:text-[#aaa2b5]"
            placeholder="Search inspiration, posts, users"
            type="search"
          />
        </label>

        <nav className="flex flex-1 items-center justify-center gap-3">
          {navItems.map((item, index) => (
            <button
              key={item}
              type="button"
              className={
                index === 0
                  ? 'h-11 rounded-full bg-[#ded1f7] px-7 text-sm font-medium text-[#4e347f] shadow-sm'
                  : 'h-11 rounded-full border border-[#ddd4e7] bg-white/70 px-6 text-sm text-[#5f596a] transition hover:border-[#c6b8de] hover:text-[#4e347f]'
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
            aria-label="Create post"
          >
            <Feather className="h-5 w-5" aria-hidden="true" />
          </Link>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#30283a] transition hover:bg-[#f1ecf7]"
            type="button"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
          </button>
          <Avatar alt="Current user" src={null} />
        </div>
      </div>
    </header>
  );
}
