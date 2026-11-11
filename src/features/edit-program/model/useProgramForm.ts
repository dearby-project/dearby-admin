import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  createProgram,
  IMAGE_MAX_BYTES,
  IMAGE_TYPES,
  measureImage,
  updateProgram,
  uploadProgramImage,
  useRefreshPrograms,
  useTags,
  type ImagePurpose,
  type Program,
  type ProgramImageInput,
  type ProgramInput,
  type ProgramKind,
  type ProgramVisibility,
  type Tag,
} from '@/entities/program';
import { ApiError, isStaleError } from '@/shared/api';

// 서버 규칙(프로그램 API "항목" · "사용자가 여는 프로그램")
const NAME_MAX = 100;
const DESCRIPTION_MAX = 200;
const URL_MAX = 500;
const TAG_MAX = 10;
const LINE_COUNT_MAX = 10;
const LINE_MAX = 100;
const HEX = /^#[0-9a-f]{6}$/i;
const HTTPS = /^https:\/\/[^\s\p{Cc}]+$/u;

/** 고른 여는 조직(폼에 보일 이름까지) */
export type PickedOrganization = { id: string; name: string };

/** 커버 · 로고 칸의 선택: 지금 그림 그대로 · 지우기 · 새 파일(잰 크기와 함께) */
export type ImageChoice =
  | { kind: 'keep' }
  | { kind: 'clear' }
  | {
      kind: 'file';
      file: File;
      preview: string;
      width: number;
      height: number;
    };

/** 소개 세 칸의 키(서버 칸 이름) */
export type IntroKey = 'recommendedFor' | 'goodToKnow' | 'takeaways';
const INTRO_KEYS: IntroKey[] = ['recommendedFor', 'goodToKnow', 'takeaways'];

/** 한 줄에 하나인 입력을 목록으로: 앞뒤 공백을 지우고 빈 줄은 버린다(서버는 빈 줄이 400) */
const parseLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

const length = (text: string) => Array.from(text).length;

function linesProblem(lines: string[]) {
  if (lines.length > LINE_COUNT_MAX)
    return `${LINE_COUNT_MAX}줄까지 넣을 수 있어요`;
  if (lines.some((line) => length(line) > LINE_MAX))
    return `한 줄에 ${LINE_MAX}자까지 넣을 수 있어요`;
  return null;
}

/** 커버 · 로고 칸 하나의 상태: 파일 고르기(형식 · 크기 확인, 픽셀 크기 재기)와 미리 보기 주소 정리 */
function useImageChoice(purpose: ImagePurpose) {
  const [choice, setChoice] = useState<ImageChoice>({ kind: 'keep' });
  const [error, setError] = useState<string | null>(null);
  // 미리 보기 주소는 바꾸거나 닫을 때 반드시 풀어 준다
  const previewRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );
  const choose = (next: ImageChoice) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next.kind === 'file' ? next.preview : null;
    setChoice(next);
  };
  const max = IMAGE_MAX_BYTES[purpose];
  return {
    choice,
    error,
    pick: async (file: File | undefined) => {
      if (!file) return;
      if (!IMAGE_TYPES.includes(file.type))
        return setError('PNG, JPEG, WebP 파일만 올릴 수 있어요');
      if (file.size > max)
        return setError(`${max / 1024 / 1024}MB 이하의 파일만 올릴 수 있어요`);
      const size = await measureImage(file);
      if (!size)
        return setError('이미지를 열지 못했어요. 다른 파일로 골라 주세요');
      setError(null);
      choose({
        kind: 'file',
        file,
        preview: URL.createObjectURL(file),
        ...size,
      });
    },
    keep: () => {
      setError(null);
      choose({ kind: 'keep' });
    },
    clear: () => {
      setError(null);
      choose({ kind: 'clear' });
    },
  };
}

/**
 * 프로그램 만들기 · 고치기 폼의 상태와 저장. editing을 주면 고치기(전체 바꾸기), 아니면 만들기(조직 프로그램).
 * 저장 본문 규칙(서버 프로그램 API): 고치기에서 빼면 비워지는 칸(태그 · 사이트 · 이미지 · 소개 세 칸)도 늘 보낸다.
 * 이미지는 그대로면 받은 {url, width, height}, 새 파일이면 {uploadId, width, height}다.
 * 사용자가 연 프로그램(organization null)은 조직을 바꿀 수 없어 organizationId null 그대로 보낸다
 */
