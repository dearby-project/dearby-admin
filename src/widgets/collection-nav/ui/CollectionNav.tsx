'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@dearby/design-system';

const TABS = [
  { label: '수집', href: '/collection', also: ['/collection/items'] },
  { label: '되풀이', href: '/collection/loop', also: [] },
  { label: '대상 찾기', href: '/collection/discover', also: [] },
  { label: '지침', href: '/collection/instructions', also: [] },
  { label: '일치율', href: '/collection/accuracy', also: [] },
  { label: '서비스 토큰', href: '/collection/tokens', also: [] },
] as const;

/** 자동 수집 화면들 사이의 이동줄(수집 · 되풀이 · 대상 찾기 · 지침 · 일치율 · 서비스 토큰). 각 화면이 화면 머리 아래에 둔다 */
export function CollectionNav() {
  const pathname = usePathname();
  const isCurrent = (tab: (typeof TABS)[number]) =>
    pathname === tab.href ||
    tab.also.some((prefix) => pathname.startsWith(prefix));
  return (
    <nav
      aria-label="자동 수집"
      className="-mt-2 mb-5 flex gap-1 overflow-x-auto border-b border-border"
    >
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={isCurrent(tab) ? 'page' : undefined}
          className={cn(
            '-mb-px shrink-0 rounded-t-md border-b-2 px-3 py-2 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isCurrent(tab)
              ? 'border-foreground font-semibold text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
