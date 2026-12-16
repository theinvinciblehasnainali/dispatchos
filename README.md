# DispatchOS — CPU Scheduling Simulator

An interactive, discrete-event **CPU Scheduling Simulator** built for an undergraduate Operating Systems course. DispatchOS models real OS process lifecycles, alternating CPU/I/O bursts, context-switch overhead, and starvation prevention via priority aging—designed for live classroom demonstrations and side-by-side policy comparison.

---

## Features

* **Core Scheduling Algorithms:**
  * **FCFS** — First-Come, First-Served (Non-Preemptive)
  * **SJF** — Shortest Job First (Non-Preemptive)
  * **SRTF** — Shortest Remaining Time First (Preemptive SJF)
  * **Priority** — Non-Preemptive & Preemptive (lower number = higher priority)
  * **Round Robin (RR)** — Configurable time quantum (`q >= 1`)
* **OS-Level Realism (Single-CPU):**
  * Full **5-state process lifecycle**: `NEW → READY → RUNNING → BLOCKED → TERMINATED`
  * Alternating **`[CPU, I/O, CPU, ...]`** burst sequences
  * Configurable **Context-Switch Overhead** ticks between different PIDs
  * Configurable **Priority Aging** to prevent starvation
  * Deterministic tie-breaking by earliest `arrivalTime`, then lowest `pid`
* **Interactive Analysis & Classroom UI:**
  * **Built-in Presets:** *Convoy Effect*, *Starvation Trap*, and *Mixed I/O vs. CPU-Bound*
  * **Workload Loader:** Manual table editor plus JSON and CSV import/export (up to 50 processes, 1–100 ticks per burst)
  * **Step-by-Step Playback:** Play/Pause, Step Forward (`+1`), Step Backward (`-1`), Reset, tick scrubber, and speed controls (`0.5x`–`4x`)
  * **Color-Coded Gantt Chart:** Distinct visual treatment for `EXEC`, `CONTEXT_SWITCH`, and `IDLE` slices with clickable ticks
  * **Live 5-State Queue Inspector:** Real-time `RUNNING`, `READY`, `BLOCKED`, `NEW`, and `TERMINATED` state at any tick
  * **Metrics & Compare All View:** Per-process `AT`, `CT`, `TAT`, `WT`, `RT`, aggregate KPIs (`Avg TAT`, `Avg WT`, `Avg RT`, `CPU Utilization`, `Throughput`), and a side-by-side benchmark across all 6 algorithms

---

## Architecture

* **Pure Simulation Engine (`src/engine/`):** 100% pure TypeScript with zero React or DOM imports. Accepts a validated workload and `SimConfig`, returning a deterministic tick-by-tick `trace` (`SimState[]`), `ganttSlices`, and `metrics`.
* **Frontend (`src/components/`, `src/utils/`):** React + TypeScript + Tailwind CSS v4.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run deterministic engine unit tests (Vitest)
npm test

# Type-check and build for production
npm run build
```

---

## License

This project is licensed under the [MIT License](LICENSE).
