import { comparePids, getSchedulingPolicy } from './algorithms';
import { computeMetrics } from './metrics';
import type {
  GanttSlice,
  GanttSliceType,
  Process,
  ProcessInput,
  SimConfig,
  SimState,
  SimulationResult,
} from './types';
import { validateSimulationInput } from './validator';

const MAX_SIM_TICKS = 100_000;

function createInitialProcesses(inputs: ProcessInput[]): Record<string, Process> {
  const processes: Record<string, Process> = {};

  for (const input of inputs) {
    let totalCpuTime = 0;
    let totalIoTime = 0;
    for (let i = 0; i < input.bursts.length; i++) {
      if (i % 2 === 0) {
        totalCpuTime += input.bursts[i];
      } else {
        totalIoTime += input.bursts[i];
      }
    }

    processes[input.pid] = {
      pid: input.pid,
      arrivalTime: input.arrivalTime,
      bursts: [...input.bursts],
      priority: input.priority,
      state: 'NEW',
      currentBurstIndex: 0,
      remainingBurstTime: input.bursts[0],
      effectivePriority: input.priority,
      waitTimeSinceAging: 0,
      quantumRemaining: 0,
      firstRunTime: null,
      completionTime: null,
      totalCpuTime,
      totalIoTime,
    };
  }

  return processes;
}

function cloneSimState(
  tick: number,
  runningPid: string | null,
  contextSwitchRemaining: number,
  pendingDispatchPid: string | null,
  lastExecutedPid: string | null,
  readyQueue: string[],
  blockedQueue: string[],
  processes: Record<string, Process>,
  ganttSlices: GanttSlice[],
): SimState {
  const clonedProcesses: Record<string, Process> = {};
  for (const pid of Object.keys(processes)) {
    const p = processes[pid];
    clonedProcesses[pid] = { ...p, bursts: [...p.bursts] };
  }

  return {
    tick,
    runningPid,
    contextSwitchRemaining,
    pendingDispatchPid,
    lastExecutedPid,
    readyQueue: [...readyQueue],
    blockedQueue: [...blockedQueue],
    processes: clonedProcesses,
    ganttSlices: ganttSlices.map((s) => ({ ...s })),
  };
}

function appendGanttTick(
  ganttSlices: GanttSlice[],
  tick: number,
  type: GanttSliceType,
  pid: string | null,
): void {
  const last = ganttSlices[ganttSlices.length - 1];
  if (last && last.type === type && last.pid === pid && last.endTick === tick) {
    last.endTick = tick + 1;
  } else {
    ganttSlices.push({
      pid,
      startTick: tick,
      endTick: tick + 1,
      type,
    });
  }
}

function allTerminated(processes: Record<string, Process>): boolean {
  return Object.values(processes).every((p) => p.state === 'TERMINATED');
}

