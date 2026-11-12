import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  createOrganization,
  LOGO_MAX_BYTES,
  LOGO_TYPES,
  updateOrganization,
  uploadOrganizationLogo,
  useOrganizationSearch,
  useRefreshOrganizations,
  type Organization,
  type OrganizationInput,
  type OrganizationSummary,
} from '@/entities/organization';
import { ApiError, isStaleError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';
import {
  detailChanges,
  detailProblem,
  draftOf,
  normalizeDomain,
  type DetailDraft,
} from './detail';

const NAME_MAX = 100;
const HEX = /^#[0-9a-f]{6}$/i;

/** 로고 칸의 선택: 지금 로고 그대로 · 지우기 · 새 파일 */
export type LogoChoice =
  | { kind: 'keep' }
  | { kind: 'clear' }
  | { kind: 'file'; file: File; preview: string };

/**
 * 조직 만들기 · 고치기 폼의 상태와 저장. editing을 주면 고치기(전체 바꾸기), 아니면 만들기(parent는 처음 고른 상위 조직).
 * 저장 본문 규칙(서버 조직 API): 로고를 새로 올릴 때는 logoUrl 없이 logoUploadId만, 그대로 둘 때는 저장된 logoUrl을 다시 보내고
 * 상위 조직의 로고를 이어 쓰던 조직(logoInherited)은 null을 보내 계속 이어 쓰게 한다
 */
export function useOrganizationForm({
  editing,
  parent: initialParent,
  onDone,
}: {
  editing?: Organization;
  parent?: OrganizationSummary | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [initial, setInitial] = useState(
    // 첫 글자는 서버가 이름에서 채운 값이 올 수 있어, 이름의 첫 글자와 같으면 비워 둔다(비우면 서버가 다시 채운다)
    editing && editing.initial !== Array.from(editing.name)[0]
      ? editing.initial
      : '',
  );
  const [brandColor, setBrandColor] = useState(editing?.brandColor ?? '');
  const [parent, setParent] = useState<OrganizationSummary | null>(() => {
    if (!editing) return initialParent ?? null;
    const direct = editing.ancestors.at(-1);
    // 상세의 상위 조직 요약에는 사슬이 비어 올 수 있어, 그 위 상위 조직 이름으로 채운다
    return direct
      ? {
          ...direct,
          ancestorNames: editing.ancestors.slice(0, -1).map((a) => a.name),
        }
      : null;
  });
  // 처음 값은 한 번만 잡는다: 저장한 뒤 상세가 다시 와도 이 시트가 열린 동안의 기준은 그대로다
  const [initialDetail] = useState(() => draftOf(editing));
  const [detail, setDetail] = useState<DetailDraft>(initialDetail);
  const [search, setSearch] = useState('');
  // 입력 중인 도메인은 잠깐 멈춘 뒤에만 썸네일에 반영한다(한 글자마다 Brandfetch를 부르지 않는다)
  const thumbnailDomain = normalizeDomain(
    useDebouncedValue(detail.homepageDomain),
  );
  const [logo, setLogo] = useState<LogoChoice>({ kind: 'keep' });
  const [fileError, setFileError] = useState<string | null>(null);
  // 올린 로고의 업로드 id: 저장이 다른 칸 오류로 실패해도 같은 파일이면 다시 올리지 않는다
  const uploaded = useRef<{ file: File; id: string } | null>(null);

  // 미리 보기 주소는 바꾸거나 닫을 때 반드시 풀어 준다
  const previewRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );
  const choose = (next: LogoChoice) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next.kind === 'file' ? next.preview : null;
    setLogo(next);
  };

  const candidates = useOrganizationSearch(useDebouncedValue(search), true);
  // 고치다 404면 그 조직은 이미 없다: 뒤의 상세가 오류 화면으로 바뀌지 않게 상세를 다시 받지 않는다
  const refresh = useRefreshOrganizations();
  const refreshExceptSelf = useRefreshOrganizations(editing?.id);

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type))
      return setFileError('PNG, JPEG, WebP 파일만 올릴 수 있어요');
    if (file.size > LOGO_MAX_BYTES)
      return setFileError('2MB 이하의 파일만 올릴 수 있어요');
    setFileError(null);
    choose({ kind: 'file', file, preview: URL.createObjectURL(file) });
  };
  const keepLogo = () => {
    setFileError(null);
    choose({ kind: 'keep' });
  };
  const clearLogo = () => {
    setFileError(null);
    choose({ kind: 'clear' });
  };

  const shownLogoUrl =
    logo.kind === 'file'
      ? logo.preview
      : logo.kind === 'clear'
        ? null
        : (editing?.logoUrl ?? null);
  /** 지금 보이는 로고가 상위 조직의 것인지(저장한 로고가 아니다) */
  const inheriting = logo.kind === 'keep' && (editing?.logoInherited ?? false);

  const valid =
    name.trim() !== '' &&
    name.trim().length <= NAME_MAX &&
    (brandColor === '' || HEX.test(brandColor)) &&
    detailProblem(detail) === null;

  const save = useMutation({
    mutationFn: async () => {
      let logoFields: Pick<OrganizationInput, 'logoUrl' | 'logoUploadId'>;
      if (logo.kind === 'file') {
        if (uploaded.current?.file !== logo.file)
          uploaded.current = {
            file: logo.file,
            id: await uploadOrganizationLogo(logo.file),
          };
        // 업로드 id와 logoUrl은 함께 보내지 않는다
        logoFields = { logoUploadId: uploaded.current.id };
      } else if (logo.kind === 'clear' || editing?.logoInherited) {
        logoFields = { logoUrl: null };
      } else {
        logoFields = { logoUrl: editing?.logoUrl ?? null };
      }
      const input = {
        name: name.trim(),
        parentId: parent?.id ?? null,
        brandColor: brandColor === '' ? null : brandColor,
        initial: initial.trim() === '' ? null : initial.trim(),
        ...logoFields,
        // 처음 값과 달라진 새 칸만 보낸다(빠진 칸은 서버가 그대로 둔다)
        ...detailChanges(detail, initialDetail),
      } satisfies OrganizationInput;
      return editing
        ? updateOrganization(editing.id, input)
        : createOrganization(input);
    },
    onSuccess: async () => {
      await refresh();
      toast(editing ? '조직을 고쳤어요' : '조직을 만들었어요');
      onDone();
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.code === 'UPLOAD_NOT_FOUND' || error.code === 'UPLOAD_MISMATCH')
      )
        uploaded.current = null;
      if (isStaleError(error)) void refreshExceptSelf();
    },
  });

  return {
    editing: Boolean(editing),
    name,
    setName,
    nameMax: NAME_MAX,
    initial,
    setInitial,
    brandColor,
    setBrandColor,
    parent,
    setParent,
    candidates,
    search,
    setSearch,
    detail,
    setDetail,
    detailProblem: detailProblem(detail),
    logo: {
      url: shownLogoUrl,
      inheriting,
      hasFile: logo.kind === 'file',
      clearable: shownLogoUrl !== null,
      error: fileError,
      pick: pickFile,
      keep: keepLogo,
      clear: clearLogo,
    },
    /** 로고가 없을 때 썸네일에 쓰는 칸: 입력 중인 종류 · 도메인 · 첫 글자 · 색을 바로 보인다(자동 아이콘은 서버가 저장해 둔 것) */
    thumbnail: {
      autoIconUrl: editing?.autoIconUrl ?? null,
      homepageDomain: thumbnailDomain,
      kind: detail.kind || null,
      initial: initial.trim() || Array.from(name.trim())[0] || '',
      brandColor: HEX.test(brandColor) ? brandColor : null,
    },
    valid,
    save,
    submit: () => {
      if (valid && !save.isPending) save.mutate();
    },
  };
}

export type OrganizationForm = ReturnType<typeof useOrganizationForm>;
