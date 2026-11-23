import { Badge, Skeleton, Text } from '@dearby/design-system';
import {
  fieldLabel,
  LEARNING_STATUS_LABELS,
  safeHref,
  useCollectionLearnings,
  type CollectionLearning,
  type CollectionLoop,
  type LearningFieldResult,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';
import { LoadError, Section } from '@/shared/ui';

/** 방법 알아내기: 가장 최근 한 번의 칸별 결과와 지난 기록 */
export function LearningSection({ loop }: { loop: CollectionLoop }) {
  const learning = loop.latestLearning;
  const history = useCollectionLearnings(loop.programId);
  return (
    <Section title="방법 알아내기">
      {!learning ? (
        <Text variant="body" tone="muted" className="px-1">
          아직 없어요. 틀린 칸에 정답을 남기면 수집기가 정답을 찾는 방법을
          알아내요
        </Text>
      ) : (
        <LearningCard learning={learning} />
      )}
      {history.isError ? (
        <LoadError
          message="지난 기록을 불러오지 못했어요"
          onRetry={() => void history.refetch()}
        />
      ) : !history.data ? (
        <Skeleton className="h-6 w-full" />
      ) : (
        history.data.length > 1 && (
          <details>
            <summary className="cursor-pointer rounded-md text-body outline-none focus-visible:ring-2 focus-visible:ring-ring">
              지난 기록 {history.data.length}개
            </summary>
            <ol className="mt-2 flex flex-col gap-2">
              {history.data.map((past) => (
                <li
                  key={past.id}
                  className="rounded-md border border-border px-3 py-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {LEARNING_STATUS_LABELS[past.status]}
                    </Badge>
                    <Text variant="caption" tone="muted" tabular>
                      {formatDateTime(past.requestedAt)} ·{' '}
                      {past.trigger === 'HINT' ? '힌트' : '정답'}
                    </Text>
                  </div>
                  <Text variant="body">
                    {past.fields.map(fieldLabel).join(', ')}
                  </Text>
                  {past.error && (
                    <Text variant="caption" tone="destructive">
                      {past.error}
                    </Text>
                  )}
                </li>
              ))}
            </ol>
          </details>
        )
      )}
    </Section>
  );
}

function LearningCard({ learning }: { learning: CollectionLearning }) {
  const waiting =
    learning.status === 'REQUESTED' || learning.status === 'RUNNING';
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant={
            learning.status === 'APPLIED'
              ? 'mint'
              : learning.status === 'FAILED' || learning.status === 'NOT_FOUND'
                ? 'destructive'
                : 'outline'
          }
        >
          {LEARNING_STATUS_LABELS[learning.status]}
        </Badge>
        <Text variant="caption" tone="muted" tabular>
          {formatDateTime(learning.finishedAt ?? learning.requestedAt)} ·{' '}
          {learning.trigger === 'HINT' ? '힌트를 적어서' : '정답을 남겨서'} ·{' '}
          {learning.fields.map(fieldLabel).join(', ')}
        </Text>
      </div>
      {waiting && (
        <Text variant="body" tone="muted">
          남겨 주신 정답과 받아 둔 페이지를 견줘 방법을 알아내고 있어요
        </Text>
      )}
      {learning.error && (
        <Text
          variant="body"
          tone="destructive"
          className="whitespace-pre-wrap break-words"
        >
          {learning.error}
        </Text>
      )}
      {learning.results && (
        <ul className="flex flex-col gap-3">
          {learning.results.map((result) => (
            <li
              key={result.field}
              className="rounded-md border border-border px-4 py-3"
            >
              <ResultRow result={result} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResultRow({ result }: { result: LearningFieldResult }) {
  const href = safeHref(result.pageUrl);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Text as="h4" variant="control">
          {fieldLabel(result.field)}
        </Text>
        <Badge variant={result.found ? 'mint' : 'destructive'}>
          <span aria-hidden>{result.found ? '✓ ' : '✕ '}</span>
          {result.found ? '방법을 찾음' : '찾지 못함'}
        </Badge>
      </div>
      {result.found ? (
        <>
          {result.method && (
            <Detail label="알아낸 방법">
              <span className="whitespace-pre-wrap break-words">
                {result.method}
              </span>
            </Detail>
          )}
          {result.quote && (
            <Detail label="근거 구절">
              <blockquote className="whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-muted-foreground">
                {result.quote}
              </blockquote>
              {result.pageUrl &&
                (href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-caption hover:underline"
                  >
                    {result.pageUrl}
                  </a>
                ) : (
                  <span className="break-all text-caption">
                    {result.pageUrl}
                  </span>
                ))}
            </Detail>
          )}
          {result.whyWrong && (
            <Detail label="왜 틀렸나">
              <span className="whitespace-pre-wrap break-words">
                {result.whyWrong}
              </span>
            </Detail>
          )}
        </>
      ) : (
        <Detail label="찾지 못한 까닭">
          <span className="whitespace-pre-wrap break-words">
            {result.reason ?? '까닭이 적혀 있지 않아요'}
          </span>
          <span className="text-caption text-muted-foreground">
            이 칸은 위의 &quot;힌트가 필요한 칸&quot;이나 아래 &quot;칸별
            힌트&quot;에서 어디서 찾는지 알려 주세요
          </span>
        </Detail>
      )}
    </div>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      {children}
    </div>
  );
}
