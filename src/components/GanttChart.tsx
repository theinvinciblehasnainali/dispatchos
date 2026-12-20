import type { GanttSlice } from '../engine';
import { getPidColor } from '../utils/colors';

interface GanttChartProps {
  slices: GanttSlice[];
  totalTicks: number;
  currentTick: number;
  pidOrder: string[];
  onSelectTick: (tick: number) => void;
}

export function GanttChart({
  slices,
  totalTicks,
  currentTick,
  pidOrder,
  onSelectTick,
}: GanttChartProps) {
  if (totalTicks === 0 || slices.length === 0) {
    return (
      <section className="rounded-md border border-border bg-panel p-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
          CPU Execution Gantt Chart
        </h2>
        <p className="mt-3 text-xs text-text-muted">
          No simulation timeline available.
        </p>
      </section>
    );
  }

  // Determine ruler tick step to avoid crowding on longer traces
  const step = totalTicks > 45 ? 5 : totalTicks > 25 ? 2 : 1;
  const ticks: number[] = [];
  for (let t = 0; t <= totalTicks; t += step) {
    ticks.push(t);
  }
  if (ticks[ticks.length - 1] !== totalTicks) {
    ticks.push(totalTicks);
  }

  const playheadPercent = Math.min(100, (currentTick / totalTicks) * 100);

  return (
    <section className="rounded-md border border-border bg-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
          CPU Execution Gantt Chart
        </h2>
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-xs bg-state-running" />
            <span>EXEC</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-xs border border-state-cs/60 bg-hatch-cs" />
            <span>CONTEXT_SWITCH</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-xs border border-border bg-hatch-idle" />
            <span>IDLE</span>
          </span>
        </div>
      </div>

      {/* Timeline Track */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px]">
          <div className="relative h-12 rounded border border-border bg-canvas flex overflow-hidden">
            {slices.map((slice, idx) => {
              const duration = slice.endTick - slice.startTick;
              const widthPct = (duration / totalTicks) * 100;

              if (slice.type === 'EXEC' && slice.pid) {
                const color = getPidColor(slice.pid, pidOrder);
                return (
                  <button
                    key={`${slice.pid}-${slice.startTick}-${idx}`}
                    type="button"
                    onClick={() => onSelectTick(slice.startTick)}
                    title={`EXEC ${slice.pid} | [${slice.startTick}, ${slice.endTick}) (${duration}t)`}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: color.bg,
                      color: color.text,
                    }}
                    className="h-full border-r border-canvas/60 flex items-center justify-center font-mono text-[11px] font-semibold tabular-nums hover:brightness-110 transition-all cursor-pointer overflow-hidden px-0.5"
                  >
                    <span className="truncate">{slice.pid}</span>
                  </button>
                );
              }

              if (slice.type === 'CONTEXT_SWITCH') {
                return (
                  <button
                    key={`cs-${slice.startTick}-${idx}`}
                    type="button"
                    onClick={() => onSelectTick(slice.startTick)}
                    title={`CONTEXT_SWITCH | [${slice.startTick}, ${slice.endTick}) (${duration}t)`}
                    style={{ width: `${widthPct}%` }}
                    className="h-full border-r border-canvas/60 bg-hatch-cs flex items-center justify-center font-mono text-[10px] font-semibold text-state-cs cursor-pointer overflow-hidden"
                  >
                    {duration >= 1 && widthPct > 2.5 ? 'CS' : ''}
                  </button>
                );
              }

              return (
                <button
                  key={`idle-${slice.startTick}-${idx}`}
                  type="button"
                  onClick={() => onSelectTick(slice.startTick)}
                  title={`IDLE | [${slice.startTick}, ${slice.endTick}) (${duration}t)`}
                  style={{ width: `${widthPct}%` }}
                  className="h-full border-r border-canvas/60 bg-hatch-idle flex items-center justify-center font-mono text-[10px] text-text-muted cursor-pointer overflow-hidden"
                >
                  {widthPct > 4 ? 'IDLE' : ''}
                </button>
              );
            })}

            {/* Playhead Cursor */}
            <div
              style={{ left: `${playheadPercent}%` }}
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-text-primary z-10"
            />
          </div>

          {/* Tick Ruler */}
          <div className="relative h-5 mt-1 font-mono text-[10px] tabular-nums text-text-muted">
            {ticks.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onSelectTick(t)}
                style={{ left: `${(t / totalTicks) * 100}%` }}
                className="absolute -translate-x-1/2 hover:text-text-primary cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
