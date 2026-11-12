import { ALL, CATEGORIES, type Category } from './categories';

// 주소 쿼리가 화면 상태의 원본이다: 갈래(`kind` · `schoolCategory`, API 이름 그대로) · 펼친 조직(`open`) · 최상위 목록의 쪽(`page`)

/** 주소 쿼리 `schoolCategory` · `kind`(API 이름 그대로)에서 갈래를 찾는다. 없거나 모르는 값이면 전체 */
export function categoryOf(params: URLSearchParams): Category {
  const byId = (key: string, depth: 0 | 1) =>
    CATEGORIES.find(
      (category) => category.depth === depth && category.id === params.get(key),
    );
  return byId('schoolCategory', 1) ?? byId('kind', 0) ?? ALL;
}

/** 갈래를 주소 쿼리에 쓴다(둘 중 하나만, 전체는 둘 다 지운다). 갈래가 바뀌면 펼친 조직과 쪽은 비운다 */
export function withCategory(
  params: URLSearchParams,
  category: Category,
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete('kind');
  next.delete('schoolCategory');
  next.delete('open');
  next.delete('page');
  if (category !== ALL)
    next.set(category.depth === 1 ? 'schoolCategory' : 'kind', category.id);
  return next;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 주소 쿼리 `open`(되풀이: `open=a&open=b`)에서 펼친 조직을 읽는다. UUID 모양만 받고 중복은 하나로 */
export function openedOf(params: URLSearchParams): string[] {
  return [...new Set(params.getAll('open').filter((id) => UUID.test(id)))];
}

/** 펼친 조직을 주소 쿼리에 쓴다. 비면 `open`을 지운다 */
export function withOpened(
  params: URLSearchParams,
  ids: string[],
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete('open');
  for (const id of ids) next.append('open', id);
  return next;
}

/** 주소로 받는 쪽 번호의 상한(50개씩 50만 곳): 터무니없는 값은 첫 쪽으로 본다 */
const PAGE_MAX = 10_000;

/** 주소 쿼리 `page`(1부터, 없으면 1쪽)에서 최상위 목록의 쪽(0부터)을 읽는다 */
export function pageOf(params: URLSearchParams): number {
  const page = Number(params.get('page'));
  return Number.isSafeInteger(page) && page > 1 && page <= PAGE_MAX
    ? page - 1
    : 0;
}

/** 쪽(0부터)을 주소 쿼리에 쓴다. 첫 쪽이면 `page`를 지운다 */
export function withPage(
  params: URLSearchParams,
  page: number,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (page <= 0) next.delete('page');
  else next.set('page', String(page + 1));
  return next;
}
