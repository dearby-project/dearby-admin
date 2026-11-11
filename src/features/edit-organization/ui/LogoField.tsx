import type { ComponentProps } from 'react';
import { Button, Text } from '@dearby/design-system';
import { LOGO_TYPES, OrganizationLogo } from '@/entities/organization';

/** 로고 칸: 미리 보기와 "파일 고르기" · "로고 지우기"(새 파일을 골랐으면 "고르기 취소"). 올리는 일은 저장할 때 한다 */
export function LogoField({
  id,
  url,
  thumbnail,
  inheriting,
  hasFile,
  clearable,
  error,
  onPick,
  onKeep,
  onClear,
}: {
  id: string;
  url: string | null;
  /** 로고가 없을 때 보일 썸네일 칸(종류 · 도메인 · 첫 글자 · 색) */
  thumbnail: Omit<ComponentProps<typeof OrganizationLogo>, 'logoUrl' | 'size'>;
  inheriting: boolean;
  hasFile: boolean;
  clearable: boolean;
  error: string | null;
  onPick: (file: File | undefined) => void;
  onKeep: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <OrganizationLogo {...thumbnail} logoUrl={url} size="lg" />
        <div className="flex flex-wrap gap-2">
          <input
            id={id}
            type="file"
            accept={LOGO_TYPES.join(',')}
            className="peer sr-only"
            onChange={(event) => {
              onPick(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <Button asChild variant="outline" size="sm">
            <label
              htmlFor={id}
              className="cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
            >
              파일 고르기
            </label>
          </Button>
          {hasFile ? (
            <Button type="button" variant="outline" size="sm" onClick={onKeep}>
              고르기 취소
            </Button>
          ) : (
            clearable &&
            !inheriting && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={onClear}
              >
                로고 지우기
              </Button>
            )
          )}
        </div>
      </div>
      {inheriting && (
        <Text variant="caption" tone="muted" className="px-4">
          상위 조직의 로고를 이어 쓰고 있어요
        </Text>
      )}
      {error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-4"
        >
          {error}
        </Text>
      )}
    </div>
  );
}
