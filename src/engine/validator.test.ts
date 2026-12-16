import { describe, expect, it } from 'vitest';
import {
  MAX_BURST_TICKS,
  MAX_PROCESSES,
  ValidationError,
  validateSimulationInput,
} from './validator';
import type { ProcessInput, SimConfig } from './types';

const baseConfig: SimConfig = {
  algorithm: 'FCFS',
  quantum: 2,
  contextSwitchTicks: 0,
  agingEnabled: false,
  agingThreshold: 5,
};

const validProcess: ProcessInput = {
  pid: 'P1',
  arrivalTime: 0,
  bursts: [5],
  priority: 1,
};

describe('validateSimulationInput', () => {
  it('accepts a valid workload and config', () => {
    expect(() =>
      validateSimulationInput([validProcess], baseConfig),
    ).not.toThrow();
  });

  it('rejects empty workload', () => {
    expect(() => validateSimulationInput([], baseConfig)).toThrow(ValidationError);
  });

  it('rejects workloads exceeding 50 processes', () => {
    const tooMany: ProcessInput[] = Array.from(
      { length: MAX_PROCESSES + 1 },
      (_, idx) => ({
        pid: `P${idx + 1}`,
        arrivalTime: 0,
        bursts: [1],
        priority: 1,
      }),
    );
    expect(() => validateSimulationInput(tooMany, baseConfig)).toThrow(
      ValidationError,
    );
  });

  it('rejects duplicate pids', () => {
    expect(() =>
      validateSimulationInput([validProcess, { ...validProcess }], baseConfig),
    ).toThrow(ValidationError);
  });

  it('rejects negative arrival times', () => {
    expect(() =>
      validateSimulationInput(
        [{ ...validProcess, arrivalTime: -1 }],
        baseConfig,
      ),
    ).toThrow(ValidationError);
  });

  it('rejects empty bursts, zero/negative bursts, and bursts > 100', () => {
    expect(() =>
      validateSimulationInput([{ ...validProcess, bursts: [] }], baseConfig),
    ).toThrow(ValidationError);
    expect(() =>
      validateSimulationInput([{ ...validProcess, bursts: [0] }], baseConfig),
    ).toThrow(ValidationError);
    expect(() =>
      validateSimulationInput([{ ...validProcess, bursts: [-3] }], baseConfig),
    ).toThrow(ValidationError);
    expect(() =>
      validateSimulationInput(
        [{ ...validProcess, bursts: [MAX_BURST_TICKS + 1] }],
        baseConfig,
      ),
    ).toThrow(ValidationError);
  });

  it('rejects quantum < 1 and negative contextSwitchTicks', () => {
    expect(() =>
      validateSimulationInput([validProcess], { ...baseConfig, quantum: 0 }),
    ).toThrow(ValidationError);
    expect(() =>
      validateSimulationInput([validProcess], {
        ...baseConfig,
        contextSwitchTicks: -1,
      }),
    ).toThrow(ValidationError);
  });

  it('rejects agingThreshold < 1 when aging is enabled', () => {
    expect(() =>
      validateSimulationInput([validProcess], {
        ...baseConfig,
        agingEnabled: true,
        agingThreshold: 0,
      }),
    ).toThrow(ValidationError);
  });
});
