// 서버 자동 수집 API(dearby-server docs/api/collection.md)의 응답 모양. 시각은 ISO 글자, id는 UUID 글자다

/** 날짜(yyyy-MM-dd)와 시각(HH:mm, 모르면 null). 서버는 글자 그대로 받아 반영할 때 활동 규칙으로 확인한다 */
export type CollectedMoment = { date: string; time: string | null };
export type CollectedRange = {
  from: CollectedMoment | null;
  to: CollectedMoment | null;
};
export type CollectedPlace = {
  name: string | null;
  address: string | null;
  short: string | null;
};
/** 일정의 묶음: 선발 단계 · 활동 일정 */
export type SchedulePhase = 'SELECTION' | 'ACTIVITY';
export type CollectedSchedule = {
  phase: SchedulePhase;
  title: string;
  from: CollectedMoment | null;
  to: CollectedMoment | null;
  dateLabel: string | null;
  sourceUrl: string | null;
};

/** 수집한 기수 하나의 값(활동 본문 가운데 수집이 채우는 칸) */
export type CollectedActivity = {
  name: string;
  recruitment: CollectedRange;
  period: CollectedRange;
  place: CollectedPlace | null;
  applyUrl: string | null;
  officialUrl: string | null;
  description: string | null;
  descriptionSourceUrl: string | null;
  eligibility: string[];
  preferredEligibility: string[];
  fee: string | null;
  benefits: string[];
  schedules: CollectedSchedule[];
};

/** 라벨 · 일치율 · 반영의 칸 이름(API의 칸 이름) */
export type CollectedField =
  | 'name'
  | 'recruitment'
  | 'period'
  | 'place'
  | 'applyUrl'
  | 'officialUrl'
  | 'description'
  | 'eligibility'
  | 'preferredEligibility'
  | 'fee'
  | 'benefits'
  | 'schedules';

export type CollectionSettings = {
  programId: string;
  enabled: boolean;
  intervalDays: number;
  sourceUrls: string[];
  autoPublish: boolean;
  /** 지금 수집하기를 누른 시각(배치가 가져가면 지워진다) */
  requestedAt: string | null;
  updatedAt: string | null;
};

export type CollectionSettingsInput = {
  enabled: boolean;
  intervalDays: number;
  sourceUrls: string[];
  autoPublish: boolean;
};

export type RunStatus = 'RUNNING' | 'SUCCEEDED' | 'FAILED';
export type RunTrigger = 'SCHEDULE' | 'MANUAL';
export type ItemStatus =
  'PENDING' | 'APPLIED' | 'UNCHANGED' | 'DISMISSED' | 'SUPERSEDED';

export type CollectionRun = {
  id: string;
  programId: string;
  programName: string | null;
  runDate: string;
  trigger: RunTrigger;
  status: RunStatus;
  startedAt: string;
  finishedAt: string | null;
  /** Claude가 제출한 수 */
  foundCount: number;
  /** 서버가 거절한 수 */
  rejectedCount: number;
  /** 서버가 받은 결과 수 */
  uploadedCount: number;
  itemCounts: Partial<Record<ItemStatus, number>>;
  error: string | null;
  model: string | null;
  commonInstructionId: string | null;
  programInstructionId: string | null;
  /** 차례 수 · 비용 · 끝난 까닭 등(배치가 정하는 자유 모양) */
  stats: Record<string, unknown> | null;
};

export type CollectionRunPage = { items: CollectionRun[]; totalCount: number };

/** 설정이 있는 시리즈 한 줄(GET /v1/collection/programs) */
export type CollectionOverview = {
  programId: string;
  programName: string | null;
  settings: CollectionSettings;
  lastRun: CollectionRun | null;
  pendingCount: number;
};

export type LabelVerdict = 'CORRECT' | 'CORRECTED' | 'COMMENT';

export type CollectionLabel = {
  verdict: LabelVerdict;
  correctedFields: CollectedField[];
  correct: CollectedActivity;
  comment: string | null;
  labelledBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CollectionItem = {
  id: string;
  runId: string;
  programId: string;
  programName: string | null;
  activityId: string | null;
  kind: 'NEW' | 'UPDATE';
  status: ItemStatus;
  roundKey: string | null;
  name: string;
  sourceUrl: string;
  evidenceQuote: string | null;
  /** 원본(Claude가 올린 값) */
  collected: CollectedActivity;
  /** 반영할 값(같은 실수 보정 · 정답 라벨이 들어간 값) */
  effective: CollectedActivity;
  autoCorrectedFields: CollectedField[];
  error: string | null;
  collectedAt: string;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  label: CollectionLabel | null;
};

export type CollectionItemPage = {
  items: CollectionItem[];
  totalCount: number;
};

/** 정답 라벨 요청: correct는 정답 전체(없으면 원본 그대로) */
export type CollectionLabelInput = {
  correct: CollectedActivity;
  markedCorrect: boolean;
  comment: string | null;
};

export type InstructionScope = 'COMMON' | 'PROGRAM';
export type InstructionStatus =
  'CANDIDATE' | 'ACTIVE' | 'RETIRED' | 'DISCARDED';
export type InstructionSource = 'SEED' | 'OPERATOR' | 'OPTIMIZER';

export type CollectionInstruction = {
  id: string;
  scope: InstructionScope;
  programId: string | null;
  version: number;
  body: string;
  status: InstructionStatus;
  source: InstructionSource;
  baseId: string | null;
  optimizationId: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  activatedAt: string | null;
};

export type InstructionActivation = {
  id: string;
  instructionId: string;
  previousId: string | null;
  activatedBy: string | null;
  activatedAt: string;
};

export type InstructionHistory = {
  /** 새 판 먼저 */
  versions: CollectionInstruction[];
  activations: InstructionActivation[];
};

export type InstructionInput = {
  scope: InstructionScope;
  programId: string | null;
  body: string;
  note: string | null;
  activate: boolean;
};

export type OptimizationStatus =
  'REQUESTED' | 'RUNNING' | 'CANDIDATE' | 'NO_IMPROVEMENT' | 'FAILED';

/** 일치율: 전체와 칸별(0~1), 잰 라벨 수 */
export type FieldAccuracy = {
  overall: number;
  fields: Record<string, number>;
  count: number;
};

/** 학습용(train) · 확인용(holdout). 확인용은 라벨이 적으면 null */
export type AccuracySplit = {
  train: FieldAccuracy;
  holdout: FieldAccuracy | null;
};

export type CollectionOptimization = {
  id: string;
  programId: string | null;
  status: OptimizationStatus;
  baseInstructionId: string | null;
  candidateInstructionId: string | null;
  labelCount: number;
  trainCount: number;
  holdoutCount: number;
  fewLabels: boolean;
  baseline: AccuracySplit | null;
  candidate: AccuracySplit | null;
  note: string | null;
  error: string | null;
  requestedBy: string | null;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type RunAccuracy = {
  runId: string;
  runDate: string;
  labelled: number;
  compared: number;
  correct: number;
  /** 견준 칸이 없으면 null */
  accuracy: number | null;
  commonVersion: number | null;
  programVersion: number | null;
};

export type CollectionAccuracy = {
  /** 오래된 것부터 */
  runs: RunAccuracy[];
  optimizations: CollectionOptimization[];
};

export type CollectorToken = {
  id: string;
  name: string;
  /** 토큰 앞 8자 */
  hint: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

/** 발급 응답: token은 이때 한 번만 있다 */
export type IssuedCollectorToken = CollectorToken & { token: string };
