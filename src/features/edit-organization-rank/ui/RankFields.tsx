import { useId, type FormEvent } from 'react';
import { Button, FieldLabel, Text } from '@dearby/design-system';
import type { RankForm } from '../model/useRankForm';
import { RankPicker } from './RankPicker';

/** 직급 고르기 시트의 안(상태 없음): 직급 하나를 고르고 적용한다. 값과 동작은 form이 준다 */
export function RankFields({
  form,
  submitLabel,
}: {
  form: RankForm;
  submitLabel: string;
}) {
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.submit();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <FieldLabel id={`${id}-label`} htmlFor={`${id}-rank`} className="px-4">
          직급
        </FieldLabel>
        <RankPicker
          id={`${id}-rank`}
          labelId={`${id}-label`}
          rows={form.rows}
          selected={form.selected}
          pending={form.pending}
          error={form.loadError}
          onSelect={form.select}
          onRetry={form.retry}
        />
      </div>
      {form.error && (
        <Text variant="caption" tone="destructive" role="alert">
          {form.error}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={!form.canSubmit}>
        {submitLabel}
      </Button>
    </form>
  );
}
