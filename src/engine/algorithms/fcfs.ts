import type { SchedulingPolicy } from './types';

export const fcfsPolicy: SchedulingPolicy = {
  isPreemptive: false,
  usesQuantum: false,
  selectNext(readyProcesses) {
    // readyQueue maintains FIFO order; first element is next
    return readyProcesses.length > 0 ? readyProcesses[0] : null;
  },
  shouldPreempt() {
    return false;
  },
};
