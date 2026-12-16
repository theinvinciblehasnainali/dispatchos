import type { ProcessInput, SimConfig } from './types';

export const MAX_PROCESSES = 50;
export const MAX_BURST_TICKS = 100;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function validateWorkload(processes: ProcessInput[]): void {
  if (!Array.isArray(processes) || processes.length === 0) {
    throw new ValidationError('Workload must contain at least 1 process.');
  }
  if (processes.length > MAX_PROCESSES) {
    throw new ValidationError(
      `Workload cannot exceed ${MAX_PROCESSES} processes (received ${processes.length}).`,
    );
  }

  const seenPids = new Set<string>();

  for (let i = 0; i < processes.length; i++) {
    const proc = processes[i];
    const pid = proc.pid?.trim();
    if (!pid) {
      throw new ValidationError(`Process at index ${i} must have a non-empty pid.`);
    }
    if (seenPids.has(pid)) {
      throw new ValidationError(`Duplicate pid "${pid}" found in workload.`);
    }
    seenPids.add(pid);

    if (!Number.isInteger(proc.arrivalTime) || proc.arrivalTime < 0) {
      throw new ValidationError(
        `Process "${pid}" has invalid arrivalTime (${proc.arrivalTime}). Must be an integer >= 0.`,
      );
    }

    if (!Number.isInteger(proc.priority)) {
      throw new ValidationError(
        `Process "${pid}" has invalid priority (${proc.priority}). Must be an integer.`,
      );
    }

    if (!Array.isArray(proc.bursts) || proc.bursts.length === 0) {
      throw new ValidationError(`Process "${pid}" must have at least 1 burst.`);
    }

    for (let b = 0; b < proc.bursts.length; b++) {
      const dur = proc.bursts[b];
      if (!Number.isInteger(dur) || dur <= 0 || dur > MAX_BURST_TICKS) {
        throw new ValidationError(
          `Process "${pid}" burst[${b}] (${dur}) must be an integer between 1 and ${MAX_BURST_TICKS}.`,
        );
      }
    }
  }
}

export function validateConfig(config: SimConfig): void {
  if (!Number.isInteger(config.quantum) || config.quantum < 1) {
    throw new ValidationError(
      `Quantum must be an integer >= 1 (received ${config.quantum}).`,
    );
  }

  if (!Number.isInteger(config.contextSwitchTicks) || config.contextSwitchTicks < 0) {
    throw new ValidationError(
      `Context-switch ticks must be an integer >= 0 (received ${config.contextSwitchTicks}).`,
    );
  }

  if (config.agingEnabled) {
    if (!Number.isInteger(config.agingThreshold) || config.agingThreshold < 1) {
      throw new ValidationError(
        `Aging threshold must be an integer >= 1 when aging is enabled (received ${config.agingThreshold}).`,
      );
    }
  }
}

export function validateSimulationInput(
  processes: ProcessInput[],
  config: SimConfig,
): void {
  validateWorkload(processes);
  validateConfig(config);
}
