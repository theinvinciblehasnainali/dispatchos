import { describe, expect, it } from 'vitest';
import { runSimulation } from './simulator';
import type { ProcessInput, SimConfig } from './types';

function makeConfig(overrides: Partial<SimConfig> = {}): SimConfig {
  return {
    algorithm: 'FCFS',
    quantum: 2,
    contextSwitchTicks: 0,
    agingEnabled: false,
    agingThreshold: 5,
    ...overrides,
  };
}

describe('Discrete-Event CPU Scheduling Engine', () => {
  it('FCFS: reproduces textbook Convoy Effect trace', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [24], priority: 1 },
      { pid: 'P2', arrivalTime: 0, bursts: [3], priority: 1 },
      { pid: 'P3', arrivalTime: 0, bursts: [3], priority: 1 },
    ];

    const res = runSimulation(workload, makeConfig({ algorithm: 'FCFS' }));

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 24, type: 'EXEC' },
      { pid: 'P2', startTick: 24, endTick: 27, type: 'EXEC' },
      { pid: 'P3', startTick: 27, endTick: 30, type: 'EXEC' },
    ]);
    expect(res.metrics.totalTicks).toBe(30);
    expect(res.metrics.avgWaitingTime).toBeCloseTo(17, 5);
    expect(res.metrics.avgTurnaroundTime).toBeCloseTo(27, 5);
    expect(res.metrics.cpuUtilization).toBeCloseTo(100, 5);
  });

  it('SJF (Non-Preemptive): reproduces textbook trace with deterministic tie-breaking', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [7], priority: 1 },
      { pid: 'P2', arrivalTime: 2, bursts: [4], priority: 1 },
      { pid: 'P3', arrivalTime: 4, bursts: [1], priority: 1 },
      { pid: 'P4', arrivalTime: 5, bursts: [4], priority: 1 },
    ];

    const res = runSimulation(workload, makeConfig({ algorithm: 'SJF' }));

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 7, type: 'EXEC' },
      { pid: 'P3', startTick: 7, endTick: 8, type: 'EXEC' },
      { pid: 'P2', startTick: 8, endTick: 12, type: 'EXEC' },
      { pid: 'P4', startTick: 12, endTick: 16, type: 'EXEC' },
    ]);
    expect(res.metrics.avgWaitingTime).toBeCloseTo(4, 5);
    expect(res.metrics.avgTurnaroundTime).toBeCloseTo(8, 5);
  });

  it('SRTF (Preemptive SJF): reproduces textbook preemptive trace', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [7], priority: 1 },
      { pid: 'P2', arrivalTime: 2, bursts: [4], priority: 1 },
      { pid: 'P3', arrivalTime: 4, bursts: [1], priority: 1 },
      { pid: 'P4', arrivalTime: 5, bursts: [4], priority: 1 },
    ];

    const res = runSimulation(workload, makeConfig({ algorithm: 'SRTF' }));

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 2, type: 'EXEC' },
      { pid: 'P2', startTick: 2, endTick: 4, type: 'EXEC' },
      { pid: 'P3', startTick: 4, endTick: 5, type: 'EXEC' },
      { pid: 'P2', startTick: 5, endTick: 7, type: 'EXEC' },
      { pid: 'P4', startTick: 7, endTick: 11, type: 'EXEC' },
      { pid: 'P1', startTick: 11, endTick: 16, type: 'EXEC' },
    ]);
    expect(res.metrics.avgWaitingTime).toBeCloseTo(3, 5);
    expect(res.metrics.avgTurnaroundTime).toBeCloseTo(7, 5);
  });

  it('Priority NP vs Priority P: handles preemption correctly (lower number = higher priority)', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [4], priority: 2 },
      { pid: 'P2', arrivalTime: 1, bursts: [3], priority: 1 },
    ];

    const np = runSimulation(workload, makeConfig({ algorithm: 'PRIORITY_NP' }));
    expect(np.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 4, type: 'EXEC' },
      { pid: 'P2', startTick: 4, endTick: 7, type: 'EXEC' },
    ]);

    const p = runSimulation(workload, makeConfig({ algorithm: 'PRIORITY_P' }));
    expect(p.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 1, type: 'EXEC' },
      { pid: 'P2', startTick: 1, endTick: 4, type: 'EXEC' },
      { pid: 'P1', startTick: 4, endTick: 7, type: 'EXEC' },
    ]);
  });

  it('Priority Aging: prevents starvation of low-priority process', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [5], priority: 1 },
      { pid: 'P2', arrivalTime: 0, bursts: [2], priority: 3 },
      { pid: 'P3', arrivalTime: 5, bursts: [4], priority: 2 },
    ];

    // Without aging: at t=5, P3 (prio 2) beats P2 (prio 3)
    const noAging = runSimulation(
      workload,
      makeConfig({ algorithm: 'PRIORITY_NP', agingEnabled: false }),
    );
    expect(noAging.ganttSlices[1].pid).toBe('P3');

    // With agingThreshold = 2: P2 waits 5 ticks in READY -> effectivePriority drops 3 -> 2 -> 1
    // At t=5, P2 (effectivePriority 1) beats P3 (priority 2)
    const withAging = runSimulation(
      workload,
      makeConfig({
        algorithm: 'PRIORITY_NP',
        agingEnabled: true,
        agingThreshold: 2,
      }),
    );
    expect(withAging.ganttSlices[1].pid).toBe('P2');
  });

  it('Round Robin (q=2): follows strict tick event order (arrivals before preemption)', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [5], priority: 1 },
      { pid: 'P2', arrivalTime: 1, bursts: [3], priority: 1 },
      { pid: 'P3', arrivalTime: 2, bursts: [1], priority: 1 },
    ];

    const res = runSimulation(
      workload,
      makeConfig({ algorithm: 'RR', quantum: 2 }),
    );

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 2, type: 'EXEC' },
      { pid: 'P2', startTick: 2, endTick: 4, type: 'EXEC' },
      { pid: 'P3', startTick: 4, endTick: 5, type: 'EXEC' },
      { pid: 'P1', startTick: 5, endTick: 7, type: 'EXEC' },
      { pid: 'P2', startTick: 7, endTick: 8, type: 'EXEC' },
      { pid: 'P1', startTick: 8, endTick: 9, type: 'EXEC' },
    ]);
  });

  it('Models alternating [CPU, I/O, CPU] bursts with BLOCKED and IDLE states', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [2, 3, 2], priority: 1 },
    ];

    const res = runSimulation(workload, makeConfig({ algorithm: 'FCFS' }));

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 2, type: 'EXEC' },
      { pid: null, startTick: 2, endTick: 5, type: 'IDLE' },
      { pid: 'P1', startTick: 5, endTick: 7, type: 'EXEC' },
    ]);
    expect(res.trace[2].processes['P1'].state).toBe('BLOCKED');
    expect(res.trace[2].blockedQueue).toEqual(['P1']);
    expect(res.metrics.perProcess[0].waitingTime).toBe(0);
    expect(res.metrics.perProcess[0].completionTime).toBe(7);
    expect(res.metrics.cpuUtilization).toBeCloseTo((4 / 7) * 100, 5);
  });

  it('Models Context-Switch Overhead ticks between different PIDs', () => {
    const workload: ProcessInput[] = [
      { pid: 'P1', arrivalTime: 0, bursts: [2], priority: 1 },
      { pid: 'P2', arrivalTime: 0, bursts: [2], priority: 1 },
    ];

    const res = runSimulation(
      workload,
      makeConfig({ algorithm: 'FCFS', contextSwitchTicks: 1 }),
    );

    expect(res.ganttSlices).toEqual([
      { pid: 'P1', startTick: 0, endTick: 2, type: 'EXEC' },
      { pid: null, startTick: 2, endTick: 3, type: 'CONTEXT_SWITCH' },
      { pid: 'P2', startTick: 3, endTick: 5, type: 'EXEC' },
    ]);
    expect(res.metrics.contextSwitchCount).toBe(1);
    expect(res.metrics.totalTicks).toBe(5);
    expect(res.metrics.cpuUtilization).toBeCloseTo(80, 5);
  });
});
