import { useId, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
  Segmented,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  KIND_GROUPS,
  KIND_LABELS,
  programErrorMessage,
  VISIBILITY_LABELS,
  type ProgramKind,
  type ProgramVisibility,
} from '@/entities/program';
import { errorMessage } from '@/shared/api';
import type { IntroKey, ProgramForm } from '../model/useProgramForm';
import { ImageField } from './ImageField';
import { OrganizationPicker } from './OrganizationPicker';
import { TagPicker } from './TagPicker';

const VISIBILITIES = [
  'PUBLIC',
  'LINK_ONLY',
] as const satisfies readonly ProgramVisibility[];

/** 소개 세 칸의 이름(둘째 시안 L②-d) */
const INTRO_FIELDS: { key: IntroKey; label: string }[] = [
  { key: 'recommendedFor', label: '이런 분께 추천해요' },
  { key: 'goodToKnow', label: '미리 알면 좋아요' },
  { key: 'takeaways', label: '얻어 가는 것' },
];

/** 칸 아래 안내 · 문제 한 줄. 문제가 있으면 빨강 */
function Help({
  id,
  problem,
  children,
}: {
  id: string;
  problem: string | null;
  children?: string;
}) {
  if (!problem && !children) return null;
  return (
    <FieldDescription
      id={id}
      className={problem ? '-mt-2 px-4 text-destructive' : '-mt-2 px-4'}
    >
      {problem ?? children}
    </FieldDescription>
  );
}

/**
 * 폼 칸: 여는 조직 · 이름 · 종류 · 소개 · 공개 범위 · 태그 · 커버 · 로고 · 브랜드 색 · 공식 사이트 · 소개 세 칸.
 * 상태와 저장은 form(model)에서 온다
 */
