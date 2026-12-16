import { pickBestProcess, type SchedulingPolicy } from './types';

export const sjfPolicy: SchedulingPolicy = {
  isPreemptive: false,
  usesQuantum: false,
  selectNext(readyProcesses) {
    return pickBestProcess(readyProcesses, (p) => p.remainingBurstTime);
  },
  shouldPreempt() {
    return false;
  },
};
