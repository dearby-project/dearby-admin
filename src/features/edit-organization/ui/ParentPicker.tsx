import { useState } from 'react';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Skeleton,
  Text,
} from '@dearby/design-system';
import type { OrganizationSummary } from '@/entities/organization';
import { LoadError } from '@/shared/ui';

// 이름에 넣은 글자가 들어 있으면(대소문자 무시) 남긴다. cmdk 기본 거르기(흩어진 글자 맞춤)는 엉뚱한 조직까지 남긴다
const containsName = (_value: string, search: string, keywords?: string[]) =>
  keywords?.some((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  )
    ? 1
    : 0;

/**
 * 상위 조직 고르기: 버튼이 지금 고른 조직(없으면 "없음")을 보이고, 누르면 이름으로 찾는 목록이 펼쳐진다.
 * 후보는 확인된 조직이다. 자기 자신은 뺀다(하위 조직은 알 수 없어 서버가 400으로 막고 그 안내를 보인다)
 */
export function ParentPicker({
  id,
  labelId,
  selected,
  items,
  truncated,
  pending,
  error,
  excludeId,
  onSelect,
  onRetry,
}: {
  id: string;
  /** 칸 이름 글자(label)의 id: 버튼 이름에 고른 값을 함께 읽히려고 쓴다 */
  labelId: string;
  selected: OrganizationSummary | null;
  items: OrganizationSummary[] | undefined;
  truncated: boolean;
  pending: boolean;
  error: string | null;
  excludeId?: string;
  onSelect: (organization: OrganizationSummary | null) => void;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState(false);
  const choose = (organization: OrganizationSummary | null) => {
    onSelect(organization);
    setOpen(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <Button
        id={id}
        type="button"
        variant="outline"
        size="lg"
        block
        aria-labelledby={`${labelId} ${id}`}
        aria-expanded={open}
        className="justify-between font-normal"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0 truncate">
          {selected?.name ?? '없음 (최상위 조직)'}
        </span>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
      </Button>
      {open &&
        (pending ? (
          <Skeleton className="h-44 w-full" />
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <Command
            filter={containsName}
            className="max-h-72"
            onKeyDown={(event) => {
              // Esc는 목록만 접는다(시트 전체가 닫혀 입력을 잃지 않게)
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              setOpen(false);
            }}
          >
            <CommandInput
              autoFocus
              placeholder="상위 조직 이름"
              aria-label="상위 조직 찾기"
            />
            <CommandList>
              <CommandEmpty>찾는 조직이 없어요</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="none"
                  keywords={['없음 최상위']}
                  onSelect={() => choose(null)}
                >
                  <span className="min-w-0 flex-1 truncate">
                    없음 (최상위 조직)
                  </span>
                  {selected === null && (
                    <>
                      <Icon name="check" size={16} />
                      <span className="sr-only">(고름)</span>
                    </>
                  )}
                </CommandItem>
                {items
                  ?.filter((item) => item.id !== excludeId)
                  .map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      keywords={[item.name]}
                      onSelect={() => choose(item)}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {item.name}
                      </span>
                      {selected?.id === item.id && (
                        <>
                          <Icon name="check" size={16} />
                          <span className="sr-only">(고름)</span>
                        </>
                      )}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        ))}
      {truncated && (
        <Text variant="caption" tone="muted" className="px-4">
          조직이 많아 앞의 1000개까지만 불러왔어요
        </Text>
      )}
    </div>
  );
}
