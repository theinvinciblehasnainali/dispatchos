import type { ProcessInput, SchedulingAlgorithm, SimConfig } from '../engine';

export interface WorkloadPreset {
  id: string;
  name: string;
  description: string;
  recommendedAlgorithm: SchedulingAlgorithm;
  configOverrides?: Partial<SimConfig>;
  processes: ProcessInput[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: 'convoy-effect',
    name: 'Convoy Effect',
    description:
      'Long CPU-bound P1 arrives ahead of short jobs P2 & P3. Compare FCFS vs. SJF/RR.',
    recommendedAlgorithm: 'FCFS',
    configOverrides: { quantum: 3, contextSwitchTicks: 0, agingEnabled: false },
    processes: [
      { pid: 'P1', arrivalTime: 0, bursts: [20], priority: 2 },
      { pid: 'P2', arrivalTime: 1, bursts: [2], priority: 1 },
      { pid: 'P3', arrivalTime: 2, bursts: [3], priority: 1 },
    ],
  },
  {
    id: 'starvation-trap',
    name: 'Starvation Trap',
    description:
      'Low-priority P2 (prio 5) is starved by high-priority arrivals unless Priority Aging is enabled.',
    recommendedAlgorithm: 'PRIORITY_NP',
    configOverrides: { agingEnabled: false, agingThreshold: 3, contextSwitchTicks: 0 },
    processes: [
      { pid: 'P1', arrivalTime: 0, bursts: [6], priority: 1 },
      { pid: 'P2', arrivalTime: 0, bursts: [3], priority: 5 },
      { pid: 'P3', arrivalTime: 4, bursts: [6], priority: 1 },
      { pid: 'P4', arrivalTime: 9, bursts: [6], priority: 1 },
    ],
  },
  {
    id: 'mixed-io-cpu',
    name: 'Mixed I/O vs. CPU-Bound',
    description:
      'Interactive I/O-heavy processes (P1, P3) alternating [CPU, I/O, CPU] alongside batch P2.',
    recommendedAlgorithm: 'RR',
    configOverrides: { quantum: 2, contextSwitchTicks: 1, agingEnabled: false },
    processes: [
      { pid: 'P1', arrivalTime: 0, bursts: [2, 4, 2, 4, 2], priority: 1 },
      { pid: 'P2', arrivalTime: 0, bursts: [12], priority: 3 },
      { pid: 'P3', arrivalTime: 2, bursts: [2, 3, 2], priority: 2 },
      { pid: 'P4', arrivalTime: 3, bursts: [5], priority: 4 },
    ],
  },
];

export const ALGORITHM_LABELS: Record<SchedulingAlgorithm, string> = {
  FCFS: 'FCFS (First-Come, First-Served)',
  SJF: 'SJF (Non-Preemptive)',
  SRTF: 'SRTF (Preemptive SJF)',
  PRIORITY_NP: 'Priority (Non-Preemptive)',
  PRIORITY_P: 'Priority (Preemptive)',
  RR: 'Round Robin (RR)',
};

export const ALGORITHM_SHORT_LABELS: Record<SchedulingAlgorithm, string> = {
  FCFS: 'FCFS',
  SJF: 'SJF',
  SRTF: 'SRTF',
  PRIORITY_NP: 'Priority NP',
  PRIORITY_P: 'Priority P',
  RR: 'Round Robin',
};
