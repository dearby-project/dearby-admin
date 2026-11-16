import Link from 'next/link';
import { Badge, Button, Icon, Skeleton } from '@dearby/design-system';
import {
  labelOf,
  RECRUITMENT_STATUS_LABELS,
  type Activity,
} from '@/entities/activity';
import {
  ActivityEditorForm,
  TeamSettingsSection,
} from '@/features/edit-activity';
import { QuestionsSection } from '@/features/edit-questions';
import { RelatedSection } from '@/features/edit-related-activity';
import { ContactShareSection } from '@/features/toggle-contact-share';
import { CloseActivity, DeleteActivity } from '@/features/manage-activity';
import { LoadError, PageHeader } from '@/shared/ui';

/** 활동 편집 화면 그리기: 경로 · 머리(닫기 · 지우기) · 편집기. 고치기는 활동을 받은 뒤에 편집기를 그린다 */
export function ActivityEditorView({
  programId,
  programName,
  activity,
  creating,
  error,
  onRetry,
  onCreated,
  onGone,
}: {
  programId: string;
  programName: string | undefined;
  activity: Activity | undefined;
  creating: boolean;
  error: string | null;
  onRetry: () => void;
  onCreated: (activity: Activity) => void;
  onGone: () => void;
}) {
  const title = creating ? '활동 만들기' : (activity?.name ?? '활동');
  return (
    <>
      <PageHeader
        title={title}
        actions={
          activity && (
            <>
              <Badge
                variant={
                  activity.recruitmentStatus === 'OPEN' ? 'mint' : 'outline'
                }
              >
                {activity.closedAt
                  ? '닫음'
                  : labelOf(
                      RECRUITMENT_STATUS_LABELS,
                      activity.recruitmentStatus,
                    )}
              </Badge>
              {/* 시간표는 저장된 일정 · 트랙을 쓰므로 활동을 저장한 뒤에 고친다(만들기 화면에는 없다) */}
              <Button asChild variant="outline">
                <Link
                  href={`/programs/${activity.programId}/activities/${activity.id}/timetable`}
                >
                  시간표 편집
                </Link>
              </Button>
              {/* 챕터 · 과제는 프로그램에만 있다(이벤트는 서버가 409 NOT_PROGRAM) */}
              {activity.program.mode !== 'EVENT' && (
                <Button asChild variant="outline">
                  <Link
                    href={`/programs/${activity.programId}/activities/${activity.id}/assignments`}
                  >
                    챕터 · 과제
                  </Link>
                </Button>
              )}
              {/* 앱에서 받은 신청만 있다(바깥 신청 링크 활동은 신청자가 없다) */}
              {activity.joinMode !== 'EXTERNAL' && (
                <Button asChild variant="outline">
                  <Link
                    href={`/programs/${activity.programId}/activities/${activity.id}/participants`}
                  >
                    참가자
                  </Link>
                </Button>
              )}
              <CloseActivity
                activity={activity}
                trigger={
                  <Button type="button" variant="outline">
                    {activity.closedAt ? '모집 다시 열기' : '모집 닫기'}
                  </Button>
                }
              />
              <DeleteActivity
                activity={activity}
                onGone={onGone}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    className="text-destructive"
                  >
                    지우기
                  </Button>
                }
              />
            </>
          )
        }
      />
      <nav aria-label="경로" className="-mt-3 mb-5">
        <ol className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
          <li>
            <Link href="/programs" className="rounded-sm hover:underline">
              프로그램
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <Icon name="chevronRight" size={12} />
            <Link
              href={`/programs/${activity?.programId ?? programId}`}
              className="rounded-sm hover:underline"
            >
              {programName ?? '프로그램'}
            </Link>
          </li>
          <li className="flex items-center gap-1" aria-current="page">
            <Icon name="chevronRight" size={12} />
            {title}
          </li>
        </ol>
      </nav>
      {creating ? (
        <ActivityEditorForm programId={programId} onCreated={onCreated} />
      ) : activity ? (
        <div className="flex flex-col gap-5">
          <ActivityEditorForm
            key={activity.id}
            programId={programId}
            editing={activity}
            onCreated={onCreated}
          />
          {/* 관련 활동 · 연락처 공유는 활동 본문과 따로 저장한다(서버 주소가 따로다) */}
          <RelatedSection
            activityId={activity.id}
            programId={activity.programId}
          />
          <ContactShareSection activityId={activity.id} />
          {/* 지원서 질문은 저장된 참여 방식이 앱 참여일 때만 둔다(서버가 바깥 신청 링크를 409로 막는다). 저장은 따로 한다 */}
          {activity.joinMode !== 'EXTERNAL' && (
            <QuestionsSection activityId={activity.id} />
          )}
          {/* 팀은 앱에서 신청받는 활동만 받는다(서버 409 NOT_APP_JOIN). 활동 본문과 따로 저장한다 */}
          {activity.joinMode !== 'EXTERNAL' && (
            <TeamSettingsSection activityId={activity.id} />
          )}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      )}
    </>
  );
}