export function ProgramFields({ form }: { form: ProgramForm }) {
  const id = useId();
  const { images, picker, problems, save, tagOptions } = form;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.submit();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <FieldLabel
          id={`${id}-org-label`}
          htmlFor={`${id}-org`}
          className="px-4"
        >
          여는 조직
        </FieldLabel>
        {form.userProgram ? (
          // 사용자가 연 프로그램은 조직 프로그램으로 바꿀 수 없다(서버 400)
          <Text id={`${id}-org`} variant="body" tone="muted" className="px-4">
            {form.host
              ? `${form.host.name}님이 연 프로그램`
              : '사용자가 연 프로그램'}
          </Text>
        ) : (
          <OrganizationPicker
            id={`${id}-org`}
            labelId={`${id}-org-label`}
            selected={form.organization}
            open={picker.open}
            onOpenChange={picker.setOpen}
            query={picker.query}
            onQuery={picker.setQuery}
            items={picker.items}
            pending={picker.pending}
            searched={picker.searched}
            error={picker.error}
            onRetry={picker.retry}
            onSelect={form.setOrganization}
          />
        )}
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>이름</FieldLabel>
          <Input
            id={`${id}-name`}
            value={form.name}
            onChange={(e) => form.setName(e.target.value)}
            maxLength={form.nameMax}
            required
            autoComplete="off"
            aria-invalid={problems.name !== null}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-kind`}>종류</FieldLabel>
          <Select
            value={form.kind ?? undefined}
            onValueChange={(value) => form.setKind(value as ProgramKind)}
          >
            <SelectTrigger id={`${id}-kind`}>
              <SelectValue placeholder="종류를 골라 주세요" />
            </SelectTrigger>
            <SelectContent>
              {KIND_GROUPS.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.kinds.map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-description`}>소개</FieldLabel>
          <Input
            id={`${id}-description`}
            value={form.description}
            onChange={(e) => form.setDescription(e.target.value)}
            placeholder="발견 목록에 보이는 한 줄 (선택)"
            autoComplete="off"
            aria-invalid={problems.description !== null}
            aria-describedby={`${id}-description-help`}
          />
        </Field>
      </FieldGroup>
      <Help id={`${id}-description-help`} problem={problems.description}>
        {`${form.descriptionMax}자까지예요`}
      </Help>
      <div className="flex flex-col gap-1.5">
        <Text variant="caption" tone="muted" aria-hidden className="px-4">
          공개 범위
        </Text>
        <Segmented
          label="공개 범위"
          items={VISIBILITIES}
          value={form.visibility}
          onChange={form.setVisibility}
          labels={VISIBILITY_LABELS}
        />
        <Text variant="caption" tone="muted" className="px-4">
          {form.visibility === 'PUBLIC'
            ? '발견 목록에 나와요'
            : '링크를 받은 사람만 열 수 있어요'}
        </Text>
      </div>
      <div className="flex flex-col gap-1.5">
        {/* 버튼 이름("태그 붙이기")이 칸 이름에 묻히지 않게 label로 잇지 않는다 */}
        <Text variant="caption" tone="muted" className="px-4">
          태그
        </Text>
        <TagPicker
          id={`${id}-tags`}
          selected={form.tags}
          max={form.tagMax}
          options={tagOptions.data}
          pending={tagOptions.isPending}
          error={
            tagOptions.isError
              ? errorMessage(tagOptions.error, '태그를 불러오지 못했어요')
              : null
          }
          onRetry={() => void tagOptions.refetch()}
          onChange={form.setTags}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={`${id}-cover`} className="px-4">
          커버
        </FieldLabel>
        <ImageField
          id={`${id}-cover`}
          shape="cover"
          url={images.cover.url}
          hasFile={images.cover.hasFile}
          cleared={images.cover.cleared}
          error={images.cover.error}
          onPick={(file) => void images.cover.pick(file)}
          onKeep={images.cover.keep}
          onClear={images.cover.clear}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={`${id}-logo`} className="px-4">
          로고
        </FieldLabel>
        <ImageField
          id={`${id}-logo`}
          shape="logo"
          url={images.logo.url}
          hasFile={images.logo.hasFile}
          cleared={images.logo.cleared}
          error={images.logo.error}
          onPick={(file) => void images.logo.pick(file)}
          onKeep={images.logo.keep}
          onClear={images.logo.clear}
        />
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-color`}>브랜드 색</FieldLabel>
          <div className="flex items-center gap-2">
            <Input
              id={`${id}-color`}
              value={form.brandColor}
              onChange={(e) => form.setBrandColor(e.target.value)}
              placeholder="#RRGGBB (선택)"
              maxLength={7}
              autoComplete="off"
              aria-invalid={problems.brandColor !== null}
              aria-describedby={
                problems.brandColor ? `${id}-color-help` : undefined
              }
              className="flex-1 font-mono"
            />
            <input
              type="color"
              aria-label="브랜드 색 고르기"
              value={form.colorValid ? form.brandColor : '#000000'}
              onChange={(e) => form.setBrandColor(e.target.value)}
              className="size-11 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1"
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-url`}>공식 사이트</FieldLabel>
          <Input
            id={`${id}-url`}
            type="url"
            inputMode="url"
            value={form.websiteUrl}
            onChange={(e) => form.setWebsiteUrl(e.target.value)}
            placeholder="https:// (선택)"
            autoComplete="off"
            aria-invalid={problems.websiteUrl !== null}
            aria-describedby={
              problems.websiteUrl ? `${id}-url-help` : undefined
            }
          />
        </Field>
      </FieldGroup>
      <Help id={`${id}-color-help`} problem={problems.brandColor} />
      <Help id={`${id}-url-help`} problem={problems.websiteUrl} />
      {INTRO_FIELDS.map(({ key, label }) => (
        <div key={key} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
              <Textarea
                id={`${id}-${key}`}
                value={form.intro[key]}
                onChange={(e) => form.setIntro(key, e.target.value)}
                rows={3}
                placeholder="한 줄에 하나 (선택)"
                aria-invalid={problems[key] !== null}
                aria-describedby={`${id}-${key}-help`}
              />
            </Field>
          </FieldGroup>
          <Help id={`${id}-${key}-help`} problem={problems[key]}>
            10줄, 한 줄에 100자까지예요
          </Help>
        </div>
      ))}
      {save.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {programErrorMessage(
            save.error,
            form.editing
              ? '고치지 못했어요. 다시 시도해 주세요'
              : '만들지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      {form.missing.length > 0 && (
        <Text variant="caption" tone="muted">
          {`${form.missing.join(' · ')}을 넣어 주세요`}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!form.valid || save.isPending}
      >
        {form.editing ? '적용하기' : '만들기'}
      </Button>
    </form>
  );
}
