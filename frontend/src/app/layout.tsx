import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'Glint',
  description: 'A desktop-first content creation community.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Dancing+Script:wght@600;700&family=Great+Vibes&family=Liu+Jian+Mao+Cao&family=Ma+Shan+Zheng&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <Suspense
            fallback={
              <div className="sticky top-0 z-40 h-20 border-b border-white/12 bg-[#13101b]" />
            }
          >
            <AppHeader />
          </Suspense>
          {children}
        </Providers>
      </body>
    </html>
  );
}
