import { useQuery } from '@tanstack/react-query';
import { useSession } from '../model/store';
import { authorizedFetch } from './session';

/** 서버 GET /v1/users/me. roles는 토큰이 아니라 지금 DB에 있는 역할이다 */
export type Me = { id: string; roles: string[] };

/** 운영자 역할(서버 UserRole.ADMIN) */
export const isAdmin = (me: Me) => me.roles.includes('ADMIN');

/**
 * 로그인한 사용자의 지금 역할. 로그인했을 때만 부르고 사용자마다 키를 나눈다.
 * 1분이 지난 뒤 창으로 돌아오면 다시 불러, 그 사이 역할이 빠졌으면 화면을 닫는다
 */
export function useMe() {
  const userId = useSession((state) => state.user?.id);
  return useQuery({
    queryKey: ['me', userId],
    queryFn: () => authorizedFetch<Me>('/v1/users/me'),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}
