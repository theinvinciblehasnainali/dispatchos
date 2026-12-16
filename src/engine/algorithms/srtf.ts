import { pickBestProcess, type SchedulingPolicy } from './types';

export const srtfPolicy: SchedulingPolicy = {
  isPreemptive: true,
  usesQuantum: false,
  selectNext(readyProcesses) {
    return pickBestProcess(readyProcesses, (p) => p.remainingBurstTime);
  },
  shouldPreempt(runningProcess, readyProcesses) {
    const bestReady = this.selectNext(readyProcesses, {
      algorithm: 'SRTF',
      quantum: 1,
      contextSwitchTicks: 0,
      agingEnabled: false,
      agingThreshold: 1,
    });
    if (!bestReady) return false;
    return bestReady.remainingBurstTime < runningProcess.remainingBurstTime;
  },
};
