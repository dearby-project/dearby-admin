import type { ReactNode } from 'react';
import Link from 'next/link';
import { Badge, Button, Icon, Skeleton, Text } from '@dearby/design-system';
import {
  kindLabel,
  ProgramLogo,
  VISIBILITY_LABELS,
  type Program,
} from '@/entities/program';
import { ProgramSheet } from '@/features/edit-program';
import { DeleteProgram, HideProgram } from '@/features/manage-program';
import { DetailList, LoadError, PageHeader } from '@/shared/ui';

const dateTime = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
});
const date = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/** 글 줄 목록(소개 세 칸). 비면 "없음" */
const lines = (items: string[]): ReactNode =>
  items.length === 0 ? (
    '없음'
  ) : (
    <ul className="flex list-disc flex-col gap-1 pl-4">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );

/** 프로그램 상세 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function ProgramDetailView({
  program,
  error,
  onRetry,
  onGone,
  children,
}: {
  program: Program | undefined;
  error: string | null;
  onRetry: () => void;
  onGone: () => void;
  /** 항목 아래에 그릴 것(딸린 활동) */
  children?: ReactNode;
}) {
  if (!program)
    return (
      <>
        <PageHeader title="프로그램" />
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        )}
      </>
    );

  const { name, organization, host, activityCounts: counts } = program;
  const hidden = program.hiddenAt !== null;
  return (
    <>
      <PageHeader
        title={name}
        actions={
          <>
            <ProgramSheet
              editing={program}
              title="프로그램 고치기"
              trigger={
                <Button type="button" variant="outline" icon="edit">
                  고치기
                </Button>
              }
            />
            <HideProgram
              program={program}
              trigger={
                <Button type="button" variant="outline">
                  {hidden ? '숨김 풀기' : '숨기기'}
                </Button>
              }
            />
            <DeleteProgram
              program={program}
              onGone={onGone}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive"
                >
                  지우기
                </Button>
              }
            />
          </>
        }
      />
      <nav aria-label="경로" className="-mt-3 mb-5">
        <ol className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
          <li>
            <Link href="/programs" className="rounded-sm hover:underline">
              프로그램
            </Link>
          </li>
          <li className="flex items-center gap-1" aria-current="page">
            <Icon name="chevronRight" size={12} />
            {name}
          </li>
        </ol>
      </nav>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <ProgramLogo program={program} size="lg" />
        <Badge variant="outline">{kindLabel(program.kind)}</Badge>
        {program.visibility !== 'PUBLIC' && (
          <Badge variant="outline">
            {VISIBILITY_LABELS[program.visibility] ?? program.visibility}
          </Badge>
        )}
        {hidden && <Badge variant="destructive">숨김</Badge>}
      </div>
      <DetailList
        items={[
          {
            label: '여는 쪽',
            value: organization ? (
              <Link
                href={`/organizations/${organization.id}`}
                className="hover:underline"
              >
                {[
                  ...organization.ancestors.map((a) => a.name),
                  organization.name,
                ].join(' › ')}
              </Link>
            ) : host ? (
              `${host.name}님 (사용자가 연 프로그램)`
            ) : (
              '연 사람이 탈퇴했어요'
            ),
          },
          { label: '소개', value: program.description ?? '없음' },
          {
            label: '공개 범위',
            value: VISIBILITY_LABELS[program.visibility] ?? program.visibility,
          },
          {
            label: '숨김',
            value: program.hiddenAt
              ? `${dateTime.format(new Date(program.hiddenAt))}에 숨겼어요`
              : '숨기지 않았어요',
          },
          {
            label: '태그',
            value:
              program.tags.length === 0
                ? '없음'
                : program.tags.map((tag) => tag.name).join(', '),
          },
          {
            label: '공식 사이트',
            value: program.websiteUrl ? (
              <a
                href={program.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all hover:underline"
              >
                {program.websiteUrl}
              </a>
            ) : (
              '없음'
            ),
          },
          {
            label: '커버',
            value: program.cover ? (
              <span className="flex flex-col gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- 저장소 주소라 Next 이미지 최적화를 거치지 않는다 */}
                <img
                  src={program.cover.url}
                  alt=""
                  className="aspect-[1200/630] w-full max-w-md rounded-md border border-border object-cover"
                />
                <Text variant="caption" tone="muted" tabular>
                  {program.cover.width} × {program.cover.height}
                </Text>
              </span>
            ) : (
              '없음'
            ),
          },
          {
            label: '로고',
            value: program.logo
              ? `${program.logo.width} × ${program.logo.height}`
              : '없음 (조직 로고로 보여요)',
          },
          {
            label: '브랜드 색',
            value: program.brandColor ? (
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-4 rounded-sm border border-border"
                  style={{ backgroundColor: program.brandColor }}
                />
                <span className="font-mono">{program.brandColor}</span>
              </span>
            ) : (
              '없음'
            ),
          },
          {
            label: '활동',
            value: `모집 중 ${counts.open} · 모집 예정 ${counts.upcoming} · 지난 활동 ${counts.closed}`,
          },
          {
            label: '최근 활동',
            value: program.latestActivityDate
              ? date.format(new Date(program.latestActivityDate))
              : '없음',
          },
          { label: '이런 분께 추천해요', value: lines(program.recommendedFor) },
          { label: '미리 알면 좋아요', value: lines(program.goodToKnow) },
          { label: '얻어 가는 것', value: lines(program.takeaways) },
        ]}
      />
      {children}
    </>
  );
}
