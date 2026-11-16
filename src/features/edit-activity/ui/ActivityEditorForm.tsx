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
  editing,
  onCreated,
}: {
  programId: string;
  editing?: Activity;
  onCreated: (activity: Activity) => void;
}) {
  const form = useActivityForm({ programId, editing, onCreated });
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
