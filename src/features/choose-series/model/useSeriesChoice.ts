import { useEffect, useRef, useState } from 'react';
import {
  createOrganization,
  organizationErrorMessage,
  useOrganizationSearch,
  useRefreshOrganizations,
  type OrganizationChoice,
} from '@/entities/organization';
import {
  createProgram,
  KIND_GROUPS,
  programErrorMessage,
  usePrograms,
  useRefreshPrograms,
  type Program,
  type ProgramKind,
} from '@/entities/program';
import { PrepareError } from '@/entities/activity';
import {
  useOrganizationPicker,
  type PickedOrganization,
} from '@/features/edit-program';
import { errorMessage } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';

// 서버 규칙(조직 API · 프로그램 API "항목"): 이름은 앞뒤 공백을 지우고 100자까지
const NAME_MAX = 100;
const length = (text: string) => Array.from(text.trim()).length;

/** 시리즈(프로그램)를 어떻게 정하는지 */
export type SeriesMode = 'existing' | 'new';
/** 새 시리즈를 여는 조직을 어떻게 정하는지 */
export type OrganizationMode = 'existing' | 'new';
/** 새 시리즈의 모드(서버가 종류로 정하는 프로그램 · 이벤트 목록) */
export type SeriesKindMode = 'PROGRAM' | 'EVENT';

/** 이미 만든 것(저장이 중간에 막혀도 다시 만들지 않으려고 id를 기억한다) */
export type Made = {
  organization: { id: string; name: string } | null;
  program: { id: string; name: string } | null;
};

const kindsOf = (mode: SeriesKindMode) =>
  KIND_GROUPS[mode === 'PROGRAM' ? 0 : 1].kinds;

/**
 * 한 화면 활동 추가의 "시리즈 정하기" 상태: 이미 있는 시리즈를 찾아 고르거나, 그 자리에서 새 시리즈를(여는 조직도 고르거나 새로) 정한다.
 * 새 조직 · 새 시리즈는 활동을 저장할 때 resolve()가 순서대로 만든다(조직 → 시리즈). 만든 것의 id는 기억해 두고,
 * 중간에 막혀 다시 저장해도 이미 만든 것은 다시 만들지 않는다
 */
