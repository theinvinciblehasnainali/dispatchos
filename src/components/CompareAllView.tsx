import { useMemo } from 'react';
import {
  runSimulation,
  type ProcessInput,
  type SchedulingAlgorithm,
  type SimConfig,
  type SimulationResult,
} from '../engine';
import { getPidColor } from '../utils/colors';
import { ALGORITHM_SHORT_LABELS } from '../utils/presets';

interface CompareAllViewProps {
  processes: ProcessInput[];
  baseConfig: SimConfig;
  pidOrder: string[];
  onSelectAlgorithm: (alg: SchedulingAlgorithm) => void;
}

const ALL_ALGORITHMS: SchedulingAlgorithm[] = [
  'FCFS',
  'SJF',
  'SRTF',
  'PRIORITY_NP',
  'PRIORITY_P',
  'RR',
];

export function CompareAllView({
  processes,
  baseConfig,
  pidOrder,
  onSelectAlgorithm,
}: CompareAllViewProps) {
  const results = useMemo(() => {
    const entries: Array<{
      algorithm: SchedulingAlgorithm;
      result: SimulationResult;
    }> = [];

    for (const algorithm of ALL_ALGORITHMS) {
      const result = runSimulation(processes, { ...baseConfig, algorithm });
      entries.push({ algorithm, result });
    }
    return entries;
  }, [processes, baseConfig]);

  const bestWt = Math.min(...results.map((r) => r.result.metrics.avgWaitingTime));
  const bestTat = Math.min(
    ...results.map((r) => r.result.metrics.avgTurnaroundTime),
  );
  const bestRt = Math.min(
    ...results.map((r) => r.result.metrics.avgResponseTime),
  );
  const bestCpu = Math.max(
    ...results.map((r) => r.result.metrics.cpuUtilization),
  );

  return (
    <section className="space-y-4">
      <div className="rounded-md border border-border bg-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
              Compare All Algorithms — Side-by-Side Benchmark
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">
              Same workload run across all 6 policies (RR q={baseConfig.quantum},
              CS={baseConfig.contextSwitchTicks}t, Aging=
              {baseConfig.agingEnabled ? `${baseConfig.agingThreshold}t` : 'OFF'}
              ). Click any row to inspect its step-by-step trace.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded border border-border bg-canvas">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-elevated text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                <th className="px-3 py-2">Algorithm</th>
                <th className="px-3 py-2">Avg TAT</th>
                <th className="px-3 py-2">Avg WT</th>
                <th className="px-3 py-2">Avg RT</th>
                <th className="px-3 py-2">CPU Util</th>
                <th className="px-3 py-2">CS Count</th>
                <th className="px-3 py-2">Total Ticks</th>
                <th className="px-3 py-2 min-w-[200px]">Timeline Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-xs tabular-nums">
              {results.map(({ algorithm, result }) => {
                const m = result.metrics;
                const isActive = algorithm === baseConfig.algorithm;
                return (
                  <tr
                    key={algorithm}
                    onClick={() => onSelectAlgorithm(algorithm)}
                    className={`cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-elevated/80'
                        : 'hover:bg-elevated/40'
                    }`}
                  >
                    <td className="px-3 py-2.5 font-sans font-medium text-text-primary">
                      <div className="flex items-center gap-2">
                        <span>{ALGORITHM_SHORT_LABELS[algorithm]}</span>
                        {isActive && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-xs border border-state-ready/40 text-state-ready">
                            ACTIVE
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-3 py-2.5 ${
                        Math.abs(m.avgTurnaroundTime - bestTat) < 1e-6
                          ? 'text-state-running font-semibold'
                          : 'text-text-primary'
                      }`}
                    >
                      {m.avgTurnaroundTime.toFixed(2)}
                    </td>
                    <td
                      className={`px-3 py-2.5 ${
                        Math.abs(m.avgWaitingTime - bestWt) < 1e-6
                          ? 'text-state-running font-semibold'
                          : 'text-text-primary'
                      }`}
                    >
                      {m.avgWaitingTime.toFixed(2)}
                    </td>
                    <td
                      className={`px-3 py-2.5 ${
                        Math.abs(m.avgResponseTime - bestRt) < 1e-6
                          ? 'text-state-running font-semibold'
                          : 'text-text-primary'
                      }`}
                    >
                      {m.avgResponseTime.toFixed(2)}
                    </td>
                    <td
                      className={`px-3 py-2.5 ${
                        Math.abs(m.cpuUtilization - bestCpu) < 1e-6
                          ? 'text-state-ready font-semibold'
                          : 'text-text-secondary'
                      }`}
                    >
                      {m.cpuUtilization.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {m.contextSwitchCount}
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {m.totalTicks}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="h-4 w-full rounded-xs border border-border bg-panel flex overflow-hidden">
                        {result.ganttSlices.map((slice, idx) => {
                          const widthPct =
                            ((slice.endTick - slice.startTick) / m.totalTicks) *
                            100;
                          if (slice.type === 'EXEC' && slice.pid) {
                            const color = getPidColor(slice.pid, pidOrder);
                            return (
                              <div
                                key={idx}
                                style={{
                                  width: `${widthPct}%`,
                                  backgroundColor: color.bg,
                                }}
                                title={`${slice.pid} [${slice.startTick},${slice.endTick})`}
                              />
                            );
                          }
                          if (slice.type === 'CONTEXT_SWITCH') {
                            return (
                              <div
                                key={idx}
                                style={{ width: `${widthPct}%` }}
                                className="bg-hatch-cs"
                              />
                            );
                          }
                          return (
                            <div
                              key={idx}
                              style={{ width: `${widthPct}%` }}
                              className="bg-hatch-idle"
                            />
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
