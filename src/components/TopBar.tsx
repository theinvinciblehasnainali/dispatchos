import type { SchedulingAlgorithm } from '../engine';
import { ALGORITHM_SHORT_LABELS } from '../utils/presets';

export type ViewMode = 'SINGLE' | 'COMPARE';
export type ThemeMode = 'dark' | 'light';

interface TopBarProps {
  algorithm: SchedulingAlgorithm;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  currentTick: number;
  totalTicks: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onSeekTick: (tick: number) => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  hasError: boolean;
}

const SPEEDS = [0.5, 1, 2, 4];

export function TopBar({
  algorithm,
  viewMode,
  onViewModeChange,
  theme,
  onToggleTheme,
  currentTick,
  totalTicks,
  isPlaying,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  onSeekTick,
  playbackSpeed,
  onSpeedChange,
  hasError,
}: TopBarProps) {
  return (
    <header className="border-b border-border bg-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
      {/* Left: Identity & Active Policy */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-xs bg-state-running" />
          <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-text-primary">
            DispatchOS
          </h1>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded border border-border bg-elevated text-state-ready">
          {ALGORITHM_SHORT_LABELS[algorithm]}
        </span>
        <div className="flex items-center rounded border border-border bg-canvas p-0.5 ml-2">
          <button
            type="button"
            onClick={() => onViewModeChange('SINGLE')}
            className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
              viewMode === 'SINGLE'
                ? 'bg-elevated text-text-primary border border-border-strong'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Single Trace
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('COMPARE')}
            className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
              viewMode === 'COMPARE'
                ? 'bg-elevated text-text-primary border border-border-strong'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Compare All
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          title="Toggle Dark / Projector Light theme (T)"
          className="px-2.5 py-1 text-xs font-medium rounded border border-border bg-elevated text-text-secondary hover:text-text-primary hover:border-border-strong cursor-pointer"
        >
          {theme === 'dark' ? 'Projector' : 'Dark'}
        </button>
      </div>

      {/* Center/Right: Transport Controls & Telemetry Tick Counter */}
      {viewMode === 'SINGLE' && (
        <div className="flex flex-wrap items-center gap-3">
          {/* Transport Buttons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onReset}
              disabled={hasError || currentTick === 0}
              title="Reset to tick 0 (R)"
              className="px-2.5 py-1.5 text-xs font-medium rounded border border-border bg-elevated text-text-secondary hover:text-text-primary hover:border-border-strong disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onStepBack}
              disabled={hasError || currentTick <= 0}
              title="Step Backward (-1 tick) [←]"
              className="px-2.5 py-1.5 text-xs font-mono font-medium rounded border border-border bg-elevated text-text-primary hover:border-border-strong disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              -1
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={hasError || totalTicks === 0}
              title="Play / Pause [Space]"
              className={`px-3.5 py-1.5 text-xs font-medium rounded border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isPlaying
                  ? 'border-state-blocked bg-state-blocked/15 text-state-blocked'
                  : 'border-state-running bg-state-running/15 text-state-running hover:bg-state-running/25'
              }`}
            >
              {isPlaying ? 'Pause' : currentTick >= totalTicks ? 'Replay' : 'Play'}
            </button>
            <button
              type="button"
              onClick={onStepForward}
              disabled={hasError || currentTick >= totalTicks}
              title="Step Forward (+1 tick) [→]"
              className="px-2.5 py-1.5 text-xs font-mono font-medium rounded border border-border bg-elevated text-text-primary hover:border-border-strong disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              +1
            </button>
          </div>

          {/* Scrubber */}
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={Math.max(0, totalTicks)}
              value={currentTick}
              disabled={hasError || totalTicks === 0}
              onChange={(e) => onSeekTick(Number(e.target.value))}
              aria-label="Simulation tick scrubber"
              className="w-28 sm:w-40 accent-state-running cursor-pointer"
            />
          </div>

          {/* Speed Selector */}
          <div className="flex items-center rounded border border-border bg-canvas p-0.5">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange(s)}
                className={`px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded-xs cursor-pointer ${
                  playbackSpeed === s
                    ? 'bg-elevated text-state-ready border border-border-strong'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Tick Readout */}
          <div className="px-3 py-1 rounded border border-border bg-canvas font-mono tabular-nums text-sm text-text-primary">
            <span className="text-text-muted text-xs mr-1.5">TICK</span>
            <span className="font-semibold text-state-running">
              {String(currentTick).padStart(2, '0')}
            </span>
            <span className="text-text-muted mx-1">/</span>
            <span className="text-text-secondary">
              {String(totalTicks).padStart(2, '0')}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
