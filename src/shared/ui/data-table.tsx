import type { ReactNode } from 'react';
import { cn } from '@dearby/design-system';

/**
 * 목록 표(디자인 시스템에 표 부품이 없어 어드민에 최소로 둔다). 머리 칸은 columns, 줄은 children(DataRow)이다.
 * caption은 화면 읽기에만 읽히는 표 이름이다(보이는 제목은 화면 머리에 있다)
 */
export function DataTable({
  caption,
  columns,
  children,
}: {
  caption: string;
  columns: { label: string; className?: string; hidden?: boolean }[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-left text-body">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={cn(
                  'h-10 px-4 text-caption font-semibold text-muted-foreground',
                  column.className,
                )}
              >
                {column.hidden ? (
                  <span className="sr-only">{column.label}</span>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function DataRow({ children }: { children: ReactNode }) {
  return <tr className="border-t border-border">{children}</tr>;
}

/** 칸 하나. header면 그 줄의 이름 칸(th scope=row)이라 화면 읽기가 줄마다 이 값을 함께 읽는다 */
export function DataCell({
  header,
  colSpan,
  className,
  children,
}: {
  header?: boolean;
  colSpan?: number;
  className?: string;
  children: ReactNode;
}) {
  const Cell = header ? 'th' : 'td';
  return (
    <Cell
      scope={header ? 'row' : undefined}
      colSpan={colSpan}
      className={cn('px-4 py-2.5 align-middle font-normal', className)}
    >
      {children}
    </Cell>
  );
}
