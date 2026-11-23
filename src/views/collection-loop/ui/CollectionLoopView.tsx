import Link from 'next/link';
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { SeriesSelect, type CollectionLoop } from '@/entities/collection';
import { LoadError, PageHeader, Section } from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { FieldHintRow } from '@/features/edit-field-hint';
import { RequestCollectionButton } from '@/features/request-collection';
import { useFieldHints } from '@/entities/collection';
import { InstructionSection } from './InstructionSection';
import { LearningSection } from './LearningSection';
import { LoopItemCard } from './LoopItemCard';
import { LoopStages } from './LoopStages';

/** 수집 되풀이 화면 그리기(상태 없음): 값과 동작은 props로 받는다 */
export function CollectionLoopView({
  programId,
  onProgramId,
  loop,
  error,
  onRetry,
}: {
  programId: string;
  onProgramId: (programId: string) => void;
  loop: CollectionLoop | undefined;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <>
      <PageHeader
        title="수집"
        actions={
          programId && (
            <Link
              href={`/programs/${programId}`}
              className="rounded-md text-body text-muted-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              시리즈 상세
            </Link>
          )
        }
      />
      <CollectionNav />
      <div className="mb-5 flex max-w-sm flex-col gap-3">
        <SeriesSelect
          value={programId}
          onChange={onProgramId}
          noneLabel="시리즈를 골라 주세요"
        />
      </div>
      {programId === '' ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>시리즈를 골라 주세요</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : error && !loop ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : !loop ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : (
        <LoopBody loop={loop} />
      )}
    </>
  );
}

function LoopBody({ loop }: { loop: CollectionLoop }) {
  const busy = ['COLLECTING', 'LEARNING', 'QUEUED'].includes(loop.state);
  const hints = useFieldHints(loop.programId);
  const needed = loop.hintsNeeded;
  return (
    <div className="flex flex-col gap-6">
      <LoopStages loop={loop} />
      <div className="flex flex-wrap items-start gap-3">
        <RequestCollectionButton
          programId={loop.programId}
          runsToday={loop.manualRunsToday}
          runsLimit={loop.manualRunsLimit}
          variant="mint"
          disabled={loop.state === 'COLLECTING' || loop.state === 'QUEUED'}
        />
      </div>
      {needed.length > 0 && (
        <Section title="힌트가 필요한 칸">
          <ul className="flex flex-col gap-4">
            {needed.map((hint) => (
              <li key={`${hint.field}-${hint.reason}`}>
                <FieldHintRow programId={loop.programId} hint={hint} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section
        title={`이번 결과 ${loop.items.length}건`}
        actions={
          loop.unreviewedCount > 0 && (
            <Text variant="caption" tone="muted" tabular>
              확인 전 {loop.unreviewedCount}건
            </Text>
          )
        }
      >
        {loop.items.length === 0 ? (
          <Text variant="body" tone="muted" className="px-1">
            {busy
              ? '수집이 끝나면 여기에 결과가 보여요'
              : '이번 실행에서 올라온 결과가 없어요'}
          </Text>
        ) : (
          <ul className="flex flex-col gap-4">
            {loop.items.map((item) => (
              <li key={item.id}>
                <LoopItemCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <LearningSection loop={loop} />
      <InstructionSection loop={loop} />
      <Section title="칸별 힌트">
        <Text variant="caption" tone="muted" className="px-1">
          같은 칸이 두 번 이상 틀리면 힌트를 적어 달라고 안내해요. 두 번이 되기
          전에도 적을 수 있고, 힌트는 방법 알아내기와 다음 수집에 함께 넘어가요
        </Text>
        {hints.isError ? (
          <LoadError
            message="힌트를 불러오지 못했어요"
            onRetry={() => void hints.refetch()}
          />
        ) : !hints.data ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <ul className="flex flex-col gap-4 divide-y divide-border">
            {hints.data
              .filter((hint) => !needed.some((n) => n.field === hint.field))
              .map((hint) => (
                <li
                  key={`${hint.field}-${hint.needsHint}-${hint.hint?.updatedAt ?? ''}`}
                  className="pt-4 first:pt-0"
                >
                  <FieldHintRow programId={loop.programId} hint={hint} />
                </li>
              ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