export function useProgramForm({
  editing,
  onDone,
}: {
  editing?: Program;
  onDone: (program: Program) => void;
}) {
  const userProgram = editing !== undefined && editing.organization === null;
  const [organization, setOrganization] = useState<PickedOrganization | null>(
    editing?.organization
      ? { id: editing.organization.id, name: editing.organization.name }
      : null,
  );
  const [name, setName] = useState(editing?.name ?? '');
  const [kind, setKind] = useState<ProgramKind | null>(editing?.kind ?? null);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [brandColor, setBrandColor] = useState(editing?.brandColor ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(editing?.websiteUrl ?? '');
  const [visibility, setVisibility] = useState<ProgramVisibility>(
    editing?.visibility ?? 'PUBLIC',
  );
  const [tags, setTags] = useState<Tag[]>(editing?.tags ?? []);
  const [intro, setIntro] = useState<Record<IntroKey, string>>({
    recommendedFor: (editing?.recommendedFor ?? []).join('\n'),
    goodToKnow: (editing?.goodToKnow ?? []).join('\n'),
    takeaways: (editing?.takeaways ?? []).join('\n'),
  });
  const cover = useImageChoice('PROGRAM_COVER');
  const logo = useImageChoice('PROGRAM_LOGO');
  // 올린 이미지의 업로드 id: 저장이 다른 칸 오류로 실패해도 같은 파일이면 다시 올리지 않는다
  const uploaded = useRef<
    Partial<Record<ImagePurpose, { file: File; id: string }>>
  >({});

  const tagOptions = useTags();
  const refresh = useRefreshPrograms();
  // 고치다 404면 그 프로그램은 이미 없다: 뒤의 상세가 오류 화면으로 바뀌지 않게 상세를 다시 받지 않는다
  const refreshExceptSelf = useRefreshPrograms(editing?.id);

  const introProblems = Object.fromEntries(
    INTRO_KEYS.map((key) => [key, linesProblem(parseLines(intro[key]))]),
  ) as Record<IntroKey, string | null>;
  const problems = {
    name:
      length(name.trim()) > NAME_MAX
        ? `${NAME_MAX}자까지 넣을 수 있어요`
        : null,
    description:
      length(description) > DESCRIPTION_MAX
        ? `${DESCRIPTION_MAX}자까지 넣을 수 있어요`
        : null,
    brandColor:
      brandColor !== '' && !HEX.test(brandColor)
        ? '#RRGGBB 꼴로 넣어 주세요'
        : null,
    websiteUrl:
      websiteUrl.trim() !== '' &&
      (!HTTPS.test(websiteUrl.trim()) || length(websiteUrl.trim()) > URL_MAX)
        ? `https://로 시작하는 ${URL_MAX}자까지의 주소를 넣어 주세요`
        : null,
    tags: tags.length > TAG_MAX ? `태그는 ${TAG_MAX}개까지예요` : null,
    ...introProblems,
  };
  const valid =
    name.trim() !== '' &&
    kind !== null &&
    (userProgram || organization !== null) &&
    Object.values(problems).every((problem) => problem === null);

  const imageInput = async (
    purpose: ImagePurpose,
    choice: ImageChoice,
    saved: Program['cover'],
  ): Promise<ProgramImageInput | null> => {
    if (choice.kind === 'clear') return null;
    if (choice.kind === 'keep') return saved;
    if (uploaded.current[purpose]?.file !== choice.file)
      uploaded.current[purpose] = {
        file: choice.file,
        id: await uploadProgramImage(choice.file, purpose),
      };
    return {
      uploadId: uploaded.current[purpose].id,
      width: choice.width,
      height: choice.height,
    };
  };

  const save = useMutation({
    mutationFn: async () => {
      const input = {
        organizationId: userProgram ? null : (organization?.id ?? null),
        name: name.trim(),
        kind: kind as ProgramKind,
        description: description.trim() === '' ? null : description.trim(),
        brandColor: brandColor === '' ? null : brandColor,
        cover: await imageInput(
          'PROGRAM_COVER',
          cover.choice,
          editing?.cover ?? null,
        ),
        logo: await imageInput(
          'PROGRAM_LOGO',
          logo.choice,
          editing?.logo ?? null,
        ),
        websiteUrl: websiteUrl.trim() === '' ? null : websiteUrl.trim(),
        tagIds: tags.map((tag) => tag.id),
        visibility,
        recommendedFor: parseLines(intro.recommendedFor),
        goodToKnow: parseLines(intro.goodToKnow),
        takeaways: parseLines(intro.takeaways),
      } satisfies ProgramInput;
      return editing ? updateProgram(editing.id, input) : createProgram(input);
    },
    onSuccess: async (program) => {
      await refresh();
      toast(editing ? '프로그램을 고쳤어요' : '프로그램을 만들었어요');
      onDone(program);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.code === 'UPLOAD_NOT_FOUND' || error.code === 'UPLOAD_MISMATCH')
      )
        uploaded.current = {};
      if (isStaleError(error)) void refreshExceptSelf();
    },
  });

  const shownImage = (choice: ImageChoice, saved: Program['cover']) =>
    choice.kind === 'file'
      ? choice.preview
      : choice.kind === 'clear'
        ? null
        : (saved?.url ?? null);

  return {
    editing: Boolean(editing),
    userProgram,
    host: editing?.host ?? null,
    organization,
    setOrganization,
    name,
    setName,
    nameMax: NAME_MAX,
    kind,
    setKind,
    description,
    setDescription,
    descriptionMax: DESCRIPTION_MAX,
    brandColor,
    setBrandColor,
    websiteUrl,
    setWebsiteUrl,
    visibility,
    setVisibility,
    tags,
    setTags,
    tagMax: TAG_MAX,
    tagOptions,
    intro,
    setIntro: (key: IntroKey, value: string) =>
      setIntro((current) => ({ ...current, [key]: value })),
    images: {
      cover: {
        ...cover,
        url: shownImage(cover.choice, editing?.cover ?? null),
        hasFile: cover.choice.kind === 'file',
      },
      logo: {
        ...logo,
        url: shownImage(logo.choice, editing?.logo ?? null),
        hasFile: logo.choice.kind === 'file',
      },
    },
    problems,
    valid,
    save,
    submit: () => {
      if (valid && !save.isPending) save.mutate();
    },
  };
}

export type ProgramForm = ReturnType<typeof useProgramForm>;
