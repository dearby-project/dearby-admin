import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeScript } from '@/shared/lib';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Dearby 운영', template: '%s · Dearby 운영' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // 첫 그림 전 스크립트가 <html>에 .dk를 붙이니 서버 HTML과 class가 다를 수 있다
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
