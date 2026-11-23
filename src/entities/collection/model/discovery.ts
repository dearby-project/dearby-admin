import type { RunStats, RunStatus, CollectionPerson } from './types';

// 서버 수집 대상 찾기 API(dearby-server docs/api/collection.md "수집 대상 찾기")의 응답 모양

/** 조직의 찾기 상태. NOT_SEARCHED는 상태 행이 아직 없는 조직이다 */
export type DiscoveryStatus =
  'NOT_SEARCHED' | 'QUEUED' | 'RUNNING' | 'FOUND' | 'NONE' | 'FAILED';

/** 후보 상태: 확인 대기 · 시리즈로 만듦 · 버림 · 이미 있는 시리즈에 이음 */
export type CandidateStatus = 'PENDING' | 'APPROVED' | 'DISMISSED' | 'LINKED';

export type DiscoveryOverview = {
  targetCount: number;
  searchedCount: number;
  excludedCount: number;
  statusCounts: Partial<Record<DiscoveryStatus, number>>;
  candidateCounts: Partial<Record<CandidateStatus, number>>;
  keywords: string[];
};

export type DiscoveryKeywords = {
  keywords: string[];
  updatedAt: string | null;
  updatedBy: string | null;
  updatedByUser: CollectionPerson | null;
};

/** 찾기 실행 stats: 수집 실행 stats에 제출 수와 서버 판정별 수가 더해진다 */
export type DiscoveryStats = RunStats & {
  submitted?: number;
  outcomes?: Record<string, number>;
};

export type DiscoveryRun = {
  id: string;
  organizationId: string;
  organizationName: string | null;
  trigger: 'AUTO' | 'MANUAL';
  status: RunStatus;
  keywords: string[];
  foundCount: number;
  candidateCount: number;
  linkedCount: number;
  knownCount: number;
  rejectedCount: number;
  model: string | null;
  stats: DiscoveryStats | null;
  error: string | null;
  requestedBy: string | null;
  requestedByUser: CollectionPerson | null;
  startedAt: string;
  finishedAt: string | null;
};

export type DiscoveryTarget = {
  organizationId: string;
  organizationName: string;
  organizationKind: string | null;
  parentName: string | null;
  programCount: number;
  status: DiscoveryStatus;
  statusLabel: string;
  excluded: boolean;
  requestedAt: string | null;
  requestedBy: string | null;
  requestedByUser: CollectionPerson | null;
  failureCount: number;
  searchedAt: string | null;
  updatedAt: string | null;
  lastRun: DiscoveryRun | null;
  candidateCounts: Partial<Record<CandidateStatus, number>>;
};

export type DiscoveryTargetPage = {
  items: DiscoveryTarget[];
  totalCount: number;
};

export type DiscoveryOrganization = {
  target: DiscoveryTarget;
  runs: DiscoveryRun[];
  candidates: CollectionCandidate[];
};

export type CandidateEvidence = {
  url: string;
  quote: string;
  verified: boolean;
};

export type CollectionCandidate = {
  id: string;
  organizationId: string;
  organizationName: string | null;
  status: CandidateStatus;
  name: string;
  kind: string;
  websiteUrl: string;
  description: string | null;
  recurring: boolean;
  evidence: CandidateEvidence[];
  evidenceVerified: boolean;
  programId: string | null;
  programName: string | null;
  runId: string | null;
  lastRunId: string | null;
  seenCount: number;
  createdAt: string;
  lastSeenAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  decidedByUser: CollectionPerson | null;
};

export type CandidatePage = {
  items: CollectionCandidate[];
  totalCount: number;
};

/** 시리즈로 만들기 본문. 모두 선택이고 빼면 후보 값 · 기본값이다 */
export type CandidateApproveInput = {
  name?: string;
  kind?: string;
  websiteUrl?: string;
  description?: string;
  enabled?: boolean;
  intervalDays?: number;
  sourceUrls?: string[];
  autoPublish?: boolean;
  collectNow?: boolean;
};
