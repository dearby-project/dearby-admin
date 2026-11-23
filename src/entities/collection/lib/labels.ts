import { ApiError, errorMessage } from '@/shared/api';
import type {
  CollectedField,
  InstructionSource,
  InstructionStatus,
  LearningStatus,
  LoopState,
  ItemStatus,
  LabelVerdict,
  OptimizationStatus,
  RunStatus,
  RunTrigger,
} from '../model/types';

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  PENDING: '확인 대기',
  APPLIED: '반영함',
  UNCHANGED: '변화 없음',
  DISMISSED: '버림',
  SUPERSEDED: '물러남',
};

/** 결과 목록 거르기 순서 */
export const ITEM_STATUSES: readonly ItemStatus[] = [
  'PENDING',
  'APPLIED',
  'UNCHANGED',
  'DISMISSED',
  'SUPERSEDED',
];

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  RUNNING: '도는 중',
  SUCCEEDED: '성공',
  FAILED: '실패',
};

export const RUN_TRIGGER_LABELS: Record<RunTrigger, string> = {
  SCHEDULE: '정기',
  MANUAL: '다시 수집',
};

export const VERDICT_LABELS: Record<LabelVerdict, string> = {
  CORRECT: '맞음',
  CORRECTED: '고침',
  COMMENT: '글 피드백',
};

export const INSTRUCTION_STATUS_LABELS: Record<InstructionStatus, string> = {
  CANDIDATE: '후보',
  ACTIVE: '적용 중',
  RETIRED: '물러남',
  DISCARDED: '버림',
};

export const INSTRUCTION_SOURCE_LABELS: Record<InstructionSource, string> = {
  SEED: '처음 판',
  OPERATOR: '운영자',
  OPTIMIZER: '최적화',
  LEARNED: '방법 알아내기',
};

export const OPTIMIZATION_STATUS_LABELS: Record<OptimizationStatus, string> = {
  REQUESTED: '기다리는 중',
  RUNNING: '도는 중',
  CANDIDATE: '후보 있음',
  NO_IMPROVEMENT: '나아지지 않음',
  FAILED: '실패',
};

/** 칸 이름(라벨 · 일치율 · 반영의 단위) */
export const FIELD_LABELS: Record<CollectedField, string> = {
  name: '이름',
  recruitment: '모집 기간',
  period: '진행 기간',
  place: '장소',
  applyUrl: '신청 링크',
  officialUrl: '공식 안내 링크',
  description: '소개',
  eligibility: '참여 조건',
  preferredEligibility: '우대 조건',
  fee: '참가비',
  benefits: '혜택',
  schedules: '일정',
};

/** 칸 이름 순서 */
export const FIELDS = Object.keys(FIELD_LABELS) as CollectedField[];

export const fieldLabel = (field: string) =>
  FIELD_LABELS[field as CollectedField] ?? field;

// 서버가 정한 409 code를 화면 문장으로 푼다. 그 밖(400의 칸 이름 안내 등)은 서버 detail을 그대로 보인다
const MESSAGES: Record<string, string> = {
  MANUAL_LIMIT_REACHED:
    '오늘 이 시리즈를 다시 수집할 수 있는 횟수를 다 썼어요. 내일 다시 눌러 주세요',
  COLLECTION_IN_PROGRESS: '지금 수집이 돌고 있어요. 끝난 뒤에 다시 눌러 주세요',
  HINT_NOT_FOUND: '지울 힌트가 없어요. 새로 고친 뒤 다시 확인해 주세요',
  ITEM_NOT_PENDING:
    '확인 대기 중인 결과가 아니에요. 새로 고친 뒤 상태를 확인해 주세요',
  NO_LABELS:
    '정답 라벨이 없어 최적화할 수 없어요. 결과에 정답을 남긴 뒤 다시 시도해 주세요',
  OPTIMIZATION_IN_PROGRESS: '같은 범위의 최적화가 이미 기다리거나 돌고 있어요',
  INSTRUCTION_DISCARDED: '버린 판은 적용할 수 없어요',
  INSTRUCTION_NOT_CANDIDATE: '후보 판만 버릴 수 있어요',
  DISCOVERY_IN_PROGRESS: '지금 찾는 중이에요. 끝난 뒤에 다시 눌러 주세요',
  ORGANIZATION_UNVERIFIED:
    '확인되지 않은 조직은 찾을 수 없어요. 조직을 먼저 확인해 주세요',
  NOT_EXCLUDED: '이미 제외가 아니에요. 새로 고친 뒤 상태를 확인해 주세요',
  CANDIDATE_NOT_PENDING:
    '확인 대기 중인 후보가 아니에요. 새로 고친 뒤 상태를 확인해 주세요',
  PROGRAM_NAME_TAKEN:
    '같은 이름의 시리즈가 이미 있어요. 이름을 바꾼 뒤 다시 눌러 주세요',
};

