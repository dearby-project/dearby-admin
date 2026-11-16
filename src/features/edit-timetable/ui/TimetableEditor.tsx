import { useEffect, useId, useRef, type FormEvent } from 'react';
import {
  Button,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
} from '@dearby/design-system';
import { formatRange } from '@/entities/activity';
import type { TimetableView } from '@/entities/timetable';
import { errorMessage } from '@/shared/api';
import { focusRow, Section, SectionError } from '@/shared/ui';
import type { TimetableSectionInfo } from '../lib/draft';
import type { TimetableForm } from '../model/useTimetableForm';
import { ItemRow, sectionName } from './ItemRow';

const VIEWS = ['LIST', 'GRID'] as const satisfies TimetableView[];
const VIEW_LABELS: Record<TimetableView, string> = {
  LIST: '목록',
  GRID: '격자',
};
const NO_SECTION = '__none__';

/** 섹션의 전체 시간 한 줄("2026. 11. 16. 10:00 ~ 2026. 11. 17. 18:00", 반복이면 첫 회차) */
function rangeOf(section: TimetableSectionInfo) {
  if (section.dateLabel) return `${section.dateLabel} (날짜 미정)`;
  const text = formatRange({ from: section.from, to: section.to });
  return section.repeats ? `${text} · 반복 일정(첫 회차 기준)` : text;
}

/**
 * 시간표 편집기(전체 화면 폼, 활동 편집기의 틀): 기본 보기, 섹션(활동 전체 · 일정마다)별 항목, 저장.
 * 저장하는 동안은 칸을 잠그고, 끝나면 누른 칸으로 초점을 돌려준다
 */
export function TimetableEditor({ form }: { form: TimetableForm }) {
  const { draft, edit, save } = form;
  const pickId = useId();
  const focused = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (save.isPending || document.activeElement !== document.body) return;
    if (focused.current?.isConnected) focused.current.focus();
  }, [save.isPending]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    focused.current = document.activeElement as HTMLElement | null;
    form.submit();
  };
  // 항목을 가리키지 않는 서버 400(겹침 · 전체 시간 밖 · 없는 일정)은 섹션 위에 보인다
  const generalError =
    save.isError && form.errorItemKey === null
      ? errorMessage(save.error, '')
      : null;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset
        disabled={save.isPending}
        className="flex min-w-0 flex-col gap-5"
      >
        <Section title="기본 보기">
          <Segmented
            label="기본 보기"
            items={VIEWS}
            value={draft.view}
            labels={VIEW_LABELS}
            onChange={(view) =>
              edit((d) => {
                d.view = view;
              })
            }
          />
          <Text variant="caption" tone="muted" className="px-1">
            {form.tracks.length === 0
              ? '방문자가 처음 보는 모양이에요. 트랙이 없으면 격자 대신 목록으로 보여요'
              : '방문자가 처음 보는 모양이에요. 방문자는 바꿔 볼 수 있어요'}
          </Text>
          <SectionError message={generalError} />
        </Section>

        {form.visibleSections.map((section) => (
          <TimetableSectionBlock
            key={section.key}
            form={form}
            section={section}
          />
        ))}

        {form.hiddenSections.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            <Text as="label" htmlFor={pickId} variant="caption" tone="muted">
              다른 일정에 시간표 넣기
            </Text>
            <Select
              value={NO_SECTION}
              onValueChange={(key) => {
                if (key === NO_SECTION) return;
                form.openSection(key);
                focusRow(form.items.add(key, 'ITEM'), pickId);
              }}
            >
              <SelectTrigger id={pickId} className="w-80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SECTION} disabled>
                  일정 고르기
                </SelectItem>
                {form.hiddenSections.map((section) => (
                  <SelectItem key={section.key} value={section.key}>
                    {sectionName(section)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </fieldset>
      <div className="sticky bottom-0 -mx-6 flex flex-col gap-2 border-t border-border bg-background px-6 py-3 md:-mx-10 md:px-10">
        {form.problems.length > 0 && (
          <Text variant="caption" tone="muted">
            {form.problems.join(' · ')}
          </Text>
        )}
        {form.removedCount > 0 && (
          <Text variant="caption" tone="amber">
            {`저장하면 뺀 항목 ${form.removedCount}개가 지워지고, 그 항목을 담은 기록도 함께 지워져요`}
          </Text>
        )}
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {errorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요')}
          </Text>
        )}
        <Button
          type="submit"
          size="lg"
          className="self-end aria-disabled:opacity-50"
          aria-disabled={!form.valid || save.isPending}
        >
          저장하기
        </Button>
      </div>
    </form>
  );
}

/** 섹션 하나(전체 시간 하나): 범위, 항목 목록, 줄 추가(항목 · 쉬는 시간) */
function TimetableSectionBlock({
  form,
  section,
}: {
  form: TimetableForm;
  section: TimetableSectionInfo;
}) {
  const id = useId();
  const items = form.draft.items.filter((i) => i.section === section.key);
  const add = (kind: 'ITEM' | 'BREAK') =>
    focusRow(form.items.add(section.key, kind), `${id}-ITEM`);
  return (
    <Section
      title={sectionName(section)}
      actions={
        <>
          <Button
            id={`${id}-ITEM`}
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            aria-label={`${sectionName(section)}에 항목 추가`}
            onClick={() => add('ITEM')}
          >
            항목
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            aria-label={`${sectionName(section)}에 쉬는 시간 추가`}
            onClick={() => add('BREAK')}
          >
            쉬는 시간
          </Button>
        </>
      }
    >
      <Text variant="caption" tone="muted" className="-mt-2 px-1 tabular-nums">
        {`전체 시간: ${rangeOf(section)}`}
      </Text>
      {items.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          {section.scheduleId
            ? '이 일정의 시간표가 없어요'
            : '활동 기간에 바로 딸린 항목이 없어요'}
        </Text>
      ) : (
        <ol className="flex flex-col gap-3">
          {items.map((item, index) => (
            <li key={item.key} data-row={item.key}>
              <ItemRow
                form={form}
                item={item}
                section={section}
                index={index}
                first={index === 0}
                last={index === items.length - 1}
                onDuplicate={() =>
                  focusRow(form.items.duplicate(item.key), `${id}-ITEM`)
                }
                onRemove={() =>
                  focusRow(form.items.remove(item.key), `${id}-ITEM`)
                }
              />
            </li>
          ))}
        </ol>
      )}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => add('ITEM')}
          >
            아래에 항목 추가
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => add('BREAK')}
          >
            아래에 쉬는 시간 추가
          </Button>
        </div>
      )}
    </Section>
  );
}
