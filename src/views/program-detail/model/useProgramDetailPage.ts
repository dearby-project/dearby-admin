import { useRouter } from 'next/navigation';
import { useProgram } from '@/entities/program';

/** 프로그램 상세 화면 흐름: 프로그램 하나, 지운 뒤 목록으로 돌아가기 */
export function useProgramDetailPage(id: string) {
  const router = useRouter();
  return {
    program: useProgram(id),
    toList: () => router.replace('/programs'),
  };
}
