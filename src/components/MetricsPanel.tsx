import type { MetricsResult } from '../engine';
import { getPidColor } from '../utils/colors';

interface MetricsPanelProps {
  metrics: MetricsResult | null;
  pidOrder: string[];
}

export function MetricsPanel({ metrics, pidOrder }: MetricsPanelProps) {
  if (!metrics) {
    return null;
  }

  const kpis = [
    {
      label: 'Avg Turnaround (TAT)',
      value: metrics.avgTurnaroundTime.toFixed(2),
      unit: 'ticks',
    },
    {
      label: 'Avg Waiting (WT)',
      value: metrics.avgWaitingTime.toFixed(2),
      unit: 'ticks',
    },
    {
      label: 'Avg Response (RT)',
      value: metrics.avgResponseTime.toFixed(2),
      unit: 'ticks',
    },
    {
      label: 'CPU Utilization',
      value: metrics.cpuUtilization.toFixed(1),
      unit: '%',
    },
    {
      label: 'Throughput',
      value: metrics.throughput.toFixed(3),
      unit: 'proc/t',
    },
    {
      label: 'Context Switches',
      value: String(metrics.contextSwitchCount),
      unit: 'events',
    },
  ];

  return (
    <section className="rounded-md border border-border bg-panel p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
          Performance Telemetry &amp; Per-Process Metrics
        </h2>
        <span className="font-mono text-xs tabular-nums text-text-muted">
          Total Horizon: {metrics.totalTicks} ticks
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded border border-border bg-elevated px-3 py-2.5"
          >
            <div className="text-[11px] text-text-secondary truncate">
              {kpi.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-xl font-semibold text-text-primary">
                {kpi.value}
              </span>
              <span className="text-[11px] text-text-muted">{kpi.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Per-Process Table */}
      <div className="overflow-x-auto rounded border border-border bg-canvas">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
              <th className="px-3 py-2">PID</th>
              <th className="px-3 py-2">Arrival (AT)</th>
              <th className="px-3 py-2">Completion (CT)</th>
              <th className="px-3 py-2">Turnaround (TAT)</th>
              <th className="px-3 py-2">Waiting (WT)</th>
              <th className="px-3 py-2">Response (RT)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono text-xs tabular-nums">
            {metrics.perProcess.map((pm) => {
              const color = getPidColor(pm.pid, pidOrder);
              return (
                <tr key={pm.pid} className="hover:bg-elevated/40">
                  <td className="px-3 py-2">
                    <span
                      style={{ backgroundColor: color.bg, color: color.text }}
                      className="inline-block px-2 py-0.5 rounded-xs font-semibold"
                    >
                      {pm.pid}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-text-secondary">
                    {pm.arrivalTime}
                  </td>
                  <td className="px-3 py-2 text-text-primary">
                    {pm.completionTime}
                  </td>
                  <td className="px-3 py-2 text-text-primary">
                    {pm.turnaroundTime}
                  </td>
                  <td className="px-3 py-2 text-state-blocked">
                    {pm.waitingTime}
                  </td>
                  <td className="px-3 py-2 text-state-ready">
                    {pm.responseTime}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
