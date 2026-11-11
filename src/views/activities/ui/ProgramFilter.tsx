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
  Skeleton,
} from '@dearby/design-system';
import { ProgramLogo, type Program } from '@/entities/program';
import { LoadError } from '@/shared/ui';
import type { PickedProgram } from '../model/useActivitiesPage';

/** 프로그램 거르기 버튼의 id(거르기를 풀어 누른 버튼이 사라질 때 초점을 이리로 옮긴다) */
export const PROGRAM_FILTER_ID = 'program-filter';

/**
 * 프로그램 거르기: 버튼이 고른 프로그램(없으면 "모든 프로그램")을 보이고, 누르면 이름 찾기 목록이 뜬다.
 * 검색은 서버가 하므로 cmdk 거르기는 끈다. 목록 맨 위 "모든 프로그램"이 거르기 풀기다(닫히면 초점이 버튼으로 돌아온다)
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
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={PROGRAM_FILTER_ID}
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
            maxLength={100}
          />
          <CommandList aria-busy={pending || undefined}>
            {error ? (
              <LoadError message={error} onRetry={onRetry} />
            ) : pending && items.length === 0 ? (
              <div className="flex flex-col gap-2 p-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              !pending && <CommandEmpty>찾는 프로그램이 없어요</CommandEmpty>
            )}
            <CommandGroup>
              {selected && query.trim() === '' && (
                <CommandItem
                  value="__all__"
                  onSelect={() => {
                    onSelect(null);
                    onOpenChange(false);
                  }}
                >
                  모든 프로그램
                </CommandItem>
              )}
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
  );
}
