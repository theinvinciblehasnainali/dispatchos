import type { Process, SimState } from '../engine';
import { getPidColor } from '../utils/colors';

interface QueueInspectorProps {
  state: SimState | null;
  pidOrder: string[];
}

export function QueueInspector({ state, pidOrder }: QueueInspectorProps) {
  if (!state) {
    return null;
  }

  const allProcs = Object.values(state.processes);
  const newProcs = allProcs.filter((p) => p.state === 'NEW');
  const terminatedProcs = allProcs.filter((p) => p.state === 'TERMINATED');
  const runningProc: Process | null = state.runningPid
    ? state.processes[state.runningPid]
    : null;

  return (
    <section className="rounded-md border border-border bg-panel p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
          Live 5-State Queue Inspector
        </h2>
        <span className="font-mono text-xs tabular-nums text-text-muted">
          Snapshot @ t = {state.tick}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* RUNNING / CPU SLOT */}
        <div className="rounded border border-border bg-elevated p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-state-running">
              CPU / Running
            </span>
            <span className="font-mono text-[11px] text-text-muted">
              {runningProc
                ? 'EXEC'
                : state.pendingDispatchPid
                  ? 'CS'
                  : 'IDLE'}
            </span>
          </div>
          {runningProc ? (
            <div className="rounded border border-state-running/40 bg-canvas p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span
                  style={{
                    backgroundColor: getPidColor(runningProc.pid, pidOrder).bg,
                    color: getPidColor(runningProc.pid, pidOrder).text,
                  }}
                  className="px-2 py-0.5 rounded-xs font-mono text-xs font-semibold"
                >
                  {runningProc.pid}
                </span>
                <span className="font-mono text-xs tabular-nums text-text-secondary">
                  rem: {runningProc.remainingBurstTime}t
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
                <span>prio: {runningProc.effectivePriority}</span>
                {runningProc.quantumRemaining > 0 && (
                  <span>q-left: {runningProc.quantumRemaining}</span>
                )}
              </div>
            </div>
          ) : state.pendingDispatchPid ? (
            <div className="rounded border border-state-cs/50 bg-hatch-cs p-2.5 font-mono text-xs text-state-cs">
              Switching → {state.pendingDispatchPid} ({state.contextSwitchRemaining + 1}t left)
            </div>
          ) : (
            <div className="rounded border border-border bg-canvas p-2.5 font-mono text-xs text-text-muted">
              CPU IDLE
            </div>
          )}
        </div>

        {/* READY QUEUE */}
        <div className="rounded border border-border bg-elevated p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-state-ready">
              Ready Queue
            </span>
            <span className="font-mono text-xs tabular-nums text-text-muted">
              {state.readyQueue.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 min-h-[38px] items-start">
            {state.readyQueue.length === 0 ? (
              <span className="text-xs font-mono text-text-muted">Empty</span>
            ) : (
              state.readyQueue.map((pid) => {
                const p = state.processes[pid];
                const aged = p.effectivePriority !== p.priority;
                return (
                  <div
                    key={pid}
                    className="rounded border border-state-ready/40 bg-canvas px-2 py-1 font-mono text-xs tabular-nums flex items-center gap-1.5"
                  >
                    <span className="font-semibold text-state-ready">{pid}</span>
                    <span className="text-text-muted">
                      r:{p.remainingBurstTime}
                    </span>
                    <span
                      className={
                        aged ? 'text-state-blocked font-semibold' : 'text-text-muted'
                      }
                      title={
                        aged
                          ? `Aged from ${p.priority} to ${p.effectivePriority}`
                          : `Priority ${p.priority}`
                      }
                    >
                      p:{p.effectivePriority}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* BLOCKED (I/O) QUEUE */}
        <div className="rounded border border-border bg-elevated p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-state-blocked">
              Blocked (I/O)
            </span>
            <span className="font-mono text-xs tabular-nums text-text-muted">
              {state.blockedQueue.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 min-h-[38px] items-start">
            {state.blockedQueue.length === 0 ? (
              <span className="text-xs font-mono text-text-muted">Empty</span>
            ) : (
              state.blockedQueue.map((pid) => {
                const p = state.processes[pid];
                return (
                  <div
                    key={pid}
                    className="rounded border border-state-blocked/40 bg-canvas px-2 py-1 font-mono text-xs tabular-nums flex items-center gap-1.5"
                  >
                    <span className="font-semibold text-state-blocked">
                      {pid}
                    </span>
                    <span className="text-text-muted">
                      io:{p.remainingBurstTime}t
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* NEW & TERMINATED */}
        <div className="rounded border border-border bg-elevated p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
              New / Terminated
            </span>
            <span className="font-mono text-xs tabular-nums text-text-muted">
              {newProcs.length} / {terminatedProcs.length}
            </span>
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            <div className="flex flex-wrap gap-1 items-center">
              <span className="text-[10px] text-text-muted uppercase mr-1">
                NEW:
              </span>
              {newProcs.length === 0 ? (
                <span className="text-text-muted">—</span>
              ) : (
                newProcs.map((p) => (
                  <span
                    key={p.pid}
                    className="px-1.5 py-0.5 rounded-xs border border-border bg-canvas text-text-secondary"
                  >
                    {p.pid}@{p.arrivalTime}
                  </span>
                ))
              )}
            </div>
            <div className="flex flex-wrap gap-1 items-center">
              <span className="text-[10px] text-text-muted uppercase mr-1">
                DONE:
              </span>
              {terminatedProcs.length === 0 ? (
                <span className="text-text-muted">—</span>
              ) : (
                terminatedProcs.map((p) => (
                  <span
                    key={p.pid}
                    className="px-1.5 py-0.5 rounded-xs border border-border bg-canvas text-state-terminated"
                  >
                    {p.pid}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
