/** 조직 이름. 상위 사슬이 있으면 이름 앞에 흐리게 붙인다: "서울대학교 › 공과대학 › 컴퓨터공학부" */
export function OrganizationName({
  name,
  ancestorNames,
}: {
  name: string;
  ancestorNames: string[];
}) {
  return (
    <span className="min-w-0 break-words">
      {ancestorNames.length > 0 && (
        <span className="text-muted-foreground">
          {ancestorNames.join(' › ')} ›{' '}
        </span>
      )}
      {name}
    </span>
  );
}
