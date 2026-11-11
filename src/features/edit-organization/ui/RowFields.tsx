import { Button, FieldLabel, Input } from '@dearby/design-system';
import {
  DESIGNATION_LABELS,
  IDENTIFIER_LABELS,
  optionsOf,
} from '@/entities/organization';
import type { DetailDraft } from '../model/detail';
import { OptionSelect } from './OptionSelect';

const SOURCES = optionsOf(IDENTIFIER_LABELS);
const DESIGNATIONS = optionsOf(DESIGNATION_LABELS);

/** 식별 번호(출처 × 값, 출처마다 하나)와 연도별 표시(종류 · 연도 · 출처 주소) 행 목록. 행을 더하고 지운다 */
export function RowFields({
  draft,
  onChange,
}: {
  draft: DetailDraft;
  onChange: (patch: Partial<DetailDraft>) => void;
}) {
  const { identifiers, designations } = draft;
  const usedSources = identifiers.flatMap((row) =>
    row.source === '' ? [] : [row.source],
  );
  return (
    <>
      <section aria-label="식별 번호" className="flex flex-col gap-2">
        <FieldLabel className="px-4">식별 번호</FieldLabel>
        {identifiers.map((row, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 rounded-md border border-border p-3"
          >
            <OptionSelect
              label={`식별 번호 ${index + 1} 출처`}
              value={row.source}
              options={SOURCES}
              noneLabel="출처 고르기"
              disabledValues={usedSources.filter((s) => s !== row.source)}
              onChange={(source) =>
                onChange({
                  identifiers: identifiers.map((r, i) =>
                    i === index ? { ...r, source } : r,
                  ),
                })
              }
            />
            <div className="flex gap-2">
              <Input
                aria-label={`식별 번호 ${index + 1} 값`}
                value={row.value}
                onChange={(e) =>
                  onChange({
                    identifiers: identifiers.map((r, i) =>
                      i === index ? { ...r, value: e.target.value } : r,
                    ),
                  })
                }
                autoComplete="off"
                className="min-w-0 flex-1 font-mono"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                aria-label={`식별 번호 ${index + 1} 지우기`}
                onClick={() =>
                  onChange({
                    identifiers: identifiers.filter((_, i) => i !== index),
                  })
                }
              >
                지우기
              </Button>
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          className="self-start"
          disabled={usedSources.length >= SOURCES.length}
          onClick={() =>
            onChange({
              identifiers: [...identifiers, { source: '', value: '' }],
            })
          }
        >
          식별 번호 더하기
        </Button>
      </section>
      <section aria-label="연도별 표시" className="flex flex-col gap-2">
        <FieldLabel className="px-4">연도별 표시</FieldLabel>
        {designations.map((row, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 rounded-md border border-border p-3"
          >
            <OptionSelect
              label={`연도별 표시 ${index + 1} 종류`}
              value={row.kind}
              options={DESIGNATIONS}
              noneLabel="종류 고르기"
              onChange={(kind) =>
                onChange({
                  designations: designations.map((r, i) =>
                    i === index ? { ...r, kind } : r,
                  ),
                })
              }
            />
            <div className="flex gap-2">
              <Input
                aria-label={`연도별 표시 ${index + 1} 연도`}
                value={row.year}
                onChange={(e) =>
                  onChange({
                    designations: designations.map((r, i) =>
                      i === index ? { ...r, year: e.target.value } : r,
                    ),
                  })
                }
                inputMode="numeric"
                maxLength={4}
                placeholder="2026"
                autoComplete="off"
                className="w-24 shrink-0 font-mono"
              />
              <Input
                aria-label={`연도별 표시 ${index + 1} 출처 주소`}
                value={row.sourceUrl}
                onChange={(e) =>
                  onChange({
                    designations: designations.map((r, i) =>
                      i === index ? { ...r, sourceUrl: e.target.value } : r,
                    ),
                  })
                }
                inputMode="url"
                maxLength={500}
                placeholder="https://"
                autoComplete="off"
                className="min-w-0 flex-1"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-end text-destructive"
              aria-label={`연도별 표시 ${index + 1} 지우기`}
              onClick={() =>
                onChange({
                  designations: designations.filter((_, i) => i !== index),
                })
              }
            >
              지우기
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          className="self-start"
          onClick={() =>
            onChange({
              designations: [
                ...designations,
                { kind: '', year: '', sourceUrl: '' },
              ],
            })
          }
        >
          연도별 표시 더하기
        </Button>
      </section>
    </>
  );
}
