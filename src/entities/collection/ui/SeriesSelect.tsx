'use client';

import { OptionSelect } from '@/shared/ui';
import { useCollectionOverview } from '../api/collection';

/**
 * 수집 설정이 있는 시리즈 고르기(GET /v1/collection/programs). 값은 프로그램 id, 빈 글자는 noneLabel(전체 · 공통 등).
 * 주소로 들어온 id가 목록에 없으면(설정을 아직 저장하지 않은 시리즈) 그 항목을 "선택한 시리즈"로 더한다
 */
export function SeriesSelect({
  value,
  onChange,
  noneLabel,
  label = '시리즈',
}: {
  value: string;
  onChange: (programId: string) => void;
  noneLabel: string;
  label?: string;
}) {
  const overview = useCollectionOverview();
  const options = (overview.data ?? []).map((row) => ({
    value: row.programId,
    label: row.programName ?? '이름 없음',
  }));
  if (value !== '' && !options.some((option) => option.value === value))
    options.push({ value, label: '선택한 시리즈' });
  return (
    <OptionSelect
      label={label}
      value={value}
      options={options}
      noneLabel={noneLabel}
      onChange={onChange}
    />
  );
}
