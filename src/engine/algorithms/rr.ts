import type { SchedulingPolicy } from './types';

export const rrPolicy: SchedulingPolicy = {
  isPreemptive: true,
  usesQuantum: true,
  selectNext(readyProcesses) {
    return readyProcesses.length > 0 ? readyProcesses[0] : null;
  },
  shouldPreempt(runningProcess) {
    return runningProcess.quantumRemaining <= 0;
  },
};
