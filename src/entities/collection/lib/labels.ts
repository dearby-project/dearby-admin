import { ApiError, errorMessage } from '@/shared/api';
import type {
  CollectedField,
  InstructionSource,
  InstructionStatus,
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
  MANUAL: '지금 수집하기',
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
  ALREADY_COLLECTED_TODAY:
    '오늘 이미 수집했어요. 같은 시리즈는 하루에 한 번만 수집해요(실패한 실행은 세지 않아요)',
  ITEM_NOT_PENDING:
    '확인 대기 중인 결과가 아니에요. 새로 고친 뒤 상태를 확인해 주세요',
  NO_LABELS:
    '정답 라벨이 없어 최적화할 수 없어요. 결과에 정답을 남긴 뒤 다시 시도해 주세요',
  OPTIMIZATION_IN_PROGRESS: '같은 범위의 최적화가 이미 기다리거나 돌고 있어요',
  INSTRUCTION_DISCARDED: '버린 판은 적용할 수 없어요',
  INSTRUCTION_NOT_CANDIDATE: '후보 판만 버릴 수 있어요',
};

export function collectionErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404) return '이미 지웠거나 없는 항목이에요';
  }
  return errorMessage(error, fallback);
}
