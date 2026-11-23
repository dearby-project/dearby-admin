import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  CollectionAccuracy,
  CollectionInstruction,
  CollectionItem,
  CollectionItemPage,
  CollectionLabelInput,
  CollectionOptimization,
  CollectionOverview,
  CollectionRunPage,
  CollectionSettings,
  CollectionSettingsInput,
  CollectorToken,
  InstructionHistory,
  InstructionInput,
  InstructionScope,
  IssuedCollectorToken,
  ItemStatus,
} from '../model/types';

// 서버 자동 수집 API(docs/api/collection.md). 모두 ADMIN이고 배치 쪽(/v1/collector/**)은 부르지 않는다

/** 자동 수집 쿼리 키의 뿌리(쓰기 뒤에 모두 다시 받는다) */
export const COLLECTION_KEY = ['collection'] as const;

/** 서버 size 상한 안에서 쪽마다 보이는 수 */
export const COLLECTION_PAGE_SIZE = 20;

// 설정 · 지금 수집하기

/** 설정이 있는 시리즈들(마지막 실행 · 확인 대기 수 포함) */
export function useCollectionOverview() {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'overview'],
    queryFn: () =>
      authorizedFetch<CollectionOverview[]>('/v1/collection/programs'),
  });
}

/** 시리즈 하나의 설정(행이 없으면 꺼짐 · 7일) */
export function useCollectionSettings(programId: string) {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'settings', programId],
    queryFn: () =>
      authorizedFetch<CollectionSettings>(
        `/v1/programs/${programId}/collection`,
      ),
  });
}

/** 설정 저장(통째로 바꾸기) */
export const saveCollectionSettings = (
  programId: string,
  input: CollectionSettingsInput,
) =>
  authorizedFetch<CollectionSettings>(`/v1/programs/${programId}/collection`, {
    method: 'PUT',
    body: input,
  });

/** 지금 수집하기. 오늘 이미 실패하지 않은 실행이 있으면 409 ALREADY_COLLECTED_TODAY */
export const requestCollection = (programId: string) =>
  authorizedFetch<CollectionSettings>(
    `/v1/programs/${programId}/collection/requests`,
    { method: 'POST' },
  );

// 실행 기록 · 결과

/** 실행 기록 한 쪽(최신순, page는 0부터). programId가 null이면 모든 시리즈 */
export function useCollectionRuns(
  programId: string | null,
  page: number,
  size = COLLECTION_PAGE_SIZE,
  enabled = true,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (programId) params.set('programId', programId);
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'runs', programId, page, size],
    queryFn: () =>
      authorizedFetch<CollectionRunPage>(`/v1/collection/runs?${params}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 수집 결과 한 쪽(최신순). status가 null이면 모든 상태 */
export function useCollectionItems(
  filter: { programId: string | null; status: ItemStatus | null },
  page: number,
  size = COLLECTION_PAGE_SIZE,
  enabled = true,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (filter.programId) params.set('programId', filter.programId);
  if (filter.status) params.set('status', filter.status);
  return useQuery({
    queryKey: [
      ...COLLECTION_KEY,
      'items',
      filter.programId,
      filter.status,
      page,
      size,
    ],
    queryFn: () =>
      authorizedFetch<CollectionItemPage>(`/v1/collection/items?${params}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 수집 결과 하나(라벨 포함) */
export function useCollectionItem(id: string) {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'item', id],
    queryFn: () =>
      authorizedFetch<CollectionItem>(`/v1/collection/items/${id}`),
  });
}

/** 공개하기: 확인 대기만 된다(아니면 409 ITEM_NOT_PENDING) */
export const publishCollectionItem = (id: string) =>
  authorizedFetch<CollectionItem>(`/v1/collection/items/${id}/publish`, {
    method: 'POST',
  });

/** 버리기 */
export const dismissCollectionItem = (id: string) =>
  authorizedFetch<CollectionItem>(`/v1/collection/items/${id}/dismiss`, {
    method: 'POST',
  });

