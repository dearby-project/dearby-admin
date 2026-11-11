import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@dearby/design-system';
import { ProgramLogo, type Program } from '@/entities/program';
import { LoadError } from '@/shared/ui';
import type { PickedProgram } from '../model/useActivitiesPage';

/**
 * 프로그램 거르기: 버튼이 고른 프로그램(없으면 "모든 프로그램")을 보이고, 누르면 이름 찾기 목록이 뜬다.
 * 검색은 서버가 하므로 cmdk 거르기는 끈다. 고르면 버튼 옆에 "거르기 풀기"가 생긴다
 */
export function ProgramFilter({
  selected,
  onSelect,
  open,
  onOpenChange,
  query,
  onQuery,
  items,
  pending,
  error,
  onRetry,
}: {
  selected: PickedProgram | null;
  onSelect: (program: PickedProgram | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQuery: (query: string) => void;
  items: Program[];
  pending: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-label={`프로그램 거르기: ${selected?.name ?? '모든 프로그램'}`}
            className="max-w-64 justify-between gap-2 font-normal"
          >
            <span className="min-w-0 truncate">
              {selected?.name ?? '모든 프로그램'}
            </span>
            <Icon name="chevronDown" size={16} />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-0">
          <Command shouldFilter={false} className="max-h-80">
            <CommandInput
              autoFocus
              value={query}
              onValueChange={onQuery}
              placeholder="프로그램 이름"
              aria-label="거를 프로그램 찾기"
            />
            <CommandList aria-busy={pending || undefined}>
              {error ? (
                <LoadError message={error} onRetry={onRetry} />
              ) : (
                !pending && <CommandEmpty>찾는 프로그램이 없어요</CommandEmpty>
              )}
              <CommandGroup>
                {items.map((program) => (
                  <CommandItem
                    key={program.id}
                    value={program.id}
                    onSelect={() => {
                      onSelect({ id: program.id, name: program.name });
                      onOpenChange(false);
                    }}
                  >
                    <ProgramLogo program={program} />
                    <span className="min-w-0 flex-1 break-words">
                      {program.name}
                    </span>
                    {selected?.id === program.id && (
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
        </PopoverContent>
      </Popover>
      {selected && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`프로그램 거르기 풀기: ${selected.name}`}
          onClick={() => onSelect(null)}
        >
          풀기
        </Button>
      )}
    </div>
  );
}