export function useSeriesChoice() {
  const [mode, setMode] = useState<SeriesMode>('existing');
  const [existing, setExisting] = useState<Program | null>(null);
  const [name, setName] = useState('');
  const [kindMode, setKindModeState] = useState<SeriesKindMode>('PROGRAM');
  const [kind, setKind] = useState<ProgramKind | null>(null);
  const [organizationMode, setOrganizationMode] =
    useState<OrganizationMode>('existing');
  const [organization, setOrganization] = useState<PickedOrganization | null>(
    null,
  );
  const [newOrganizationName, setNewOrganizationName] = useState('');
  const [parent, setParent] = useState<OrganizationChoice | null>(null);
  const [parentSearch, setParentSearch] = useState('');
  const [made, setMade] = useState<Made>({ organization: null, program: null });
  // 저장은 비동기라 상태 대신 ref로 이미 만든 것을 바로 읽는다
  const madeRef = useRef<Made>(made);
  const [running, setRunning] = useState(false);

  const organizationPicker = useOrganizationPicker();
  const parentCandidates = useOrganizationSearch(
    useDebouncedValue(parentSearch),
    true,
  );
  const refreshOrganizations = useRefreshOrganizations();
  const refreshPrograms = useRefreshPrograms();

  // 기존 시리즈 찾기: 펼쳤을 때만 받고, 검색어가 비어도 이름 순 앞쪽 20개를 보여 바로 고르게 한다
  const [programOpen, setProgramOpen] = useState(false);
  const [programQuery, setProgramQuery] = useState('');
  const [programDebounced, setProgramDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(
      () => setProgramDebounced(programQuery.trim()),
      250,
    );
    return () => clearTimeout(timer);
  }, [programQuery]);
  const programSearch = usePrograms({
    page: 0,
    size: 20,
    q: programDebounced,
    host: null,
    enabled: programOpen,
  });

  const remember = (next: Made) => {
    madeRef.current = next;
    setMade(next);
  };

  const trimmedName = name.trim();
  const seriesNameProblem =
    length(name) > NAME_MAX ? `${NAME_MAX}자까지 넣을 수 있어요` : null;
  const organizationNameProblem =
    length(newOrganizationName) > NAME_MAX
      ? `${NAME_MAX}자까지 넣을 수 있어요`
      : null;

  /** 새 시리즈에서 아직 정하지 않은 것(이미 만든 것은 정한 것으로 센다) */
  const missing = [
    !made.program && (trimmedName === '' || seriesNameProblem) && '이름',
    !made.program && kind === null && '종류',
    !made.program &&
      (organizationMode === 'existing'
        ? organization === null
        : !made.organization &&
          (newOrganizationName.trim() === '' || organizationNameProblem)) &&
      '조직',
  ].filter(Boolean) as string[];

  const ready = mode === 'existing' ? existing !== null : missing.length === 0;
  const blocker = ready
    ? null
    : mode === 'existing'
      ? '시리즈를 골라 주세요'
      : `새 시리즈의 ${missing.join(' · ')}을 정해 주세요`;

  /** 활동이 들어갈 시리즈의 이름(정했을 때) */
  const target =
    mode === 'existing'
      ? (existing?.name ?? null)
      : (made.program?.name ?? (trimmedName || null));

  const resolve = async (): Promise<string> => {
    if (mode === 'existing') {
      if (!existing) throw new PrepareError('시리즈를 먼저 골라 주세요');
      return existing.id;
    }
    setRunning(true);
    try {
      if (madeRef.current.program) return madeRef.current.program.id;
      let organizationId = organization?.id ?? null;
      if (organizationMode === 'new') {
        if (!madeRef.current.organization) {
          const label = newOrganizationName.trim();
          try {
            const created = await createOrganization({
              name: label,
              parentId: parent?.id ?? null,
              brandColor: null,
              initial: null,
            });
            remember({
              ...madeRef.current,
              organization: { id: created.id, name: created.name },
            });
            void refreshOrganizations();
          } catch (error) {
            throw new PrepareError(
              `새 조직(${label})을 만들지 못했어요. 만든 것은 없어요. ${organizationErrorMessage(error, '다시 시도해 주세요')}`,
            );
          }
        }
        organizationId = madeRef.current.organization?.id ?? null;
      }
      const label = trimmedName;
      try {
        const created = await createProgram({
          organizationId,
          name: label,
          kind: kind as ProgramKind,
          description: null,
          brandColor: null,
          cover: null,
          logo: null,
          websiteUrl: null,
          tagIds: [],
          visibility: 'PUBLIC',
          recommendedFor: [],
          goodToKnow: [],
          takeaways: [],
        });
        remember({
          ...madeRef.current,
          program: { id: created.id, name: created.name },
        });
        void refreshPrograms();
        return created.id;
      } catch (error) {
        const done = madeRef.current.organization
          ? `새 조직(${madeRef.current.organization.name})은 만들었어요. `
          : '';
        throw new PrepareError(
          `${done}새 시리즈(${label})를 만들지 못했어요. ${programErrorMessage(error, '다시 시도해 주세요')} 고친 뒤 다시 저장하면 만든 조직은 그대로 이어서 해요.`,
        );
      }
    } finally {
      setRunning(false);
    }
  };

  return {
    mode,
    setMode,
    ready,
    blocker,
    target,
    /** 저장 중 새 조직 · 새 시리즈를 만드는 동안 칸을 잠근다 */
    running,
    made,
    resolve,
    existing: {
      selected: existing,
      select: setExisting,
      open: programOpen,
      setOpen: (next: boolean) => {
        setProgramOpen(next);
        if (!next) setProgramQuery('');
      },
      query: programQuery,
      setQuery: setProgramQuery,
      items: programSearch.data?.items ?? [],
      pending: programSearch.isFetching,
      error: programSearch.isError
        ? errorMessage(programSearch.error, '시리즈를 찾지 못했어요')
        : null,
      retry: () => void programSearch.refetch(),
    },
    series: {
      name,
      setName,
      nameMax: NAME_MAX,
      nameProblem: seriesNameProblem,
      kindMode,
      setKindMode: (next: SeriesKindMode) => {
        setKindModeState(next);
        // 모드를 바꾸면 그 모드에 없는 종류는 비운다
        setKind((current) =>
          current && kindsOf(next).includes(current) ? current : null,
        );
      },
      kinds: kindsOf(kindMode),
      kind,
      setKind,
    },
    organization: {
      mode: organizationMode,
      setMode: setOrganizationMode,
      picked: organization,
      pick: setOrganization,
      picker: organizationPicker,
      name: newOrganizationName,
      setName: setNewOrganizationName,
      nameMax: NAME_MAX,
      nameProblem: organizationNameProblem,
      parent,
      setParent,
      parentSearch,
      setParentSearch,
      parentCandidates,
    },
  };
}

export type SeriesChoice = ReturnType<typeof useSeriesChoice>;
