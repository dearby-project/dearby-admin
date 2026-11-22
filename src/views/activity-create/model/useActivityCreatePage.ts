import { useRouter } from 'next/navigation';
import type { Activity } from '@/entities/activity';
import { useSeriesChoice } from '@/features/choose-series';

/** 한 화면 활동 추가의 흐름: 시리즈 정하기(상태), 만든 뒤 그 활동의 어드민 화면으로 옮겨 가기 */
export function useActivityCreatePage() {
  const router = useRouter();
  return {
    choice: useSeriesChoice(),
    /** 만들면 그 활동의 편집 화면으로(새로 만든 일정 · 항목이 id를 받는다) */
    toActivity: (activity: Activity) =>
      router.replace(
        `/programs/${activity.programId}/activities/${activity.id}`,
      ),
  };
}
