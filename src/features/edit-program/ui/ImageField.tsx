import { Button, cn, Text } from '@dearby/design-system';
import { IMAGE_TYPES } from '@/entities/program';

/** 커버 · 로고 칸: 미리 보기와 "파일 고르기" · "지우기"(새 파일을 골랐으면 "고르기 취소", 지우기를 골랐으면 "되돌리기"). 올리는 일은 저장할 때 한다 */
export function ImageField({
  id,
  shape,
  url,
  hasFile,
  cleared,
  error,
  onPick,
  onKeep,
  onClear,
}: {
  id: string;
  /** 커버는 가로로 긴 칸, 로고는 정사각 칸 */
  shape: 'cover' | 'logo';
  url: string | null;
  hasFile: boolean;
  /** 저장된 그림을 지우기로 골랐는지(되돌릴 수 있다) */
  cleared: boolean;
  error: string | null;
  onPick: (file: File | undefined) => void;
  onKeep: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'flex flex-wrap gap-3',
          shape === 'cover' ? 'flex-col' : 'items-center',
        )}
      >
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- 미리 보기(blob 주소)와 저장소 주소라 Next 이미지 최적화를 거치지 않는다
          <img
            src={url}
            alt=""
            className={cn(
              'shrink-0 rounded-md border border-border object-cover',
              shape === 'cover' ? 'aspect-[1200/630] w-full' : 'size-16',
            )}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <input
            id={id}
            type="file"
            accept={IMAGE_TYPES.join(',')}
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
          {hasFile || cleared ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onKeep();
                // 누른 버튼이 사라지므로 초점을 파일 고르기로 옮긴다
                document.getElementById(id)?.focus();
              }}
            >
              {hasFile ? '고르기 취소' : '되돌리기'}
            </Button>
          ) : (
            url && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => {
                  onClear();
                  document.getElementById(id)?.focus();
                }}
              >
                지우기
              </Button>
            )
          )}
        </div>
      </div>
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
