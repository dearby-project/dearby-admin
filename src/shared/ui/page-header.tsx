import type { ReactNode } from 'react';
import { Text } from '@dearby/design-system';

/**
 * 화면 머리: 왼쪽 제목(h1), 오른쪽 화면 액션. 제목은 초점을 받을 수 있어(tabIndex -1)
 * 연 버튼이 사라진 뒤(지움 · 합침) 시트 · 대화상자가 닫히면 초점이 여기로 온다(restoreFocus)
 */
export function PageHeader({
  title,
  actions,
}: {
  title: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex min-h-11 flex-wrap items-center gap-3">
      <Text variant="title" tabIndex={-1} className="flex-1 outline-none">
        {title}
      </Text>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
