import { pickBestProcess, type SchedulingPolicy } from './types';

export const priorityNpPolicy: SchedulingPolicy = {
  isPreemptive: false,
  usesQuantum: false,
  selectNext(readyProcesses) {
    // Lower numeric value = higher priority
    return pickBestProcess(readyProcesses, (p) => p.effectivePriority);
  },
  shouldPreempt() {
    return false;
  },
};

export const priorityPPolicy: SchedulingPolicy = {
  isPreemptive: true,
  usesQuantum: false,
  selectNext(readyProcesses) {
    return pickBestProcess(readyProcesses, (p) => p.effectivePriority);
  },
  shouldPreempt(runningProcess, readyProcesses) {
    const bestReady = this.selectNext(readyProcesses, {
      algorithm: 'PRIORITY_P',
      quantum: 1,
      contextSwitchTicks: 0,
      agingEnabled: false,
      agingThreshold: 1,
    });
    if (!bestReady) return false;
    return bestReady.effectivePriority < runningProcess.effectivePriority;
  },
};
