import { useId } from 'react';
import {
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
} from '@dearby/design-system';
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
import { PLACE_ADDRESS_HINT, PlacePicker } from '@/entities/place';
import { OptionSelect } from '@/shared/ui';
import { RowFields } from './RowFields';

const coordOf = (value: string) =>
  value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value);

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
          />
        </Field>
      </FieldGroup>
      <PlacePicker
        address={draft.road || draft.lot}
        lat={coordOf(draft.latitude)}
        lng={coordOf(draft.longitude)}
        onChange={(change) =>
          onChange({
            ...(change.item && {
              road: change.item.address,
              lot: change.item.jibunAddress ?? '',
            }),
            latitude: change.lat === null ? '' : String(change.lat),
            longitude: change.lng === null ? '' : String(change.lng),
          })
        }
      />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-road`}>도로명 주소</FieldLabel>
          <Input
            id={`${id}-road`}
            value={draft.road}
            // 주소 글자를 직접 고치면 옛 핀이 어긋나지 않게 좌표를 비운다(저장할 때 서버가 다시 찾는다)
            onChange={(e) =>
              onChange({ road: e.target.value, latitude: '', longitude: '' })
            }
            maxLength={200}
            autoComplete="off"
            aria-describedby={`${id}-road-hint`}
          />
          <Text id={`${id}-road-hint`} variant="caption" tone="muted">
            {PLACE_ADDRESS_HINT}
          </Text>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-lot`}>지번 주소</FieldLabel>
          <Input
            id={`${id}-lot`}
            value={draft.lot}
            onChange={(e) =>
              onChange({ lot: e.target.value, latitude: '', longitude: '' })
            }
            maxLength={200}
            autoComplete="off"
          />
        </Field>
      </FieldGroup>
      <RowFields draft={draft} onChange={onChange} />
    </>
  );
}