/** 정답 라벨 남기기 · 바꾸기(정답 전체를 통째로 보낸다) */
export const saveCollectionLabel = (id: string, input: CollectionLabelInput) =>
  authorizedFetch<CollectionItem>(`/v1/collection/items/${id}/label`, {
    method: 'PUT',
    body: input,
  });

/** 라벨 지우기(활동에 넣은 값은 그대로) */
export const deleteCollectionLabel = (id: string) =>
  authorizedFetch<void>(`/v1/collection/items/${id}/label`, {
    method: 'DELETE',
  });

// 지침 판 · 최적화

/** 범위의 판과 적용 기록. scope가 PROGRAM이면 programId가 있어야 한다 */
export function useInstructionHistory(
  scope: InstructionScope,
  programId: string | null,
) {
  const params = new URLSearchParams({ scope });
  if (scope === 'PROGRAM' && programId) params.set('programId', programId);
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'instructions', scope, programId],
    queryFn: () =>
      authorizedFetch<InstructionHistory>(
        `/v1/collection/instructions?${params}`,
      ),
    enabled: scope === 'COMMON' || programId !== null,
  });
}

/** 운영자가 쓴 새 판(activate면 바로 적용) */
export const createInstruction = (input: InstructionInput) =>
  authorizedFetch<CollectionInstruction>('/v1/collection/instructions', {
    method: 'POST',
    body: input,
  });

/** 적용. 물러난 판을 다시 적용하면 되돌리기다. 버린 판은 409 INSTRUCTION_DISCARDED */
export const activateInstruction = (id: string) =>
  authorizedFetch<CollectionInstruction>(
    `/v1/collection/instructions/${id}/activate`,
    { method: 'POST' },
  );

/** 후보 버리기(후보가 아니면 409 INSTRUCTION_NOT_CANDIDATE) */
export const discardInstruction = (id: string) =>
  authorizedFetch<CollectionInstruction>(
    `/v1/collection/instructions/${id}/discard`,
    { method: 'POST' },
  );

/** 최적화 목록. programId가 null이면 공통 지침의 것 */
export function useOptimizations(programId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'optimizations', programId],
    queryFn: () =>
      authorizedFetch<CollectionOptimization[]>(
        `/v1/collection/optimizations${programId ? `?programId=${programId}` : ''}`,
      ),
    enabled,
    // 배치가 가져가 도는 동안은 상태가 바뀌므로 기다리거나 도는 것이 있으면 다시 받는다
    refetchInterval: (query) =>
      query.state.data?.some((o) => ['REQUESTED', 'RUNNING'].includes(o.status))
        ? 15_000
        : false,
  });
}

/** 최적화 요청. programId를 빼면 공통 지침을 모든 시리즈의 라벨로 고친다 */
export const requestOptimization = (programId: string | null) =>
  authorizedFetch<CollectionOptimization>('/v1/collection/optimizations', {
    method: 'POST',
    body: programId ? { programId } : {},
  });

/** 일치율 추이(programId가 null이면 공통 지침 최적화만) */
export function useCollectionAccuracy(programId: string | null) {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'accuracy', programId],
    queryFn: () =>
      authorizedFetch<CollectionAccuracy>(
        `/v1/collection/accuracy${programId ? `?programId=${programId}` : ''}`,
      ),
  });
}

// 서비스 토큰

/** 서비스 토큰 목록(token 값은 없다) */
export function useCollectorTokens() {
  return useQuery({
    queryKey: [...COLLECTION_KEY, 'tokens'],
    queryFn: () => authorizedFetch<CollectorToken[]>('/v1/collector-tokens'),
  });
}

/** 발급. 응답의 token은 이때 한 번만 받는다 */
export const issueCollectorToken = (name: string) =>
  authorizedFetch<IssuedCollectorToken>('/v1/collector-tokens', {
    method: 'POST',
    body: { name },
  });

/** 거두기 */
export const revokeCollectorToken = (id: string) =>
  authorizedFetch<void>(`/v1/collector-tokens/${id}`, { method: 'DELETE' });

/** 쓰기 뒤에 자동 수집 쿼리를 모두 다시 받는 함수 */
export function useRefreshCollection() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: COLLECTION_KEY });
}
