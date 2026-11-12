import type { ReactNode } from 'react';

/** 상세(이름 · 값 쌍). 시트 안에서 고르는 대상 · 지울 대상을 보일 때 쓴다 */
export function DetailList({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-md border border-border px-4 py-3 text-body">
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
