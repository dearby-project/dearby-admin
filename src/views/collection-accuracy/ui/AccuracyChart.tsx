import { percent, type RunAccuracy } from '@/entities/collection';

const W = 640;
const H = 220;
const PAD = { left: 44, right: 16, top: 24, bottom: 32 };

/**
 * 실행마다의 일치율 선 그래프(SVG 직접 그리기, 차트 라이브러리 없음). 가로는 실행 순서(오래된 것부터), 세로는 0~100%.
 * 지침 판이 바뀐 실행에는 점선과 판 번호를 붙여 최적화 · 적용 전후가 보이게 한다.
 * 같은 값은 바로 아래 표에도 있어 그래프는 보조다(role="img"의 이름에 요약을 넣는다)
 */
export function AccuracyChart({ runs }: { runs: RunAccuracy[] }) {
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (index: number) =>
    PAD.left +
    (runs.length === 1 ? innerW / 2 : (innerW * index) / (runs.length - 1));
  const y = (value: number) => PAD.top + innerH * (1 - value);

  const points = runs.flatMap((run, index) =>
    run.accuracy === null
      ? []
      : [{ run, index, cx: x(index), cy: y(run.accuracy) }],
  );
  // 값이 없는 실행을 건너뛰면 선이 끊기게 이어진 덩어리마다 따로 그린다
  const segments: (typeof points)[] = [];
  points.forEach((point) => {
    const last = segments[segments.length - 1];
    if (last && last[last.length - 1].index === point.index - 1)
      last.push(point);
    else segments.push([point]);
  });

  const changes = runs.flatMap((run, index) => {
    const before = runs[index - 1];
    if (
      !before ||
      (before.commonVersion === run.commonVersion &&
        before.programVersion === run.programVersion)
    )
      return [];
    return [
      {
        index,
        label: [
          run.commonVersion !== null && `공통 ${run.commonVersion}판`,
          run.programVersion !== null && `시리즈 ${run.programVersion}판`,
        ]
          .filter(Boolean)
          .join(' · '),
      },
    ];
  });

  const first = runs[0];
  const last = runs[runs.length - 1];
  const at = (run: RunAccuracy) =>
    run.accuracy === null ? '없음' : percent(run.accuracy);
  const summary = `실행 ${runs.length}번의 일치율. ${first.runDate}에 ${at(first)}, ${last.runDate}에 ${at(last)}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={summary}
      className="h-auto w-full max-w-3xl"
    >
      {[0, 0.5, 1].map((tick) => (
        <g key={tick}>
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(tick)}
            y2={y(tick)}
            className="stroke-border"
          />
          <text
            x={PAD.left - 8}
            y={y(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-muted-foreground text-[11px]"
          >
            {tick * 100}%
          </text>
        </g>
      ))}
      {changes.map((change) => (
        <g key={change.index}>
          <line
            x1={x(change.index)}
            x2={x(change.index)}
            y1={PAD.top - 6}
            y2={PAD.top + innerH}
            strokeDasharray="4 3"
            className="stroke-muted-foreground"
          />
          <text
            x={x(change.index)}
            y={PAD.top - 10}
            textAnchor="middle"
            className="fill-muted-foreground text-[10px]"
          >
            {change.label}
          </text>
        </g>
      ))}
      {segments.map(
        (segment) =>
          segment.length > 1 && (
            <polyline
              key={segment[0].index}
              points={segment.map((p) => `${p.cx},${p.cy}`).join(' ')}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              className="stroke-mint-foreground"
            />
          ),
      )}
      {points.map((p) => (
        <circle
          key={p.run.runId}
          cx={p.cx}
          cy={p.cy}
          r={4}
          className="fill-mint-foreground"
        >
          <title>{`${p.run.runDate}: ${at(p.run)} (${p.run.correct}/${p.run.compared}칸)`}</title>
        </circle>
      ))}
      <text
        x={x(0)}
        y={H - 8}
        textAnchor={runs.length === 1 ? 'middle' : 'start'}
        className="fill-muted-foreground text-[11px]"
      >
        {first.runDate}
      </text>
      {runs.length > 1 && (
        <text
          x={x(runs.length - 1)}
          y={H - 8}
          textAnchor="end"
          className="fill-muted-foreground text-[11px]"
        >
          {last.runDate}
        </text>
      )}
    </svg>
  );
}
