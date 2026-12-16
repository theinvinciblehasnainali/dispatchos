export type ProcessState = 'NEW' | 'READY' | 'RUNNING' | 'BLOCKED' | 'TERMINATED';

export type SchedulingAlgorithm =
  | 'FCFS'
  | 'SJF'
  | 'SRTF'
  | 'PRIORITY_NP'
  | 'PRIORITY_P'
  | 'RR';

export interface ProcessInput {
  pid: string;
  arrivalTime: number;
  bursts: number[];
  priority: number;
}

export interface Process {
  pid: string;
  arrivalTime: number;
  bursts: number[];
  priority: number;
  // Runtime / PCB tracking fields
  state: ProcessState;
  currentBurstIndex: number;
  remainingBurstTime: number;
  effectivePriority: number;
  waitTimeSinceAging: number;
  quantumRemaining: number;
  firstRunTime: number | null;
  completionTime: number | null;
  totalCpuTime: number;
  totalIoTime: number;
}

export type GanttSliceType = 'EXEC' | 'IDLE' | 'CONTEXT_SWITCH';

export interface GanttSlice {
  pid: string | null;
  startTick: number;
  endTick: number; // Exclusive end tick (duration = endTick - startTick)
  type: GanttSliceType;
}

export interface SimConfig {
  algorithm: SchedulingAlgorithm;
  quantum: number; // >= 1 (used by RR)
  contextSwitchTicks: number; // >= 0 (default 0)
  agingEnabled: boolean; // Priority aging toggle
  agingThreshold: number; // Ticks in READY before priority boost (default e.g. 5)
}

export interface SimState {
  tick: number;
  runningPid: string | null;
  contextSwitchRemaining: number;
  pendingDispatchPid: string | null;
  lastExecutedPid: string | null;
  readyQueue: string[];
  blockedQueue: string[];
  processes: Record<string, Process>;
  ganttSlices: GanttSlice[];
}

export interface ProcessMetrics {
  pid: string;
  arrivalTime: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
}

export interface MetricsResult {
  perProcess: ProcessMetrics[];
  avgTurnaroundTime: number;
  avgWaitingTime: number;
  avgResponseTime: number;
  cpuUtilization: number; // Percentage [0, 100]
  throughput: number; // Completed processes / totalTicks
  totalTicks: number;
  contextSwitchCount: number;
}

export interface SimulationResult {
  trace: SimState[];
  ganttSlices: GanttSlice[];
  metrics: MetricsResult;
}
