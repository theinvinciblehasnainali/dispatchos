import { useEffect, useRef, useState } from 'react';
import type { SchedulingAlgorithm } from '../engine';
import { ALGORITHM_LABELS, ALGORITHM_SHORT_LABELS } from '../utils/presets';

interface PolicySelectProps {
  value: SchedulingAlgorithm;
  onChange: (next: SchedulingAlgorithm) => void;
}

const POLICY_OPTIONS: Array<{
  value: SchedulingAlgorithm;
  tag: string;
}> = [
  { value: 'FCFS', tag: 'NON-PREEMPT' },
  { value: 'SJF', tag: 'NON-PREEMPT' },
  { value: 'SRTF', tag: 'PREEMPTIVE' },
  { value: 'PRIORITY_NP', tag: 'NON-PREEMPT' },
  { value: 'PRIORITY_P', tag: 'PREEMPTIVE' },
  { value: 'RR', tag: 'QUANTUM' },
];

export function PolicySelect({ value, onChange }: PolicySelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(() =>
    Math.max(
      0,
      POLICY_OPTIONS.findIndex((o) => o.value === value),
    ),
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(
          Math.max(
            0,
            POLICY_OPTIONS.findIndex((o) => o.value === value),
          ),
        );
      } else {
        setHighlightedIndex((prev) => (prev + 1) % POLICY_OPTIONS.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex(
          (prev) => (prev - 1 + POLICY_OPTIONS.length) % POLICY_OPTIONS.length,
        );
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (open) {
        e.preventDefault();
        onChange(POLICY_OPTIONS[highlightedIndex].value);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Scheduling Algorithm"
        onClick={() => {
          setHighlightedIndex(
            Math.max(
              0,
              POLICY_OPTIONS.findIndex((o) => o.value === value),
            ),
          );
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className="w-full flex items-center justify-between gap-2 rounded border border-border bg-elevated px-2.5 py-1.5 text-left text-[13px] text-text-primary hover:border-border-strong focus:outline-none focus:border-border-strong cursor-pointer"
      >
        <span className="truncate font-medium">{ALGORITHM_LABELS[value]}</span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[10px] text-state-ready">
            {ALGORITHM_SHORT_LABELS[value]}
          </span>
          <svg
            className={`w-3.5 h-3.5 text-text-muted transition-transform ${
              open ? 'rotate-180' : ''
            }`}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Scheduling Policies"
          className="absolute z-30 mt-1 w-full rounded border border-border-strong bg-panel py-1"
        >
          {POLICY_OPTIONS.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs cursor-pointer ${
                  isHighlighted ? 'bg-elevated' : ''
                } ${isSelected ? 'text-state-running font-medium' : 'text-text-primary'}`}
              >
                <span className="truncate">{ALGORITHM_LABELS[opt.value]}</span>
                <span className="font-mono text-[10px] text-text-muted shrink-0">
                  {opt.tag}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
