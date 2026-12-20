import { useState } from 'react';
import type { ProcessInput, SimConfig } from '../engine';
import { WORKLOAD_PRESETS } from '../utils/presets';
import {
  parseBurstsString,
  parseWorkloadCsv,
  parseWorkloadJson,
} from '../utils/workloadParser';
import { PolicySelect } from './PolicySelect';

interface WorkloadRailProps {
  config: SimConfig;
  onConfigChange: (next: SimConfig) => void;
  processes: ProcessInput[];
  onProcessesChange: (next: ProcessInput[]) => void;
  validationError: string | null;
}

export function WorkloadRail({
  config,
  onConfigChange,
  processes,
  onProcessesChange,
  validationError,
}: WorkloadRailProps) {
  const [loaderTab, setLoaderTab] = useState<'MANUAL' | 'IMPORT'>('MANUAL');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [burstDrafts, setBurstDrafts] = useState<Record<number, string>>({});

  const handleAddProcess = () => {
    const nextNum = processes.length + 1;
    const existing = new Set(processes.map((p) => p.pid));
    let candidate = `P${nextNum}`;
    let counter = nextNum;
    while (existing.has(candidate)) {
      counter += 1;
      candidate = `P${counter}`;
    }
    onProcessesChange([
      ...processes,
      { pid: candidate, arrivalTime: 0, bursts: [4], priority: 1 },
    ]);
  };

  const handleRemoveProcess = (idx: number) => {
    setBurstDrafts({});
    onProcessesChange(processes.filter((_, i) => i !== idx));
  };

  const handleUpdateField = (
    idx: number,
    patch: Partial<ProcessInput>,
  ) => {
    const next = processes.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onProcessesChange(next);
  };

  const handleBurstBlur = (idx: number, raw: string) => {
    try {
      const parsed = parseBurstsString(raw);
      handleUpdateField(idx, { bursts: parsed });
      setBurstDrafts((prev) => {
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });
    } catch {
      // Keep draft so user can fix invalid input; validator handles engine errors
    }
  };

  const handleImport = (format: 'JSON' | 'CSV') => {
    try {
      setImportError(null);
      const parsed =
        format === 'JSON'
          ? parseWorkloadJson(importText)
          : parseWorkloadCsv(importText);
      setBurstDrafts({});
      onProcessesChange(parsed);
      setLoaderTab('MANUAL');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse input.');
    }
  };

  const handleExportJson = () => {
    setImportText(JSON.stringify(processes, null, 2));
    setLoaderTab('IMPORT');
    setImportError(null);
  };

  const handleExportCsv = () => {
    const header = 'pid,arrivalTime,priority,bursts';
    const rows = processes.map(
      (p) => `${p.pid},${p.arrivalTime},${p.priority},${p.bursts.join(';')}`,
    );
    setImportText([header, ...rows].join('\n'));
    setLoaderTab('IMPORT');
    setImportError(null);
  };

  return (
    <aside className="w-full lg:w-[340px] xl:w-[370px] shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-panel flex flex-col">
      {/* Section 1: Scheduler Configuration */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
            Scheduler Policy
          </h2>
          <span className="text-[11px] font-mono text-text-muted">SINGLE-CPU</span>
        </div>

        <PolicySelect
          value={config.algorithm}
          onChange={(algorithm) => onConfigChange({ ...config, algorithm })}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-text-secondary mb-1">
              Quantum (q)
            </label>
            <input
              type="number"
              min={1}
              value={config.quantum}
              disabled={config.algorithm !== 'RR'}
              onChange={(e) =>
                onConfigChange({
                  ...config,
                  quantum: Math.max(1, Math.trunc(Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded border border-border bg-elevated px-2.5 py-1 font-mono text-xs tabular-nums text-text-primary disabled:opacity-40 focus:outline-none focus:border-border-strong"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-text-secondary mb-1">
              CS Overhead (ticks)
            </label>
            <input
              type="number"
              min={0}
              value={config.contextSwitchTicks}
              onChange={(e) =>
                onConfigChange({
                  ...config,
                  contextSwitchTicks: Math.max(
                    0,
                    Math.trunc(Number(e.target.value) || 0),
                  ),
                })
              }
              className="w-full rounded border border-border bg-elevated px-2.5 py-1 font-mono text-xs tabular-nums text-text-primary focus:outline-none focus:border-border-strong"
            />
          </div>
        </div>

        {/* Priority Aging Controls */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={config.agingEnabled}
              onChange={(e) =>
                onConfigChange({ ...config, agingEnabled: e.target.checked })
              }
              className="accent-state-ready rounded-xs cursor-pointer"
            />
            <span>Priority Aging</span>
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-text-muted">Every</span>
            <input
              type="number"
              min={1}
              disabled={!config.agingEnabled}
              value={config.agingThreshold}
              onChange={(e) =>
                onConfigChange({
                  ...config,
                  agingThreshold: Math.max(
                    1,
                    Math.trunc(Number(e.target.value) || 1),
                  ),
                })
              }
              className="w-14 rounded border border-border bg-elevated px-2 py-0.5 font-mono text-xs tabular-nums text-text-primary disabled:opacity-40 focus:outline-none focus:border-border-strong"
            />
            <span className="text-[11px] text-text-muted">ticks</span>
          </div>
        </div>
      </div>

      {/* Section 2: Classroom Presets */}
      <div className="p-4 border-b border-border space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
          Preset Scenarios
        </h2>
        <div className="grid grid-cols-1 gap-1.5">
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setBurstDrafts({});
                onProcessesChange(
                  preset.processes.map((p) => ({ ...p, bursts: [...p.bursts] })),
                );
                onConfigChange({
                  ...config,
                  algorithm: preset.recommendedAlgorithm,
                  ...preset.configOverrides,
                });
              }}
              className="text-left rounded border border-border bg-elevated px-2.5 py-2 hover:border-border-strong transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-primary">
                  {preset.name}
                </span>
                <span className="text-[10px] font-mono text-state-ready">
                  {preset.recommendedAlgorithm}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-text-muted leading-snug">
                {preset.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Section 3: Workload Table / JSON-CSV Loader */}
      <div className="p-4 flex-1 flex flex-col min-h-0 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
            Workload ({processes.length}/50)
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLoaderTab('MANUAL')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-xs cursor-pointer ${
                loaderTab === 'MANUAL'
                  ? 'bg-elevated text-text-primary border border-border-strong'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setLoaderTab('IMPORT')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-xs cursor-pointer ${
                loaderTab === 'IMPORT'
                  ? 'bg-elevated text-text-primary border border-border-strong'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              JSON/CSV
            </button>
          </div>
        </div>

        {validationError && (
          <div className="rounded border border-state-cs bg-state-cs/10 px-2.5 py-2 text-xs text-state-cs">
            {validationError}
          </div>
        )}

        {loaderTab === 'MANUAL' ? (
          <>
            <div className="overflow-x-auto border border-border rounded bg-canvas">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-elevated text-[10px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                    <th className="px-2 py-1.5">PID</th>
                    <th className="px-2 py-1.5">AT</th>
                    <th className="px-2 py-1.5">Prio</th>
                    <th className="px-2 py-1.5">Bursts [CPU,IO,...]</th>
                    <th className="px-1.5 py-1.5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-xs tabular-nums">
                  {processes.map((proc, idx) => (
                    <tr key={idx} className="hover:bg-elevated/50">
                      <td className="px-1.5 py-1">
                        <input
                          type="text"
                          value={proc.pid}
                          onChange={(e) =>
                            handleUpdateField(idx, { pid: e.target.value })
                          }
                          className="w-12 rounded-xs border border-border bg-elevated px-1.5 py-0.5 text-xs text-text-primary focus:outline-none focus:border-border-strong"
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <input
                          type="number"
                          min={0}
                          value={proc.arrivalTime}
                          onChange={(e) =>
                            handleUpdateField(idx, {
                              arrivalTime: Math.trunc(Number(e.target.value) || 0),
                            })
                          }
                          className="w-12 rounded-xs border border-border bg-elevated px-1.5 py-0.5 text-xs text-text-primary focus:outline-none focus:border-border-strong"
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <input
                          type="number"
                          value={proc.priority}
                          onChange={(e) =>
                            handleUpdateField(idx, {
                              priority: Math.trunc(Number(e.target.value) || 0),
                            })
                          }
                          className="w-11 rounded-xs border border-border bg-elevated px-1.5 py-0.5 text-xs text-text-primary focus:outline-none focus:border-border-strong"
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <input
                          type="text"
                          value={
                            burstDrafts[idx] ?? proc.bursts.join(', ')
                          }
                          onChange={(e) =>
                            setBurstDrafts((prev) => ({
                              ...prev,
                              [idx]: e.target.value,
                            }))
                          }
                          onBlur={(e) => handleBurstBlur(idx, e.target.value)}
                          placeholder="e.g. 4, 2, 3"
                          className="w-full min-w-[84px] rounded-xs border border-border bg-elevated px-1.5 py-0.5 text-xs text-text-primary focus:outline-none focus:border-border-strong"
                        />
                      </td>
                      <td className="px-1 py-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveProcess(idx)}
                          disabled={processes.length <= 1}
                          title="Remove process"
                          className="px-1.5 py-0.5 text-xs text-text-muted hover:text-state-cs disabled:opacity-30 cursor-pointer"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleAddProcess}
                disabled={processes.length >= 50}
                className="px-2.5 py-1.5 text-xs font-medium rounded border border-border bg-elevated text-text-primary hover:border-border-strong disabled:opacity-40 cursor-pointer"
              >
                + Add Process
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-2 py-1.5 text-xs font-medium rounded border border-border bg-canvas text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-2 py-1.5 text-xs font-medium rounded border border-border bg-canvas text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Export CSV
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`CSV: pid,arrivalTime,priority,bursts\nP1,0,1,4;2;3\nP2,1,2,6`}
              className="w-full rounded border border-border bg-canvas p-2 font-mono text-xs text-text-primary focus:outline-none focus:border-border-strong"
            />
            {importError && (
              <div className="rounded border border-state-cs bg-state-cs/10 px-2 py-1.5 text-xs text-state-cs">
                {importError}
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleImport('JSON')}
                className="px-2.5 py-1.5 text-xs font-medium rounded border border-border bg-elevated text-text-primary hover:border-border-strong cursor-pointer"
              >
                Load JSON
              </button>
              <button
                type="button"
                onClick={() => handleImport('CSV')}
                className="px-2.5 py-1.5 text-xs font-medium rounded border border-border bg-elevated text-text-primary hover:border-border-strong cursor-pointer"
              >
                Load CSV
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
