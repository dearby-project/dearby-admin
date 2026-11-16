import { useId } from 'react';
import { Button, Input, Text } from '@dearby/design-system';
import { STAGE_MAX } from '../lib/schedule-rules';
import type { ActivityForm } from '../model/useActivityForm';
import { focusRow, RowActions, Section, SectionError } from './inputs';

/**
 * 선발 단계(서버 활동 API "선발 단계", 계약 "선발 단계"): 공통 과정의 순서와 이름(서류 → 코딩테스트 → 면접, 5단계까지).
 * 날짜는 여기 없고 선발 과정 일정마다 단계와 역할(진행 · 발표)을 고른다. 적으면 모든 선발 과정 일정이 단계를 가리켜야 한다
 */
export function StagesEditor({
  form,
  error,
}: {
  form: ActivityForm;
  error: string | null;
}) {
  const { draft, stages } = form;
  const addId = useId();
  const full = draft.stages.length >= STAGE_MAX;
  return (
    <Section
      title="선발 단계"
      actions={
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-disabled={full}
          className="aria-disabled:opacity-50"
          onClick={() => {
            const key = stages.add();
            if (key) focusRow(key, addId);
          }}
        >
          단계
        </Button>
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        {draft.stages.length === 0
          ? '단계를 적지 않으면 선발 과정 일정의 순서와 통과 상태로 단계를 묶어요. 트랙마다 선발 과정이 다르면 단계를 적어요'
          : `선발 과정 일정마다 단계와 역할(진행 · 발표)을 골라요. 한 사람에게 같은 단계의 진행 · 발표는 하나씩이에요 (${STAGE_MAX}단계까지)`}
      </Text>
      {draft.stages.length > 0 && (
        <ol className="flex flex-col gap-2">
          {draft.stages.map((stage, index) => {
            const name = `${index + 1}단계 ${stage.name.trim()}`.trim();
            return (
              <li
                key={stage.key}
                data-row={stage.key}
                className="flex flex-wrap items-center gap-2"
              >
                <Text
                  variant="body"
                  tone="muted"
                  className="w-12 tabular-nums"
                  aria-hidden
                >
                  {`${index + 1}단계`}
                </Text>
                <Input
                  aria-label={`${index + 1}단계 이름`}
                  value={stage.name}
                  placeholder="이름 (서류, 코딩테스트, 면접)"
                  maxLength={30}
                  autoComplete="off"
                  onChange={(e) => stages.rename(stage.key, e.target.value)}
                  className="h-11 min-w-48 flex-1 rounded-md border border-border px-3"
                />
                <RowActions
                  name={name}
                  first={index === 0}
                  last={index === draft.stages.length - 1}
                  onUp={() => stages.move(stage.key, -1)}
                  onDown={() => stages.move(stage.key, 1)}
                  onRemove={() => focusRow(stages.remove(stage.key), addId)}
                />
              </li>
            );
          })}
        </ol>
      )}
      <SectionError message={error} />
    </Section>
  );
}
