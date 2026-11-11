import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useProgramActivities } from '@/entities/activity';
import { useProgram } from '@/entities/program';

const ACTIVITIES_SIZE = 20;

/** 프로그램 상세 화면 흐름: 프로그램 하나, 딸린 활동 쪽 넘김(최근에 만든 순), 지운 뒤 목록으로 돌아가기 */
export function useProgramDetailPage(id: string) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const activities = useProgramActivities(id, page, ACTIVITIES_SIZE);
  const total = activities.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / ACTIVITIES_SIZE));
  // 지워서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (activities.data && shown !== page) setPage(shown);
  return {
    program: useProgram(id),
    activities,
    total,
    pages,
    page: shown,
    setPage,
    toList: () => router.replace('/programs'),
  };
}
