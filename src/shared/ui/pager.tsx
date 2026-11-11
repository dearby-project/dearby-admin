import { Button, Text } from '@dearby/design-system';

/**
 * 쪽 넘김(이전 · n / m쪽 · 다음). 쪽이 하나뿐이면 그리지 않는다.
 * 끝 쪽에서는 버튼을 disabled 대신 aria-disabled로 막는다: 누른 버튼이 disabled가 되면 초점이 문서로 떨어진다
 */
export function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const go = (to: number) => {
    if (to >= 0 && to < pages) onChange(to);
  };
  return (
    <nav aria-label="쪽" className="mt-4 flex items-center justify-end gap-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-disabled={page === 0}
        className="aria-disabled:opacity-50"
        onClick={() => go(page - 1)}
      >
        이전
      </Button>
      <Text variant="caption" tone="muted" tabular>
        {page + 1} / {pages}쪽
      </Text>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-disabled={page >= pages - 1}
        className="aria-disabled:opacity-50"
        onClick={() => go(page + 1)}
      >
        다음
      </Button>
    </nav>
  );
}
