import { Text } from '@dearby/design-system';
import type { Activity } from '@/entities/activity';
import { SeriesChooser, type SeriesChoice } from '@/features/choose-series';
import { ActivityEditorForm } from '@/features/edit-activity';
import { Breadcrumbs, PageHeader } from '@/shared/ui';

/**
 * 한 화면 활동 추가 그리기: 위에 시리즈 정하기, 아래에 활동 칸(프로그램 아래 활동 만들기와 같은 편집기).
 * 시리즈를 정하기 전에는 활동 칸을 잠가 두고(고친 내용은 그대로 남는다), 저장하면 새 조직 → 새 시리즈 → 활동 순서로 만든다
 */
export function ActivityCreateView({
  choice,
  onCreated,
}: {
  choice: SeriesChoice;
  onCreated: (activity: Activity) => void;
}) {
  return (
    <>
      <PageHeader title="활동 추가" />
      <Breadcrumbs
        items={[{ label: '활동', href: '/activities' }, { label: '활동 추가' }]}
      />
      <div className="flex flex-col gap-5">
        <SeriesChooser choice={choice} />
        <section
          aria-labelledby="activity-fields-title"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-0.5 px-1">
            <Text as="h2" id="activity-fields-title" variant="control">
              활동
            </Text>
            <Text variant="caption" tone="muted">
              {choice.ready
                ? `${choice.target ?? '이 시리즈'}에 만들어요`
                : '시리즈를 정하면 활동 칸이 열려요'}
            </Text>
          </div>
          {/* 시리즈를 정하기 전에는 잠근다. 언마운트하지 않아 이미 넣은 내용은 남는다 */}
          <div
            inert={!choice.ready}
            className={choice.ready ? undefined : 'opacity-50'}
          >
            <ActivityEditorForm
              programId={null}
              resolveProgramId={choice.resolve}
              blocker={choice.blocker}
              onCreated={onCreated}
            />
          </div>
        </section>
      </div>
    </>
  );
}
