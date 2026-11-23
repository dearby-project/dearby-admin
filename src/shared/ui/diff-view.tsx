import { cn } from '@dearby/design-system';
import { diffLines } from '@/shared/lib';

const MARK = { same: ' ', removed: '-', added: '+' } as const;
const SR = { same: '', removed: '지워진 줄: ', added: '더해진 줄: ' } as const;

/**
 * 줄 단위 비교(diffLines) 그리기. 지워진 줄은 빨강 · 더해진 줄은 민트 면에 앞머리(-, +)를 함께 붙여 색에만 기대지 않는다.
 * 같은 줄이 길게 이어지면 앞뒤 3줄만 남기고 접는다. 바뀐 곳이 없으면 안내만 보인다
 */
export function DiffView({
  before,
  after,
  label,
}: {
  before: string;
  after: string;
  label: string;
}) {
  const lines = diffLines(before, after);
  const changed = lines.filter((line) => line.kind !== 'same');
  if (changed.length === 0)
    return (
      <p className="px-1 text-caption text-muted-foreground">
        바뀐 곳이 없어요
      </p>
    );

  // 바뀐 줄 둘레 3줄만 보인다
  const CONTEXT = 3;
  const show = lines.map((line, index) =>
    lines
      .slice(Math.max(0, index - CONTEXT), index + CONTEXT + 1)
      .some((near) => near.kind !== 'same')
      ? line
      : null,
  );
  const rows: (
    | { type: 'line'; kind: 'same' | 'removed' | 'added'; text: string }
    | { type: 'gap'; count: number }
  )[] = [];
  let hidden = 0;
  show.forEach((line) => {
    if (line === null) {
      hidden++;
      return;
    }
    if (hidden > 0) rows.push({ type: 'gap', count: hidden });
    hidden = 0;
    rows.push({ type: 'line', ...line });
  });
  if (hidden > 0) rows.push({ type: 'gap', count: hidden });

  const added = changed.filter((line) => line.kind === 'added').length;
  const removed = changed.length - added;
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-caption text-muted-foreground tabular-nums">
        {added}줄 더해지고 {removed}줄 지워졌어요
      </p>
      <pre
        aria-label={label}
        tabIndex={0}
        className="max-h-[32rem] overflow-auto rounded-md border border-border py-2 text-caption leading-relaxed"
      >
        {rows.map((row, i) =>
          row.type === 'gap' ? (
            <div
              key={`gap-${i}`}
              className="px-3 text-muted-foreground"
            >{`… 같은 ${row.count}줄 …`}</div>
          ) : (
            <div
              key={i}
              className={cn(
                'whitespace-pre-wrap break-words px-3',
                row.kind === 'removed' && 'bg-destructive/10 text-destructive',
                row.kind === 'added' && 'bg-accent text-mint-foreground',
              )}
            >
              <span aria-hidden>{MARK[row.kind]} </span>
              <span className="sr-only">{SR[row.kind]}</span>
              {row.text || ' '}
            </div>
          ),
        )}
      </pre>
    </div>
  );
}
