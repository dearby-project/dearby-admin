import { Badge, Text } from '@dearby/design-system';
import {
  fieldLabel,
  LOOP_STATE_HINTS,
  LOOP_STATE_LABELS,
  type CollectionLoop,
  type LoopState,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';

/** 되풀이의 네 단계(수집 → 확인 → 방법 알아내기 → 스킬 적용, 다시 수집으로 돌아간다) */
const STEPS = ['수집', '확인', '방법 알아내기', '스킬 적용'] as const;

/** 상태가 어느 단계에 있는지 */
const STEP_OF: Record<LoopState, number> = {
  IDLE: 0,
  COLLECTING: 0,
  QUEUED: 0,
  RUN_FAILED: 0,
  AWAITING_REVIEW: 1,
  REVIEWED: 1,
  LEARNING: 2,
  NOT_FOUND: 2,
  LEARNING_FAILED: 2,
  SKILL_APPLIED: 3,
};

/** 지금 도는 중(점이 깜빡이는 대신 글로 "진행 중"을 붙인다) */
const RUNNING: LoopState[] = ['COLLECTING', 'LEARNING', 'QUEUED'];
const PROBLEM: LoopState[] = ['NOT_FOUND', 'LEARNING_FAILED', 'RUN_FAILED'];

/**
 * 지금 단계: 단계 표시 줄과 현재 상태 문구. 상태가 바뀌면 화면 읽기에 알린다(aria-live).
 * 알림 영역은 글자가 바뀌기 전에 DOM에 있어야 읽히므로 줄 밖에 늘 둔다
 */
export function LoopStages({ loop }: { loop: CollectionLoop }) {
  const state = loop.state;
  const current = STEP_OF[state];
  const running = RUNNING.includes(state);
  const problem = PROBLEM.includes(state);
  const notFound = (loop.latestLearning?.results ?? []).filter((r) => !r.found);
  return (
    <section
      aria-label="지금 단계"
      className="flex flex-col gap-4 rounded-xl border border-border p-4 md:p-5"
    >
      <p role="status" aria-live="polite" className="sr-only">
        {`${LOOP_STATE_LABELS[state]}. ${LOOP_STATE_HINTS[state]}`}
      </p>
      <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {STEPS.map((step, index) => {
          const here = index === current;
          const done = index < current;
          return (
            <li
              key={step}
              aria-current={here ? 'step' : undefined}
              className={
                here
                  ? 'flex items-center gap-2 rounded-lg border-2 border-foreground px-3 py-2 font-semibold'
                  : 'flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-muted-foreground'
              }
            >
              <span aria-hidden className="tabular-nums">
                {done ? '✓' : index + 1}
              </span>
              <span>{step}</span>
              <span className="sr-only">
                {here ? ' (지금 이 단계)' : done ? ' (지났어요)' : ''}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Text as="h2" variant="title">
            {LOOP_STATE_LABELS[state]}
          </Text>
          {running && <Badge variant="mint">진행 중</Badge>}
          {problem && <Badge variant="destructive">확인이 필요해요</Badge>}
          {state === 'AWAITING_REVIEW' && (
            <Badge variant="mint">확인 전 {loop.unreviewedCount}건</Badge>
          )}
        </div>
        <Text variant="body" tone="muted">
          {LOOP_STATE_HINTS[state]}
        </Text>
        {loop.requestedAt && (
          <Text variant="caption" tone="muted">
            {formatDateTime(loop.requestedAt)}에 다시 수집을 요청했어요. 배치가
            가져가기를 기다리는 중이에요
          </Text>
        )}
      </div>
      {state === 'NOT_FOUND' && notFound.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notFound.map((result) => (
            <li key={result.field} className="rounded-md bg-muted px-3 py-2">
              <Text variant="body" className="font-semibold">
                {fieldLabel(result.field)}
              </Text>
              <Text variant="body" className="whitespace-pre-wrap break-words">
                {result.reason ?? '까닭이 적혀 있지 않아요'}
              </Text>
            </li>
          ))}
        </ul>
      )}
      {state === 'LEARNING_FAILED' && (
        <Text
          variant="body"
          tone="destructive"
          className="whitespace-pre-wrap break-words"
        >
          {loop.latestLearning?.error ?? '까닭이 적혀 있지 않아요'}
        </Text>
      )}
      {state === 'RUN_FAILED' && (
        <Text
          variant="body"
          tone="destructive"
          className="whitespace-pre-wrap break-words"
        >
          {loop.latestRun?.error ?? '까닭이 적혀 있지 않아요'}
        </Text>
      )}
    </section>
  );
}
