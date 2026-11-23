import Link from 'next/link';
import { Badge, Text } from '@dearby/design-system';
import {
  CandidateStatusBadge,
  safeHref,
  type CollectionCandidate,
} from '@/entities/collection';
import { kindLabel } from '@/entities/program';
import { formatDateTime } from '@/shared/lib';
import {
  ApproveCandidate,
  DismissCandidate,
} from '@/features/manage-discovery';

/** 새 탭으로 여는 바깥 주소(http · https만, 아니면 글자로) */
function ExternalLink({ url, label }: { url: string; label?: string }) {
  const href = safeHref(url);
  if (!href)
    return <span className="break-all text-muted-foreground">{url}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label ?? url}
      <span className="sr-only"> (새 탭에서 열려요)</span>
    </a>
  );
}

/**
 * 후보 한 장: 이름 · 종류 · 공식 사이트 · 한 줄 설명 · 되풀이 여부, 근거(주소 · 구절 · 확인됨 여부).
 * 확인 대기면 "시리즈로 만들기" · "버리기", 만들었거나 이미 있는 시리즈에 이어졌으면 그 시리즈로 가는 링크.
 * 근거가 받은 페이지와 맞지 않은 후보(evidenceVerified false)는 "근거 미확인"으로 표시한다
 */
export function CandidateCard({
  candidate,
  showOrganization = false,
}: {
  candidate: CollectionCandidate;
  showOrganization?: boolean;
}) {
  const unverified = candidate.evidenceVerified === false;
  return (
    <article
      aria-label={`후보 ${candidate.name}`}
      className="flex flex-col gap-3 rounded-xl border border-border p-4 md:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text as="h3" variant="control" className="break-words">
          {candidate.name}
        </Text>
        <Badge variant="outline">{kindLabel(candidate.kind)}</Badge>
        <CandidateStatusBadge status={candidate.status} />
        {unverified && (
          <Badge variant="destructive">
            <span aria-hidden>! </span>근거 미확인
          </Badge>
        )}
        <Badge variant="outline">
          {candidate.recurring ? '되풀이되는 시리즈' : '되풀이 확인 안 됨'}
        </Badge>
      </div>
      {showOrganization && candidate.organizationName && (
        <Text variant="caption" tone="muted">
          조직:{' '}
          <Link
            href={`/collection/discover?organizationId=${candidate.organizationId}`}
            className="rounded-sm underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {candidate.organizationName}
          </Link>
        </Text>
      )}
      {candidate.description && (
        <Text variant="body" className="whitespace-pre-wrap break-words">
          {candidate.description}
        </Text>
      )}
      <Text variant="body">
        <span className="text-muted-foreground">공식 사이트 </span>
        <ExternalLink url={candidate.websiteUrl} />
      </Text>
      <div className="flex flex-col gap-2">
        <Text as="h4" variant="caption" tone="muted">
          근거 {candidate.evidence.length}개
        </Text>
        {unverified && (
          <Text variant="caption" tone="destructive">
            근거 구절이 수집기가 받은 페이지와 맞지 않았어요. 근거 주소를 열어
            직접 확인한 뒤 판단해 주세요
          </Text>
        )}
        <ul className="flex flex-col gap-2">
          {candidate.evidence.map((item, index) => (
            <li
              key={`${item.url}-${index}`}
              className="flex flex-col gap-0.5 rounded-md border border-border px-3 py-2"
            >
              <Text variant="body" className="whitespace-pre-wrap break-words">
                “{item.quote}”
              </Text>
              <Text variant="caption" tone="muted">
                <ExternalLink url={item.url} />
                {' · '}
                {item.verified ? '받은 페이지에서 확인됨' : '확인되지 않음'}
              </Text>
            </li>
          ))}
        </ul>
      </div>
      {(candidate.status === 'APPROVED' || candidate.status === 'LINKED') &&
        candidate.programId && (
          <div className="flex flex-wrap items-center gap-3">
            <Text variant="body">
              {candidate.status === 'LINKED'
                ? '이미 있는 시리즈'
                : '만든 시리즈'}
              : {candidate.programName ?? '이름 없음'}
            </Text>
            <Link
              href={`/collection/loop?programId=${candidate.programId}`}
              className="rounded-md text-body underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`${candidate.programName ?? '시리즈'} 수집 화면`}
            >
              수집 화면
            </Link>
            <Link
              href={`/programs/${candidate.programId}`}
              className="rounded-md text-body text-muted-foreground underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`${candidate.programName ?? '시리즈'} 상세`}
            >
              시리즈 상세
            </Link>
          </div>
        )}
      <Text variant="caption" tone="muted" tabular>
        {candidate.seenCount}번 찾았어요 · 처음{' '}
        {formatDateTime(candidate.createdAt)}
        {candidate.decidedAt &&
          ` · ${formatDateTime(candidate.decidedAt)}에 ${
            candidate.status === 'DISMISSED' ? '버렸어요' : '정했어요'
          }`}
      </Text>
      {candidate.status === 'PENDING' && (
        <div className="flex flex-wrap items-center gap-2">
          <ApproveCandidate candidate={candidate} />
          <DismissCandidate candidate={candidate} />
        </div>
      )}
    </article>
  );
}
