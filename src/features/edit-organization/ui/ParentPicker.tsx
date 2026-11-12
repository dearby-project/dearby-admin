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
import {
  OrganizationName,
  type OrganizationChoice,
  type OrganizationPage,
} from '@/entities/organization';
import { LoadError } from '@/shared/ui';

/**
 * 상위 조직 고르기: 버튼이 지금 고른 조직(없으면 "없음")을 보이고, 누르면 이름으로 찾는 목록이 펼쳐진다.
 * 후보는 확인된 조직을 서버에서 이름으로 찾는다(입력을 잠깐 멈추면 검색, 비우면 이름 순 앞쪽). 자기 자신은 뺀다(하위 조직은 알 수 없어 서버가 400으로 막고 그 안내를 보인다)
 */
export function ParentPicker({
  id,
  labelId,
  selected,
  search,
  onSearch,
  results,
  pending,
  error,
  excludeId,
  onSelect,
  onRetry,
}: {
  id: string;
  /** 칸 이름 글자(label)의 id: 버튼 이름에 고른 값을 함께 읽히려고 쓴다 */
  labelId: string;
  selected: OrganizationChoice | null;
  /** 입력한 검색어와 그 변경 */
  search: string;
  onSearch: (value: string) => void;
  results: OrganizationPage | undefined;
  pending: boolean;
  error: string | null;
  excludeId?: string;
  onSelect: (organization: OrganizationChoice | null) => void;
  onRetry: () => void;
}) {
  const [open, setOpen] = useState(false);
  const choose = (organization: OrganizationChoice | null) => {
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
        {selected ? (
          <OrganizationName
            name={selected.name}
            ancestorNames={selected.ancestorNames}
            isBusinessGroup={selected.isBusinessGroup}
            truncate
          />
        ) : (
          <span className="min-w-0 truncate">없음 (최상위 조직)</span>
        )}
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
      </Button>
      {open &&
        (pending ? (
          <Skeleton className="h-44 w-full" />
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <Command
            shouldFilter={false}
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
              value={search}
              onValueChange={onSearch}
              maxLength={100}
            />
            <CommandList>
              {!pending && results?.items.length === 0 && (
                <CommandEmpty>찾는 조직이 없어요</CommandEmpty>
              )}
              <CommandGroup>
                <CommandItem value="none" onSelect={() => choose(null)}>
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
                {results?.items
                  .filter((item) => item.id !== excludeId)
                  .map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => choose(item)}
                    >
                      <span className="min-w-0 flex-1">
                        <OrganizationName
                          name={item.name}
                          ancestorNames={item.ancestorNames}
                          isBusinessGroup={item.isBusinessGroup}
                          region={item.region}
                        />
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
      {open && results && results.totalCount > results.items.length && (
        <Text variant="caption" tone="muted" className="px-4">
          {results.totalCount}개 가운데 {results.items.length}개를 보여요.
          이름을 더 입력하면 좁혀져요
        </Text>
      )}
    </div>
  );
}
