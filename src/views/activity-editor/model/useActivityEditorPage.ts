import { useRouter } from 'next/navigation';
import { useActivity } from '@/entities/activity';
import { useProgram } from '@/entities/program';

/** 활동 편집 화면 흐름: 프로그램(경로의 이름) · 활동 하나(고치기일 때), 만든 뒤 · 지운 뒤 옮겨 가기 */
export function useActivityEditorPage(
  programId: string,
  activityId: string | null,
) {
  const router = useRouter();
  return {
    program: useProgram(programId),
    activity: useActivity(activityId),
    /** 만들면 그 활동의 편집 화면으로(새로 만든 일정 · 항목이 id를 받는다) */
    toActivity: (id: string) =>
      router.replace(`/programs/${programId}/activities/${id}`),
    toProgram: () => router.replace(`/programs/${programId}`),
  };
}