export function runSimulation(
  inputs: ProcessInput[],
  config: SimConfig,
): SimulationResult {
  validateSimulationInput(inputs, config);

  const policy = getSchedulingPolicy(config.algorithm);
  const processes = createInitialProcesses(inputs);
  const allPids = Object.keys(processes).sort(comparePids);

  let readyQueue: string[] = [];
  let blockedQueue: string[] = [];
  let runningPid: string | null = null;
  let contextSwitchRemaining = 0;
  let pendingDispatchPid: string | null = null;
  let lastExecutedPid: string | null = null;
  const ganttSlices: GanttSlice[] = [];
  const trace: SimState[] = [];

  for (let tick = 0; tick < MAX_SIM_TICKS; tick++) {
    // Step 1: Admit newly arrived processes (arrivalTime === tick) from NEW to READY
    const arrivals = allPids
      .map((pid) => processes[pid])
      .filter((p) => p.state === 'NEW' && p.arrivalTime === tick);
    for (const proc of arrivals) {
      proc.state = 'READY';
      proc.waitTimeSinceAging = 0;
      readyQueue.push(proc.pid);
    }

    // Step 2: Decrement I/O timers in BLOCKED; move completed I/O processes to READY
    const stillBlocked: string[] = [];
    const completedIo: Process[] = [];
    for (const pid of blockedQueue) {
      const proc = processes[pid];
      proc.remainingBurstTime -= 1;
      if (proc.remainingBurstTime <= 0) {
        completedIo.push(proc);
      } else {
        stillBlocked.push(pid);
      }
    }
    blockedQueue = stillBlocked;

    // Sort simultaneous I/O completions deterministically by arrivalTime, then pid
    completedIo.sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return comparePids(a.pid, b.pid);
    });
    for (const proc of completedIo) {
      proc.currentBurstIndex += 1;
      if (proc.currentBurstIndex >= proc.bursts.length) {
        proc.state = 'TERMINATED';
        proc.remainingBurstTime = 0;
        proc.completionTime = tick;
      } else {
        proc.state = 'READY';
        proc.remainingBurstTime = proc.bursts[proc.currentBurstIndex];
        proc.waitTimeSinceAging = 0;
        readyQueue.push(proc.pid);
      }
    }

    // Step 3: Evaluate completion / preemption / quantum expiration on RUNNING process
    if (runningPid !== null) {
      const runningProc = processes[runningPid];
      if (runningProc.remainingBurstTime <= 0) {
        // CPU burst finished at the boundary of `tick`
        lastExecutedPid = runningProc.pid;
        runningProc.currentBurstIndex += 1;
        if (runningProc.currentBurstIndex >= runningProc.bursts.length) {
          runningProc.state = 'TERMINATED';
          runningProc.remainingBurstTime = 0;
          runningProc.completionTime = tick;
        } else {
          runningProc.state = 'BLOCKED';
          runningProc.remainingBurstTime =
            runningProc.bursts[runningProc.currentBurstIndex];
          runningProc.waitTimeSinceAging = 0;
          blockedQueue.push(runningProc.pid);
        }
        runningPid = null;
      } else {
        const readyProcs = readyQueue.map((pid) => processes[pid]);
        if (policy.shouldPreempt(runningProc, readyProcs, config)) {
          lastExecutedPid = runningProc.pid;
          runningProc.state = 'READY';
          runningProc.waitTimeSinceAging = 0;
          readyQueue.push(runningProc.pid);
          runningPid = null;
        }
      }
    }

    // Check termination before Step 4 dispatch
    if (allTerminated(processes)) {
      trace.push(
        cloneSimState(
          tick,
          runningPid,
          contextSwitchRemaining,
          pendingDispatchPid,
          lastExecutedPid,
          readyQueue,
          blockedQueue,
          processes,
          ganttSlices,
        ),
      );
      const metrics = computeMetrics(processes, ganttSlices, tick);
      return { trace, ganttSlices, metrics };
    }

    // Step 4: Dispatch / Context Switch if CPU is idle
    if (runningPid === null) {
      if (contextSwitchRemaining === 0 && pendingDispatchPid !== null) {
        // Context switch finished at this tick boundary; dispatch pending process
        const nextProc = processes[pendingDispatchPid];
        pendingDispatchPid = null;
        nextProc.state = 'RUNNING';
        nextProc.effectivePriority = nextProc.priority;
        nextProc.waitTimeSinceAging = 0;
        if (nextProc.firstRunTime === null) {
          nextProc.firstRunTime = tick;
        }
        if (policy.usesQuantum) {
          nextProc.quantumRemaining = config.quantum;
        }
        runningPid = nextProc.pid;
      } else if (contextSwitchRemaining === 0 && pendingDispatchPid === null) {
        const readyProcs = readyQueue.map((pid) => processes[pid]);
        const selected = policy.selectNext(readyProcs, config);
        if (selected !== null) {
          readyQueue = readyQueue.filter((pid) => pid !== selected.pid);
          const needsContextSwitch =
            config.contextSwitchTicks > 0 &&
            lastExecutedPid !== null &&
            lastExecutedPid !== selected.pid;

          if (needsContextSwitch) {
            pendingDispatchPid = selected.pid;
            contextSwitchRemaining = config.contextSwitchTicks;
          } else {
            selected.state = 'RUNNING';
            selected.effectivePriority = selected.priority;
            selected.waitTimeSinceAging = 0;
            if (selected.firstRunTime === null) {
              selected.firstRunTime = tick;
            }
            if (policy.usesQuantum) {
              selected.quantumRemaining = config.quantum;
            }
            runningPid = selected.pid;
          }
        }
      }
    }

    // Apply Priority Aging to processes remaining in READY during this tick
    if (config.agingEnabled) {
      for (const pid of readyQueue) {
        const proc = processes[pid];
        proc.waitTimeSinceAging += 1;
        if (proc.waitTimeSinceAging >= config.agingThreshold) {
          proc.effectivePriority -= 1;
          proc.waitTimeSinceAging = 0;
        }
      }
    }

    // Execute tick [tick, tick + 1)
    if (runningPid !== null) {
      const runningProc = processes[runningPid];
      runningProc.remainingBurstTime -= 1;
      if (policy.usesQuantum) {
        runningProc.quantumRemaining -= 1;
      }
      appendGanttTick(ganttSlices, tick, 'EXEC', runningPid);
    } else if (contextSwitchRemaining > 0) {
      contextSwitchRemaining -= 1;
      appendGanttTick(ganttSlices, tick, 'CONTEXT_SWITCH', null);
    } else {
      appendGanttTick(ganttSlices, tick, 'IDLE', null);
    }

    // Record snapshot for tick `tick`
    trace.push(
      cloneSimState(
        tick,
        runningPid,
        contextSwitchRemaining,
        pendingDispatchPid,
        lastExecutedPid,
        readyQueue,
        blockedQueue,
        processes,
        ganttSlices,
      ),
    );
  }

  throw new Error(
    `Simulation exceeded maximum tick limit (${MAX_SIM_TICKS}).`,
  );
}
