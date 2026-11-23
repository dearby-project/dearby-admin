import type {
  CollectionSettings,
  CollectionSettingsInput,
} from '@/entities/collection';

/** 서버 한도(docs/api/collection.md "설정"): 주기 1~90일, 출처 https 500자 10개까지 */
export const INTERVAL_MIN = 1;
export const INTERVAL_MAX = 90;
export const SOURCE_URL_MAX = 10;
export const SOURCE_URL_LENGTH = 500;

/** 화면에서 고치는 값: 출처는 한 줄에 하나인 글, 주기는 입력 중인 글 */
export type SettingsDraft = {
  enabled: boolean;
  interval: string;
  sources: string;
  autoPublish: boolean;
};

export const toDraft = (settings: CollectionSettings): SettingsDraft => ({
  enabled: settings.enabled,
  interval: String(settings.intervalDays),
  sources: settings.sourceUrls.join('\n'),
  autoPublish: settings.autoPublish,
});

/** 줄마다 앞뒤 공백을 걷고 빈 줄 · 같은 주소를 뺀 출처 목록 */
export const sourceLines = (sources: string) => [
  ...new Set(
    sources
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== ''),
  ),
];

/** 값이 서버 규칙에 맞는지(칸마다 문제 한 줄, 없으면 null) */
export function settingsProblems(draft: SettingsDraft) {
  const days = Number(draft.interval);
  const urls = sourceLines(draft.sources);
  return {
    interval:
      draft.interval.trim() !== '' &&
      Number.isInteger(days) &&
      days >= INTERVAL_MIN &&
      days <= INTERVAL_MAX
        ? null
        : `주기는 ${INTERVAL_MIN}일부터 ${INTERVAL_MAX}일까지 정수로 적어 주세요`,
    sources:
      urls.length > SOURCE_URL_MAX
        ? `출처는 ${SOURCE_URL_MAX}개까지예요`
        : urls.some((url) => !isHttps(url))
          ? '출처는 https로 시작하는 주소만 쓸 수 있어요'
          : urls.some((url) => url.length > SOURCE_URL_LENGTH)
            ? `주소는 ${SOURCE_URL_LENGTH}자까지예요`
            : null,
  };
}

function isHttps(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export const toInput = (draft: SettingsDraft): CollectionSettingsInput => ({
  enabled: draft.enabled,
  intervalDays: Number(draft.interval),
  sourceUrls: sourceLines(draft.sources),
  autoPublish: draft.autoPublish,
});
