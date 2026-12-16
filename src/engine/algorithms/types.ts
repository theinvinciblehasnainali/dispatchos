import type { Process, SimConfig } from '../types';

export interface SchedulingPolicy {
  readonly isPreemptive: boolean;
  readonly usesQuantum: boolean;
  selectNext(readyProcesses: Process[], config: SimConfig): Process | null;
  shouldPreempt(
    runningProcess: Process,
    readyProcesses: Process[],
    config: SimConfig,
  ): boolean;
}

/**
 * Deterministic tie-breaker mandated by CONVENTIONS.md:
 * 1. Earliest arrivalTime
 * 2. Lowest pid (lexicographical / numeric-aware)
 */
export function compareByArrivalAndPid(a: Process, b: Process): number {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return comparePids(a.pid, b.pid);
}

export function comparePids(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function pickBestProcess(
  readyProcesses: Process[],
  score: (p: Process) => number,
): Process | null {
  if (readyProcesses.length === 0) return null;
  let best = readyProcesses[0];
  let bestScore = score(best);

  for (let i = 1; i < readyProcesses.length; i++) {
    const candidate = readyProcesses[i];
    const candidateScore = score(candidate);
    if (
      candidateScore < bestScore ||
      (candidateScore === bestScore && compareByArrivalAndPid(candidate, best) < 0)
    ) {
      best = candidate;
      bestScore = candidateScore;
    }
  }
  return best;
}
