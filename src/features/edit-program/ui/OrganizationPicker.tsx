import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Text,
} from '@dearby/design-system';
import type { OrganizationSearchItem } from '@/entities/organization';
import { LoadError } from '@/shared/ui';
import type { PickedOrganization } from '../model/useProgramForm';

/** "서울대학교 › 공과대학"처럼 상위 이름을 앞에 붙인 이름 */
const fullName = (item: OrganizationSearchItem) =>
  [...(item.ancestorNames ?? []), item.name].join(' › ');

/**
 * 여는 조직 고르기: 버튼이 지금 고른 조직(없으면 "조직을 골라 주세요")을 보이고, 누르면 서버 이름 검색 목록이 펼쳐진다.
 * 후보는 확인된 조직이다(서버가 미확인 조직을 400으로 막는다). 검색은 서버가 하므로 cmdk 거르기는 끈다
 */
export function OrganizationPicker({
  id,
  labelId,
  selected,
  open,
  onOpenChange,
  query,
  onQuery,
  items,
  pending,
  searched,
  error,
  onRetry,
  onSelect,
}: {
  id: string;
  /** 칸 이름 글자(label)의 id: 버튼 이름에 고른 값을 함께 읽히려고 쓴다 */
  labelId: string;
  selected: PickedOrganization | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQuery: (query: string) => void;
  items: OrganizationSearchItem[];
  pending: boolean;
  searched: boolean;
  error: string | null;
  onRetry: () => void;
  onSelect: (organization: PickedOrganization) => void;
}) {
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
        onClick={() => onOpenChange(!open)}
      >
        <span className="min-w-0 truncate">
          {selected?.name ?? '조직을 골라 주세요'}
        </span>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
      </Button>
      {open && (
        <Command
          shouldFilter={false}
          className="max-h-72"
          onKeyDown={(event) => {
            // Esc는 목록만 접는다(시트는 EditSheet가 찾기 목록의 Esc를 걸러 닫히지 않는다)
            if (event.key !== 'Escape') return;
            onOpenChange(false);
            document.getElementById(id)?.focus();
          }}
        >
          <CommandInput
            autoFocus
            value={query}
            onValueChange={onQuery}
            placeholder="조직 이름"
            aria-label="여는 조직 찾기"
          />
          <CommandList aria-busy={pending || undefined}>
            {error ? (
              <LoadError message={error} onRetry={onRetry} />
            ) : query.trim() === '' ? (
              <Text variant="caption" tone="muted" className="px-4 py-3">
                이름을 넣으면 찾아요
              </Text>
            ) : (
              searched &&
              !pending && <CommandEmpty>찾는 조직이 없어요</CommandEmpty>
            )}
            <CommandGroup>
              {items.map((item) => (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  onSelect={() => {
                    onSelect({ id: item.id, name: item.name });
                    onOpenChange(false);
                    document.getElementById(id)?.focus();
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {fullName(item)}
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
      )}
    </div>
  );
}
