import { usePathname, useSearchParams } from 'next/navigation';

/**
 * 화면 상태를 주소 쿼리에 두는 훅(새로 고침 · 링크 공유 · 뒤로 가기에 남긴다). useSearchParams를 쓰므로 Suspense 안에서 쓴다.
 * update는 지금 주소(window.location)에서 바꾼다: 잇달아 바꾸면 앞 변경이 아직 params에 오지 않아 덮어쓰기 때문이다.
 * 값을 null로 주면 그 쿼리를 지우고, 주소는 쌓지 않고 바꾼다(거르기를 누를 때마다 기록이 쌓이지 않게)
 */
export function useUrlParams() {
  const pathname = usePathname();
  const params = useSearchParams();
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    window.history.replaceState(
      null,
      '',
      query ? `${pathname}?${query}` : pathname,
    );
  };
  return { params, update };
}