export function collectionErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404) return '이미 지웠거나 없는 항목이에요';
  }
  return errorMessage(error, fallback);
}

export const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  REQUESTED: '기다리는 중',
  RUNNING: '알아내는 중',
  APPLIED: '새 판 적용함',
  NOT_FOUND: '찾지 못함',
  FAILED: '실패',
};

/** 되풀이 흐름의 단계 한 줄(서버 문서의 state별 화면 문구) */
export const LOOP_STATE_LABELS: Record<LoopState, string> = {
  COLLECTING: '수집 중',
  LEARNING: '방법 알아내는 중',
  QUEUED: '다시 수집 대기',
  SKILL_APPLIED: '스킬 새 판 적용됨',
  NOT_FOUND: '정답을 원문에서 찾지 못함',
  LEARNING_FAILED: '방법 알아내기 실패',
  IDLE: '아직 수집하지 않음',
  RUN_FAILED: '수집 실패',
  AWAITING_REVIEW: '확인 대기',
  REVIEWED: '모두 확인함',
};

/** 단계 한 줄 아래에 붙는 다음 할 일 */
export const LOOP_STATE_HINTS: Record<LoopState, string> = {
  COLLECTING: '시리즈의 출처를 읽고 있어요. 끝나면 결과를 확인해 주세요',
  LEARNING:
    '남겨 주신 정답을 어디서 어떻게 찾는지 알아내고 있어요. 끝나면 자동으로 다시 수집해요',
  QUEUED: '곧 수집을 시작해요. 배치가 15초마다 확인해요',
  SKILL_APPLIED: '알아낸 방법을 지침에 적용했어요. 다시 수집해서 맞는지 봐요',
  NOT_FOUND:
    '가져온 페이지에서 정답이 적힌 곳을 찾지 못했어요. 아래 까닭을 보고 힌트를 적어 주세요',
  LEARNING_FAILED: '방법을 알아내지 못했어요. 까닭을 보고 다시 시도해 주세요',
  IDLE: '아직 수집한 적이 없어요. 다시 수집을 눌러 시작해 주세요',
  RUN_FAILED: '마지막 수집이 실패했어요. 까닭을 보고 다시 수집해 주세요',
  AWAITING_REVIEW: '결과를 보고 맞으면 "맞음", 틀린 칸은 정답을 적어 주세요',
  REVIEWED:
    '확인한 결과예요. 틀린 칸이 남았다면 정답을 고치고 다시 수집해 주세요',
};

/** 힌트 안내 문구(힌트가 필요한 까닭별) */
export const HINT_REASON_MESSAGES = {
  NO_HINT:
    '이 칸이 두 번 이상 틀렸어요. 어디서 어떻게 찾는지 힌트를 적어 주세요',
  HINT_NOT_WORKING:
    '힌트를 준 뒤에도 이 칸이 두 번 이상 틀렸어요. 힌트를 고쳐 주세요',
} as const;
