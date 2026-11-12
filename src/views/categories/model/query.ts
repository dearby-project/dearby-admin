import { CATEGORY_KINDS, type CategoryKind } from '@/entities/category';

// 주소 쿼리 `kind`가 탭(분류 종류)의 원본이다. 기본인 직무는 쿼리 없이 두고 직급만 `?kind=rank`로 남긴다

/** 주소 쿼리 `kind`에서 분류 종류를 읽는다. 없거나 모르는 값이면 직무 */
export function kindOf(params: URLSearchParams): CategoryKind {
  return (
    CATEGORY_KINDS.find((kind) => kind === params.get('kind')) ??
    CATEGORY_KINDS[0]
  );
}

/** 분류 종류를 주소 쿼리에 쓴다. 기본인 직무면 `kind`를 지운다 */
export function withKind(
  params: URLSearchParams,
  kind: CategoryKind,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (kind === CATEGORY_KINDS[0]) next.delete('kind');
  else next.set('kind', kind);
  return next;
}
