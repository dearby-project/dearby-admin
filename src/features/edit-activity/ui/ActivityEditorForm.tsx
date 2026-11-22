'use client';

import type { Activity } from '@/entities/activity';
import { useActivityForm } from '../model/useActivityForm';
import { useTrackSettings } from '../model/useTrackSettings';
import { ActivityEditor } from './ActivityEditor';
import { HolidaysSection } from './HolidaysSection';
import { OccurrencesSection } from './OccurrencesSection';

/**
 * 활동 편집기와 그 상태(조직 · 프로그램 시트처럼 기능이 폼 상태를 들고, 화면은 props만 넘긴다).
 * 고치기에서는 폼 아래에 따로 저장되는 쉬는 날 · 반복 회차와 보강 절을 둔다(활동 본문과 따로 된 주소)
 */
export function ActivityEditorForm({
  programId,
  resolveProgramId,
  blocker,
  editing,
  onCreated,
}: {
  /** 만들 프로그램. null이면 resolveProgramId가 저장할 때 정한다(한 화면 활동 추가) */
  programId: string | null;
  resolveProgramId?: () => Promise<string>;
  /** 저장을 막는 까닭(시리즈를 아직 정하지 않았을 때 등) */
  blocker?: string | null;
  editing?: Activity;
  onCreated: (activity: Activity) => void;
}) {
  const form = useActivityForm({
    programId,
    resolveProgramId,
    blocker,
    editing,
    onCreated,
  });
  // 트랙 정원 · 가리기는 저장된 활동에만 있다(따로 된 주소로 저장한다)
  const trackSettings = useTrackSettings(editing);
  return (
    <>
      <ActivityEditor
        form={form}
        trackSettings={editing ? trackSettings : null}
      />
      {editing && (
        <>
          <HolidaysSection activityId={editing.id} />
          <OccurrencesSection activity={editing} form={form} />
        </>
      )}
    </>
  );
}
