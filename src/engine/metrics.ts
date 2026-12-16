import { comparePids } from './algorithms';
import type {
  GanttSlice,
  MetricsResult,
  Process,
  ProcessMetrics,
} from './types';

export function computeMetrics(
  processes: Record<string, Process>,
  ganttSlices: GanttSlice[],
  totalTicks: number,
): MetricsResult {
  const procList = Object.values(processes).sort((a, b) =>
    comparePids(a.pid, b.pid),
  );

  const perProcess: ProcessMetrics[] = procList.map((proc) => {
    const completionTime = proc.completionTime ?? totalTicks;
    const firstRunTime = proc.firstRunTime ?? proc.arrivalTime;
    const turnaroundTime = completionTime - proc.arrivalTime;
    const waitingTime =
      turnaroundTime - proc.totalCpuTime - proc.totalIoTime;
    const responseTime = firstRunTime - proc.arrivalTime;

    return {
      pid: proc.pid,
      arrivalTime: proc.arrivalTime,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime,
    };
  });

  const count = perProcess.length;
  const sumTat = perProcess.reduce((acc, m) => acc + m.turnaroundTime, 0);
  const sumWt = perProcess.reduce((acc, m) => acc + m.waitingTime, 0);
  const sumRt = perProcess.reduce((acc, m) => acc + m.responseTime, 0);

  const totalExecTicks = ganttSlices
    .filter((s) => s.type === 'EXEC')
    .reduce((acc, s) => acc + (s.endTick - s.startTick), 0);

  const contextSwitchCount = ganttSlices.filter(
    (s) => s.type === 'CONTEXT_SWITCH',
  ).length;

  return {
    perProcess,
    avgTurnaroundTime: count > 0 ? sumTat / count : 0,
    avgWaitingTime: count > 0 ? sumWt / count : 0,
    avgResponseTime: count > 0 ? sumRt / count : 0,
    cpuUtilization: totalTicks > 0 ? (totalExecTicks / totalTicks) * 100 : 0,
    throughput: totalTicks > 0 ? count / totalTicks : 0,
    totalTicks,
    contextSwitchCount,
  };
}
