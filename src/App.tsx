import { useEffect, useMemo, useState } from 'react';
import {
  runSimulation,
  type ProcessInput,
  type SimConfig,
  type SimulationResult,
} from './engine';
import { CompareAllView } from './components/CompareAllView';
import { GanttChart } from './components/GanttChart';
import { MetricsPanel } from './components/MetricsPanel';
import { QueueInspector } from './components/QueueInspector';
import { TopBar, type ThemeMode, type ViewMode } from './components/TopBar';
import { WorkloadRail } from './components/WorkloadRail';
import { WORKLOAD_PRESETS } from './utils/presets';

const INITIAL_PRESET = WORKLOAD_PRESETS[2]; // Mixed I/O vs CPU-Bound showcases full 5-state realism

export default function App() {
  const [processes, setProcesses] = useState<ProcessInput[]>(() =>
    INITIAL_PRESET.processes.map((p) => ({ ...p, bursts: [...p.bursts] })),
  );

  const [config, setConfig] = useState<SimConfig>({
    algorithm: INITIAL_PRESET.recommendedAlgorithm,
    quantum: INITIAL_PRESET.configOverrides?.quantum ?? 2,
    contextSwitchTicks: INITIAL_PRESET.configOverrides?.contextSwitchTicks ?? 1,
    agingEnabled: INITIAL_PRESET.configOverrides?.agingEnabled ?? false,
    agingThreshold: INITIAL_PRESET.configOverrides?.agingThreshold ?? 5,
  });

  const [viewMode, setViewMode] = useState<ViewMode>('SINGLE');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('dispatchos-theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [currentTick, setCurrentTick] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('dispatchos-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const { simulation, validationError } = useMemo<{
    simulation: SimulationResult | null;
    validationError: string | null;
  }>(() => {
    try {
      const sim = runSimulation(processes, config);
      return { simulation: sim, validationError: null };
    } catch (err) {
      return {
        simulation: null,
        validationError:
          err instanceof Error ? err.message : 'Invalid simulation input.',
      };
    }
  }, [processes, config]);

  const totalTicks = simulation?.metrics.totalTicks ?? 0;

  // Clamp currentTick if workload/config shrinks totalTicks
  useEffect(() => {
    setCurrentTick((prev) => Math.min(prev, totalTicks));
  }, [totalTicks]);

  // Playback interval timer
  useEffect(() => {
    if (!isPlaying || !simulation || totalTicks === 0) return;
    if (currentTick >= totalTicks) {
      setIsPlaying(false);
      return;
    }

    const intervalMs = Math.max(80, Math.round(500 / playbackSpeed));
    const timer = window.setInterval(() => {
      setCurrentTick((prev) => {
        if (prev + 1 >= totalTicks) {
          setIsPlaying(false);
          return totalTicks;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, playbackSpeed, totalTicks, simulation, currentTick]);

  const pidOrder = useMemo(() => processes.map((p) => p.pid), [processes]);

  const currentSimState = useMemo(() => {
    if (!simulation || simulation.trace.length === 0) return null;
    const idx = Math.min(currentTick, simulation.trace.length - 1);
    return simulation.trace[idx];
  }, [simulation, currentTick]);

  const handleTogglePlay = () => {
    if (totalTicks === 0) return;
    if (currentTick >= totalTicks) {
      setCurrentTick(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  // Classroom keyboard shortcuts: Space (Play/Pause), Left/Right (Step -1/+1), R (Reset), T (Theme)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
        return;
      }

      if (viewMode !== 'SINGLE' || validationError || totalTicks === 0) return;

      if (e.key === ' ') {
        e.preventDefault();
        if (currentTick >= totalTicks) {
          setCurrentTick(0);
          setIsPlaying(true);
        } else {
          setIsPlaying((p) => !p);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTick((t) => Math.max(0, t - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTick((t) => Math.min(totalTicks, t + 1));
      } else if (e.key === 'r' || e.key === 'R' || e.key === 'Home') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTick(0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, validationError, totalTicks, currentTick]);

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col">
      <TopBar
        algorithm={config.algorithm}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          setIsPlaying(false);
          setViewMode(mode);
        }}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        currentTick={currentTick}
        totalTicks={totalTicks}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onStepBack={() => {
          setIsPlaying(false);
          setCurrentTick((t) => Math.max(0, t - 1));
        }}
        onStepForward={() => {
          setIsPlaying(false);
          setCurrentTick((t) => Math.min(totalTicks, t + 1));
        }}
        onReset={() => {
          setIsPlaying(false);
          setCurrentTick(0);
        }}
        onSeekTick={(tick) => {
          setIsPlaying(false);
          setCurrentTick(tick);
        }}
        playbackSpeed={playbackSpeed}
        onSpeedChange={setPlaybackSpeed}
        hasError={Boolean(validationError)}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <WorkloadRail
          config={config}
          onConfigChange={(next) => {
            setIsPlaying(false);
            setConfig(next);
          }}
          processes={processes}
          onProcessesChange={(next) => {
            setIsPlaying(false);
            setCurrentTick(0);
            setProcesses(next);
          }}
          validationError={validationError}
        />

        <main className="flex-1 p-4 space-y-4 overflow-y-auto">
          {validationError ? (
            <div className="rounded-md border border-state-cs bg-state-cs/10 p-4 text-sm text-state-cs">
              <strong>Workload / Configuration Error:</strong> {validationError}
            </div>
          ) : viewMode === 'COMPARE' ? (
            <CompareAllView
              processes={processes}
              baseConfig={config}
              pidOrder={pidOrder}
              onSelectAlgorithm={(alg) => {
                setConfig((prev) => ({ ...prev, algorithm: alg }));
                setViewMode('SINGLE');
                setCurrentTick(0);
              }}
            />
          ) : (
            <>
              <GanttChart
                slices={simulation?.ganttSlices ?? []}
                totalTicks={totalTicks}
                currentTick={currentTick}
                pidOrder={pidOrder}
                onSelectTick={(tick) => {
                  setIsPlaying(false);
                  setCurrentTick(tick);
                }}
              />
              <QueueInspector state={currentSimState} pidOrder={pidOrder} />
              <MetricsPanel
                metrics={simulation?.metrics ?? null}
                pidOrder={pidOrder}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
