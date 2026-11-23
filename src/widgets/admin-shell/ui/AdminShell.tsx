'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Button,
  cn,
  Icon,
  Text,
  Wordmark,
  type IconName,
} from '@dearby/design-system';
import { SignOutButton } from '@/features/auth';

type NavItem = {
  label: string;
  icon: IconName;
  /** 없으면 아직 화면이 없어 누를 수 없다 */
  href?: string;
  /** 이 앞부분으로 시작하는 주소에서 고른 상태(없으면 href) */
  section?: string;
};

// 운영 메뉴(이슈 #7 순서). 화면이 있는 것만 켠다
const NAV: readonly NavItem[] = [
  {
    label: '조직',
    icon: 'group',
    href: '/organizations',
    section: '/organizations',
  },
  { label: '프로그램', icon: 'books', href: '/programs' },
  { label: '활동', icon: 'calendar', href: '/activities' },
  { label: '활동 추가', icon: 'add', href: '/activities/new' },
  {
    label: '수집',
    icon: 'sparkle',
    href: '/collection',
    section: '/collection',
  },
  { label: '분류', icon: 'hash', href: '/categories' },
  { label: '승인', icon: 'checkmark', href: '/club-requests' },
  { label: '지난 활동', icon: 'flag', href: '/past-activity-requests' },
  { label: '신고', icon: 'info', href: '/reports' },
  { label: '문의', icon: 'mail', href: '/inquiries' },
  { label: '필터 구성', icon: 'filter' },
];

// 줄 모양은 디자인 시스템 Sidebar.NavItem과 같다(높이 44, 고른 줄은 민트 면). 그 부품은 링크 주소 · 비활성을 받지 않아 같은 값으로 직접 그린다
const row =
  'h-11 w-full justify-start gap-3 rounded-md px-3 shadow-none active:scale-100 [&_svg]:size-[22px]';

/**
 * 운영자 화면 틀(넓은 화면 중심): 왼쪽 메뉴(220, 화면 높이에 붙어 있음)와 오른쪽 내용.
 * 768보다 좁으면 메뉴가 위로 올라가 가로로 넘긴다. 화면마다 내용 맨 위에 PageHeader(h1)를 둔다
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefix = (item: NavItem) => item.section ?? item.href;
  // 여러 줄이 맞으면 가장 긴 주소의 줄만 고른다(/activities/new에서 "활동"과 "활동 추가"가 함께 켜지지 않게)
  const longest = Math.max(
    0,
    ...NAV.map((item) => {
      const from = prefix(item);
      return from !== undefined && pathname.startsWith(from) ? from.length : 0;
    }),
  );
  const current = (item: NavItem) => {
    const from = prefix(item);
    return (
      from !== undefined && pathname.startsWith(from) && from.length === longest
    );
  };

  return (
    <div className="min-h-dvh bg-background text-foreground md:grid md:grid-cols-[220px_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-control focus:px-3 focus:py-2 focus:shadow-control"
      >
        본문으로 건너뛰기
      </a>
      <aside className="flex flex-col gap-5 border-border px-3 pb-4 pt-5 max-md:border-b md:sticky md:top-0 md:h-dvh md:border-r">
        <Link
          href="/"
          className="flex h-[33px] items-center gap-2 rounded-md px-3 pt-[5px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wordmark />
          <Text variant="control" tone="muted">
            운영
          </Text>
        </Link>
        <nav aria-label="운영 메뉴" className="min-w-0">
          <ul className="flex gap-0.5 max-md:overflow-x-auto md:flex-col">
            {NAV.map((item) => (
              <li key={item.label} className="shrink-0">
                {item.href ? (
                  <Button
                    asChild
                    variant="plain"
                    className={cn(
                      row,
                      current(item)
                        ? 'bg-accent text-mint-foreground'
                        : 'text-muted-foreground',
                    )}
                  >
                    <Link
                      href={item.href}
                      aria-current={current(item) ? 'page' : undefined}
                    >
                      <Icon name={item.icon} />
                      {item.label}
                    </Link>
                  </Button>
                ) : (
                  // 아직 화면이 없는 메뉴: 누를 수 없고 Tab으로도 가지 않는다. 화면 읽기에는 "준비 중"을 함께 읽힌다
                  <span
                    className={cn(
                      row,
                      'flex items-center font-semibold text-muted-foreground opacity-45',
                    )}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                    <span className="sr-only"> (준비 중)</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <SignOutButton className="md:mt-auto" />
      </aside>
      <main id="content" className="min-w-0 px-6 py-6 md:px-10">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
