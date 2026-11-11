import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
  cn,
  Icon,
} from '@dearby/design-system';

/** 조직 로고. 로고가 없거나 불러오지 못하면 첫 글자 대신 조직 아이콘을 그린다(종류 칸이 생기면 종류 아이콘으로) */
export function OrganizationLogo({
  logoUrl,
  size = 'md',
  className,
}: {
  logoUrl: string | null;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const logoSize = size === 'lg' ? 32 : 20;
  return (
    <AvatarRoot
      className={cn(
        size === 'lg' ? 'size-16' : 'size-10',
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted',
        className,
      )}
    >
      {logoUrl && (
        <AvatarImage src={logoUrl} alt="" className="size-full object-cover" />
      )}
      <AvatarFallback className="flex size-full items-center justify-center text-muted-foreground">
        <Icon name="group" size={logoSize} />
      </AvatarFallback>
    </AvatarRoot>
  );
}
