<div align="center">

<img src="public/favicon.svg" alt="DispatchOS Logo" width="72" height="72" />

# DispatchOS

**Discrete-Event CPU Scheduling Simulator for Operating Systems**

<p>
  <a href="https://dispatchos-sim-pbl.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-dispatchos--sim--pbl.vercel.app-10B981?style=flat-square" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/Status-Production-38BDF8?style=flat-square" alt="Production Status" />
  <img src="https://img.shields.io/badge/Tests-16%2F16%20passing-10B981?style=flat-square" alt="Vitest Passing" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-94A3B8?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
</p>

<p>
  <a href="https://dispatchos-sim-pbl.vercel.app"><strong>Launch Live App</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting Started</a>
</p>

</div>

---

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
  * **Classroom Shortcuts:** `Space` (Play/Pause), `←` / `→` (Step `-1` / `+1`), `R` / `Home` (Reset), `T` (Dark / Projector Light theme)
  * **Color-Coded Gantt Chart:** Distinct visual treatment for `EXEC`, `CONTEXT_SWITCH`, and `IDLE` slices with clickable ticks
  * **Live 5-State Queue Inspector:** Real-time `RUNNING`, `READY`, `BLOCKED`, `NEW`, and `TERMINATED` state at any tick
  * **Metrics & Compare All View:** Per-process `AT`, `CT`, `TAT`, `WT`, `RT`, aggregate KPIs (`Avg TAT`, `Avg WT`, `Avg RT`, `CPU Utilization`, `Throughput`), and a side-by-side benchmark across all 6 algorithms
  * **Persistent Preferences:** Saves workload table, scheduler configuration, theme, view mode, and playback speed in `localStorage`

---

## Architecture

* **Pure Simulation Engine (`src/engine/`):** 100% pure TypeScript with zero React or DOM imports. Accepts a validated workload and `SimConfig`, returning a deterministic tick-by-tick `trace` (`SimState[]`), `ganttSlices`, and `metrics`.
* **Frontend (`src/components/`, `src/utils/`):** React 19 + TypeScript + Tailwind CSS v4 with a custom accessible policy dropdown, Dark / Projector Light themes, and a Kernel Telemetry / Logic Analyzer layout.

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
