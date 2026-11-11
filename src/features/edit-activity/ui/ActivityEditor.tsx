import type { FormEvent } from 'react';
import { Button, FieldGroup, Segmented, Text } from '@dearby/design-system';
import { activityErrorMessage, JOIN_MODE_LABELS } from '@/entities/activity';
import { FIELD_LABELS, JOIN_MODES } from '../lib/draft';
import type { ActivityForm } from '../model/useActivityForm';
import {
  LinesField,
  PlaceFields,
  RangeFields,
  Section,
  TextField,
} from './inputs';
import { ScheduleEditor } from './ScheduleEditor';
import { TrackGroupsEditor } from './TrackGroupsEditor';

/**
 * 활동 편집기(전체 화면 폼): 기본값(이름 · 기간 · 장소 · 링크 · 자격 · 참여비 · 혜택), 참여 방식, 일정, 구분, 충돌 경고, 저장.
 * 상태와 저장은 form(model)에서 온다. 저장하는 동안은 칸을 잠근다(응답으로 초안을 다시 만들 때 그 사이 고친 것이 사라지지 않게)
 */
export function ActivityEditor({ form }: { form: ActivityForm }) {
  const { draft, edit, save } = form;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.submit();
  };
  const app = draft.joinMode !== 'EXTERNAL';

  return (
    <form onSubmit={submit}>
      <fieldset
        disabled={save.isPending}
        className="flex min-w-0 flex-col gap-5"
      >
        <Section title="기본값">
          <FieldGroup>
            <TextField
              label="이름"
              value={draft.name}
              placeholder="SSAFY 17기"
              onChange={(name) =>
                edit((d) => {
                  d.name = name;
                })
              }
            />
          </FieldGroup>
          <RangeFields
            label="모집 기간"
            value={draft.recruitment}
            onChange={(recruitment) =>
              edit((d) => {
                d.recruitment = recruitment;
              })
            }
          />
          <RangeFields
            label="활동 기간"
            value={draft.period}
            onChange={(period) =>
              edit((d) => {
                d.period = period;
              })
            }
          />
          <PlaceFields
            value={draft.place}
            onChange={(place) =>
              edit((d) => {
                d.place = place;
              })
            }
          />
          <FieldGroup>
            <TextField
              label="신청 링크"
              type="url"
              value={draft.applyUrl}
              placeholder="https:// (선택)"
              onChange={(applyUrl) =>
                edit((d) => {
                  d.applyUrl = applyUrl;
                })
              }
            />
            <TextField
              label="공식 안내"
              type="url"
              value={draft.officialUrl}
              placeholder="https:// (선택)"
              onChange={(officialUrl) =>
                edit((d) => {
                  d.officialUrl = officialUrl;
                })
              }
            />
          </FieldGroup>
          <FieldGroup>
            <LinesField
              label={FIELD_LABELS.eligibility}
              value={draft.eligibility}
              onChange={(eligibility) =>
                edit((d) => {
                  d.eligibility = eligibility;
                })
              }
            />
            <LinesField
              label={FIELD_LABELS.preferredEligibility}
              value={draft.preferredEligibility}
              onChange={(preferredEligibility) =>
                edit((d) => {
                  d.preferredEligibility = preferredEligibility;
                })
              }
            />
          </FieldGroup>
          <FieldGroup>
            <TextField
              label="참여비"
              value={draft.fee}
              placeholder="무료, 30만 원 (선택)"
              onChange={(fee) =>
                edit((d) => {
                  d.fee = fee;
                })
              }
            />
            <LinesField
              label="혜택"
              value={draft.benefits}
              placeholder="한 줄에 하나 (월 지원금, 멘토링)"
              onChange={(benefits) =>
                edit((d) => {
                  d.benefits = benefits;
                })
              }
            />
          </FieldGroup>
        </Section>

        <Section title="참여 방식">
          <Segmented
            label="참여 방식"
            items={JOIN_MODES}
            value={draft.joinMode}
            labels={JOIN_MODE_LABELS}
            onChange={(joinMode) =>
              edit((d) => {
                d.joinMode = joinMode;
              })
            }
          />
          {app && (
            <FieldGroup>
              <TextField
                label="정원"
                value={draft.capacity}
                placeholder="비우면 제한 없음"
                onChange={(capacity) =>
                  edit((d) => {
                    d.capacity = capacity;
                  })
                }
              />
              <TextField
                label="최소 인원"
                value={draft.minParticipants}
                placeholder="비우면 없음"
                onChange={(minParticipants) =>
                  edit((d) => {
                    d.minParticipants = minParticipants;
                  })
                }
              />
            </FieldGroup>
          )}
        </Section>

        <ScheduleEditor form={form} />
        <TrackGroupsEditor form={form} />

        {form.conflicts.length > 0 && (
          <section
            aria-labelledby="conflicts-title"
            className="flex flex-col gap-2 rounded-xl border border-amber p-4 md:p-5"
          >
            <Text as="h2" id="conflicts-title" variant="control" tone="amber">
              충돌 경고
            </Text>
            <ul className="flex flex-col gap-1.5">
              {form.conflicts.map((conflict) => {
                const winner = conflict.groups.at(-1);
                return (
                  <li key={conflict.key} className="text-body">
                    <span className="font-semibold">
                      {conflict.field === 'schedules'
                        ? `일정 "${conflict.scheduleTitle}"`
                        : FIELD_LABELS[conflict.field]}
                    </span>
                    {': '}
                    {/* 사용자가 지은 이름 뒤에는 받침을 몰라 조사를 붙이지 않는다 */}
                    {conflict.groups
                      .map(
                        (group) => `${group.name}(${group.tracks.join(', ')})`,
                      )
                      .join(' · ')}
                    {`. 함께 고르면 뒤 묶음의 값이 보여요: ${winner?.name}`}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="sticky bottom-0 -mx-6 flex flex-col gap-2 border-t border-border bg-background px-6 py-3 md:-mx-10 md:px-10">
          {form.problems.length > 0 && (
            <Text variant="caption" tone="muted">
              {form.problems.join(' · ')}
            </Text>
          )}
          {save.isError && (
            <Text variant="caption" tone="destructive" role="alert">
              {activityErrorMessage(
                save.error,
                form.editing
                  ? '고치지 못했어요. 다시 시도해 주세요'
                  : '만들지 못했어요. 다시 시도해 주세요',
              )}
            </Text>
          )}
          <Button
            type="submit"
            size="lg"
            className="self-end"
            disabled={!form.valid || save.isPending}
          >
            {form.editing ? '저장하기' : '만들기'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
