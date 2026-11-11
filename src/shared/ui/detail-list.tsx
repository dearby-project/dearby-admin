import type { ReactNode } from 'react';
import { cn } from '@dearby/design-system';

/** 상세(이름 · 값 쌍). 시트 안에서 고르는 대상 · 지울 대상을 보일 때 쓴다 */
export function DetailList({
  items,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        'grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-md bg-muted px-4 py-3 text-body',
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
