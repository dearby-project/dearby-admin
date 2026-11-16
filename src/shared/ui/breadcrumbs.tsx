import Link from 'next/link';
import { Icon } from '@dearby/design-system';

/** 화면 머리 아래 경로(프로그램 › 활동 › 지금 화면). 마지막 칸이 지금 화면이다(aria-current) */
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="경로" className="-mt-3 mb-5">
      <ol className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li
              key={`${index}-${item.label}`}
              className="flex items-center gap-1"
              aria-current={last ? 'page' : undefined}
            >
              {index > 0 && <Icon name="chevronRight" size={12} />}
              {item.href && !last ? (
                <Link href={item.href} className="rounded-sm hover:underline">
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
