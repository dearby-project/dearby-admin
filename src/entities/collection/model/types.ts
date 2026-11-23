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

/** 기록에 남은 운영자(서버 응답의 `…User` 칸). 프로필이 없거나 탈퇴했으면 handle · name이 null이다 */
export type CollectionPerson = {
  id: string;
  handle: string | null;
  name: string | null;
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
  /** 실행 한 번의 측정(서버 docs/api/collection.md "실행 stats"). 열려 있는 동안 · 옛 실행은 null */
  stats: RunStats | null;
};

/** 근거 구절 대조 수: 맞아서 올림 · 근거 미확인으로 올림 · 맞지 않아 다시 내게 함 */
export type RunEvidence = {
  verified?: number;
  unverified?: number;
  retried?: number;
};

/** 도구 호출 하나(80개까지). WebSearch는 기록되지 않는다 */
export type RunCall = {
  name: 'fetch_page' | 'submit_activity' | 'finish' | (string & {});
  url: string | null;
  /** 도구 결과 글(300자까지) */
  result: string;
};

/** 토큰 수와 검색 수 */
export type RunUsage = {
  inputTokens?: number;
  outputTokens?: number;
  cacheCreationInputTokens?: number;
  cacheReadInputTokens?: number;
  webSearchRequests?: number;
};

/**
 * 배치가 실행을 닫을 때 올리는 값. 항상 있는 키: durationMs · pages · stopReason · calls.
 * Claude 실행이 실패하면 turns · costUsd · maxTurnsHit · usage는 없다. 모르는 키는 그대로 둔다
 */
export type RunStats = {
  /** 걸린 시간(밀리초) */
  durationMs?: number;
  /** 받은 페이지 수 */
  pages?: number;
  /** `finish: <이유>` · `finish 없이 끝남` · `차례 한도(N)` */
  stopReason?: string;
  calls?: RunCall[];
  /** Claude의 차례 수 */
  turns?: number;
  /** 비용 환산(달러). CLI가 주지 않으면 null */
  costUsd?: number | null;
  maxTurnsHit?: boolean;
  usage?: RunUsage;
  /** 브라우저로 그린 페이지 수(2026-11-24 전 실행에는 없다) */
  renderedPages?: number;
  /** 근거 구절 대조 수(2026-11-24 전 실행에는 없다) */
  evidence?: RunEvidence;
  [key: string]: unknown;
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
  labelledByUser: CollectionPerson | null;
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
  decidedByUser: CollectionPerson | null;
  label: CollectionLabel | null;
  /** 근거 구절 대조: true 확인함 · false 근거 미확인 · null 대조하지 않음(옛 결과) */
  evidenceVerified: boolean | null;
  /** 같은 기수의 앞 결과 · 앞선 정답과 견준 것. 없으면 null */
  comparison: ItemComparison | null;
};

/** 앞서 정답을 남긴 칸이 이번에 어떻게 나왔는지 */
export type CorrectionOutcome = {
  field: CollectedField;
  /** 이번 원본 수집값이 정답과 같음(스킬로 맞힘) */
  fixed: boolean;
  /** 원본은 틀렸지만 같은 실수 보정이 정답으로 바꿔 둠 */
  autoCorrected: boolean;
  collected: unknown;
  correct: unknown;
};

export type ItemComparison = {
  previousItemId: string | null;
  previousRunId: string | null;
  /** 앞 결과와 원본 수집값이 다른 칸 */
  changedFields: CollectedField[];
  correctionLabelItemId: string | null;
  corrections: CorrectionOutcome[];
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
export type InstructionSource = 'SEED' | 'OPERATOR' | 'OPTIMIZER' | 'LEARNED';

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
  createdByUser: CollectionPerson | null;
  createdAt: string;
  activatedAt: string | null;
};

export type InstructionActivation = {
  id: string;
  instructionId: string;
  previousId: string | null;
  activatedBy: string | null;
  activatedByUser: CollectionPerson | null;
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
  requestedByUser: CollectionPerson | null;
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

// 확인하며 되풀이하기(서버 docs/api/collection.md "확인하며 되풀이하기" · "힌트")

export type LoopState =
  | 'COLLECTING'
  | 'LEARNING'
  | 'QUEUED'
  | 'SKILL_APPLIED'
  | 'NOT_FOUND'
  | 'LEARNING_FAILED'
  | 'IDLE'
  | 'RUN_FAILED'
  | 'AWAITING_REVIEW'
  | 'REVIEWED';

export type LearningStatus =
  'REQUESTED' | 'RUNNING' | 'APPLIED' | 'NOT_FOUND' | 'FAILED';

/** 칸 하나의 방법 알아내기 결과. found면 method · quote · pageUrl · whyWrong, 아니면 reason */
export type LearningFieldResult = {
  field: CollectedField;
  found: boolean;
  pageUrl: string | null;
  quote: string | null;
  whyWrong: string | null;
  method: string | null;
  reason: string | null;
};

export type CollectionLearning = {
  id: string;
  programId: string;
  itemId: string;
  runId: string;
  trigger: 'LABEL' | 'HINT';
  status: LearningStatus;
  fields: CollectedField[];
  /** 끝나기 전에는 null */
  results: LearningFieldResult[] | null;
  baseInstructionId: string | null;
  instructionId: string | null;
  model: string | null;
  stats: Record<string, unknown> | null;
  error: string | null;
  requestedBy: string | null;
  requestedByUser: CollectionPerson | null;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type HintReason = 'NO_HINT' | 'HINT_NOT_WORKING';

export type FieldHint = {
  field: CollectedField;
  fieldLabel: string;
  hint: {
    body: string;
    updatedAt: string;
    updatedBy: string | null;
    updatedByUser: CollectionPerson | null;
  } | null;
  countedFrom: string | null;
  dismissedAt: string | null;
  wrongCount: number;
  lastWrongAt: string | null;
  needsHint: boolean;
  reason: HintReason | null;
};

export type CollectionLoop = {
  programId: string;
  programName: string | null;
  state: LoopState;
  /** 다시 수집을 요청해 둔 시각(배치가 가져가면 null) */
  requestedAt: string | null;
  manualRunsToday: number;
  manualRunsLimit: number;
  latestRun: CollectionRun | null;
  items: CollectionItem[];
  unreviewedCount: number;
  latestLearning: CollectionLearning | null;
  programInstruction: CollectionInstruction | null;
  hintsNeeded: FieldHint[];
};
