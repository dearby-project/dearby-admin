import type {
  DesignationKind,
  IdentifierSource,
  Organization,
  OrganizationInput,
  OrganizationKind,
  SchoolEstablishment,
  SchoolKind,
  SchoolUnit,
} from '@/entities/organization';

// 종류 · 학교 세부 · 홈페이지 · 주소 · 좌표 · 식별 번호 · 연도별 표시 칸의 폼 값(문자열)과 서버 본문 사이의 변환.
// 서버 PUT은 이 칸들이 빠지면 그대로 두고 null이면 비우므로(identifiers · designations는 빈 목록도 모두 지움),
// 처음 값과 달라진 칸만 보낸다. 화면(ui)은 그리기만 하고 변환 · 비교 · 검사는 여기서 한다

export type IdentifierRow = { source: IdentifierSource | ''; value: string };
export type DesignationRow = {
  kind: DesignationKind | '';
  year: string;
  sourceUrl: string;
};

/** 학교 의학 계열은 모름 · 있음 · 없음 셋이다(모름을 없음으로 저장하지 않으려고 체크 칸으로 받지 않는다) */
export type MedicalChoice = '' | 'yes' | 'no';

export type DetailDraft = {
  kind: OrganizationKind | '';
  schoolUnit: SchoolUnit | '';
  schoolKind: SchoolKind | '';
  establishment: SchoolEstablishment | '';
  medical: MedicalChoice;
  homepageDomain: string;
  road: string;
  lot: string;
  latitude: string;
  longitude: string;
  identifiers: IdentifierRow[];
  designations: DesignationRow[];
};

export const EMPTY_DETAIL: DetailDraft = {
  kind: '',
  schoolUnit: '',
  schoolKind: '',
  establishment: '',
  medical: '',
  homepageDomain: '',
  road: '',
  lot: '',
  latitude: '',
  longitude: '',
  identifiers: [],
  designations: [],
};

/** 학교 본체(또는 단위를 모르는 학교)만 세부 종류 · 설립 · 의학 계열을 가진다 */
export const isInstitution = (unit: SchoolUnit | '') =>
  unit === '' || unit === 'INSTITUTION';

/** 처음 값(조직 상세)에서 폼 값을 만든다. 만들기는 빈 값 */
export function draftOf(organization?: Organization): DetailDraft {
  if (!organization) return EMPTY_DETAIL;
  const { school, address, coordinates } = organization;
  return {
    kind: organization.kind ?? '',
    schoolUnit: school?.unit ?? '',
    schoolKind: school?.kind ?? '',
    establishment: school?.establishment ?? '',
    medical:
      school?.hasMedicalSchool == null
        ? ''
        : school.hasMedicalSchool
          ? 'yes'
          : 'no',
    homepageDomain: organization.homepageDomain ?? '',
    road: address?.road ?? '',
    lot: address?.lot ?? '',
    latitude: coordinates ? String(coordinates.latitude) : '',
    longitude: coordinates ? String(coordinates.longitude) : '',
    identifiers: organization.identifiers.map(({ source, value }) => ({
      source,
      value,
    })),
    designations: organization.designations.map((item) => ({
      kind: item.kind,
      year: String(item.year),
      sourceUrl: item.sourceUrl ?? '',
    })),
  };
}

/** 소문자 호스트 이름으로 정리한다(스킴 · 경로 · 대문자 제거, 한글 도메인은 퓨니코드). 읽지 못하면 그대로 두어 서버 안내를 받는다 */
export function normalizeDomain(raw: string) {
  const value = raw.trim();
  if (value === '') return null;
  try {
    return new URL(
      /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `http://${value}`,
    ).hostname;
  } catch {
    return value.toLowerCase();
  }
}

const trimmed = (value: string) => value.trim() || null;

/** 서버에 보낼 모양의 값. 같은지 견줄 때도 이 모양끼리 견준다 */
function normalize(draft: DetailDraft) {
  const isSchool = draft.kind === 'SCHOOL';
  const institution = isInstitution(draft.schoolUnit);
  const school = {
    kind: institution ? draft.schoolKind || null : null,
    establishment: institution ? draft.establishment || null : null,
    hasMedicalSchool: institution
      ? draft.medical === ''
        ? null
        : draft.medical === 'yes'
      : null,
    unit: draft.schoolUnit || null,
  };
  const road = trimmed(draft.road);
  const lot = trimmed(draft.lot);
  const latitude = trimmed(draft.latitude);
  const longitude = trimmed(draft.longitude);
  return {
    kind: draft.kind || null,
    school:
      isSchool && Object.values(school).some((value) => value !== null)
        ? school
        : null,
    homepageDomain: normalizeDomain(draft.homepageDomain),
    address: road || lot ? { road, lot } : null,
    coordinates:
      latitude !== null && longitude !== null
        ? { latitude: Number(latitude), longitude: Number(longitude) }
        : null,
    identifiers: draft.identifiers
      .filter((row) => row.source !== '' && row.value.trim() !== '')
      .map((row) => ({
        source: row.source as IdentifierSource,
        value: row.value.trim(),
      }))
      .sort((a, b) => a.source.localeCompare(b.source)),
    designations: draft.designations
      .filter((row) => row.kind !== '' && row.year.trim() !== '')
      .map((row) => ({
        kind: row.kind as DesignationKind,
        year: Number(row.year),
        sourceUrl: trimmed(row.sourceUrl),
      }))
      .sort((a, b) => b.year - a.year || a.kind.localeCompare(b.kind)),
  };
}

type Detail = ReturnType<typeof normalize>;
type DetailBody = Pick<
  OrganizationInput,
  | 'kind'
  | 'school'
  | 'homepageDomain'
  | 'address'
  | 'coordinates'
  | 'identifiers'
  | 'designations'
>;

/**
 * 처음 값(initial)과 달라진 칸만 본문에 담는다. 건드리지 않은 칸은 빠져 서버가 그대로 둔다.
 * 비운 칸은 null(목록은 빈 목록)이라 서버가 지운다. 종류를 학교 밖으로 바꾸면 학교 세부는 null로 지운다
 */
export function detailChanges(
  draft: DetailDraft,
  initial: DetailDraft,
): DetailBody {
  const now = normalize(draft);
  const before = normalize(initial);
  const body: DetailBody = {};
  const keys = Object.keys(now) as (keyof Detail)[];
  for (const key of keys)
    if (JSON.stringify(now[key]) !== JSON.stringify(before[key]))
      Object.assign(body, { [key]: now[key] });
  return body;
}

/** 저장 전에 막을 입력 오류(없으면 null). 범위 · 형식 검사는 서버 안내를 그대로 보인다 */
export function detailProblem(draft: DetailDraft): string | null {
  const lat = draft.latitude.trim();
  const lng = draft.longitude.trim();
  if ((lat === '') !== (lng === '')) return '위도와 경도를 함께 입력해 주세요';
  if (lat !== '' && (Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))))
    return '좌표는 숫자로 입력해 주세요';
  if (
    draft.identifiers.some(
      (row) => (row.source === '') !== (row.value.trim() === ''),
    )
  )
    return '식별 번호는 출처와 값을 모두 입력해 주세요';
  for (const row of draft.designations) {
    const year = row.year.trim();
    if ((row.kind === '') !== (year === ''))
      return '연도별 표시는 종류와 연도를 모두 입력해 주세요';
    if (year !== '' && !/^\d{4}$/.test(year))
      return '연도는 네 자리 숫자로 입력해 주세요';
  }
  return null;
}
