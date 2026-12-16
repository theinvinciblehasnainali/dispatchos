import type { SchedulingAlgorithm } from '../types';
import { fcfsPolicy } from './fcfs';
import { priorityNpPolicy, priorityPPolicy } from './priority';
import { rrPolicy } from './rr';
import { sjfPolicy } from './sjf';
import { srtfPolicy } from './srtf';
import type { SchedulingPolicy } from './types';

export const POLICY_REGISTRY: Record<SchedulingAlgorithm, SchedulingPolicy> = {
  FCFS: fcfsPolicy,
  SJF: sjfPolicy,
  SRTF: srtfPolicy,
  PRIORITY_NP: priorityNpPolicy,
  PRIORITY_P: priorityPPolicy,
  RR: rrPolicy,
};

export function getSchedulingPolicy(algorithm: SchedulingAlgorithm): SchedulingPolicy {
  return POLICY_REGISTRY[algorithm];
}

export type { SchedulingPolicy } from './types';
export { compareByArrivalAndPid, comparePids, pickBestProcess } from './types';
