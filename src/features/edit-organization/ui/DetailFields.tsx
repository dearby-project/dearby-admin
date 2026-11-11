import { useId } from 'react';
import { Field, FieldGroup, FieldLabel, Input } from '@dearby/design-system';
import {
  ESTABLISHMENT_LABELS,
  KIND_LABELS,
  optionsOf,
  SCHOOL_KIND_LABELS,
  SCHOOL_UNIT_LABELS,
} from '@/entities/organization';
import {
  isInstitution,
  type DetailDraft,
  type MedicalChoice,
} from '../model/detail';
import { OptionSelect } from './OptionSelect';
import { RowFields } from './RowFields';

const KINDS = optionsOf(KIND_LABELS);
const UNITS = optionsOf(SCHOOL_UNIT_LABELS);
const SCHOOL_KINDS = optionsOf(SCHOOL_KIND_LABELS);
const ESTABLISHMENTS = optionsOf(ESTABLISHMENT_LABELS);
const MEDICAL: { value: Exclude<MedicalChoice, ''>; label: string }[] = [
  { value: 'yes', label: '있음' },
  { value: 'no', label: '없음' },
];

/** 종류 · 학교 세부(학교일 때, 본체만 종류 · 설립 · 의학 계열) · 홈페이지 · 주소 · 좌표 · 식별 번호 · 연도별 표시 */
export function DetailFields({
  draft,
  onChange,
}: {
  draft: DetailDraft;
  onChange: (patch: Partial<DetailDraft>) => void;
}) {
  const id = useId();
  const institution = isInstitution(draft.schoolUnit);
  return (
    <>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-kind`}>종류</FieldLabel>
          <OptionSelect
            id={`${id}-kind`}
            label="종류"
            value={draft.kind}
            options={KINDS}
            noneLabel="모름"
            onChange={(kind) => onChange({ kind })}
          />
        </Field>
        {draft.kind === 'SCHOOL' && (
          <>
            <Field>
              <FieldLabel htmlFor={`${id}-unit`}>학교 단위</FieldLabel>
              <OptionSelect
                id={`${id}-unit`}
                label="학교 단위"
                value={draft.schoolUnit}
                options={UNITS}
                noneLabel="모름 (학교 본체로 봐요)"
                onChange={(schoolUnit) => onChange({ schoolUnit })}
              />
            </Field>
            {institution && (
              <>
                <Field>
                  <FieldLabel htmlFor={`${id}-school-kind`}>
                    학교 종류
                  </FieldLabel>
                  <OptionSelect
                    id={`${id}-school-kind`}
                    label="학교 종류"
                    value={draft.schoolKind}
                    options={SCHOOL_KINDS}
                    noneLabel="모름"
                    onChange={(schoolKind) => onChange({ schoolKind })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${id}-establishment`}>설립</FieldLabel>
                  <OptionSelect
                    id={`${id}-establishment`}
                    label="설립"
                    value={draft.establishment}
                    options={ESTABLISHMENTS}
                    noneLabel="모름"
                    onChange={(establishment) => onChange({ establishment })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${id}-medical`}>의학 계열</FieldLabel>
                  <OptionSelect
                    id={`${id}-medical`}
                    label="의학 계열"
                    value={draft.medical}
                    options={MEDICAL}
                    noneLabel="모름"
                    onChange={(medical) => onChange({ medical })}
                  />
                </Field>
              </>
            )}
          </>
        )}
        <Field>
          <FieldLabel htmlFor={`${id}-domain`}>홈페이지 도메인</FieldLabel>
          <Input
            id={`${id}-domain`}
            value={draft.homepageDomain}
            onChange={(e) => onChange({ homepageDomain: e.target.value })}
            placeholder="samsung.com"
            maxLength={253}
            autoComplete="off"
            className="font-mono"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-road`}>도로명 주소</FieldLabel>
          <Input
            id={`${id}-road`}
            value={draft.road}
            onChange={(e) => onChange({ road: e.target.value })}
            maxLength={200}
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-lot`}>지번 주소</FieldLabel>
          <Input
            id={`${id}-lot`}
            value={draft.lot}
            onChange={(e) => onChange({ lot: e.target.value })}
            maxLength={200}
            autoComplete="off"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor={`${id}-lat`}>위도</FieldLabel>
            <Input
              id={`${id}-lat`}
              value={draft.latitude}
              onChange={(e) => onChange({ latitude: e.target.value })}
              inputMode="decimal"
              placeholder="37.5665"
              autoComplete="off"
              className="font-mono"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-lng`}>경도</FieldLabel>
            <Input
              id={`${id}-lng`}
              value={draft.longitude}
              onChange={(e) => onChange({ longitude: e.target.value })}
              inputMode="decimal"
              placeholder="126.978"
              autoComplete="off"
              className="font-mono"
            />
          </Field>
        </div>
      </FieldGroup>
      <RowFields draft={draft} onChange={onChange} />
    </>
  );
}
