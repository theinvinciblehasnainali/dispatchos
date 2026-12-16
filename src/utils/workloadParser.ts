import type { ProcessInput } from '../engine';

export function parseBurstsString(raw: string): number[] {
  const parts = raw
    .split(/[,\s;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Bursts cannot be empty.');
  }
  return parts.map((part) => {
    const num = Number(part);
    if (!Number.isInteger(num)) {
      throw new Error(`Invalid burst value "${part}". Must be an integer.`);
    }
    return num;
  });
}

export function parseWorkloadJson(text: string): ProcessInput[] {
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error('JSON workload must be an array of process objects.');
  }
  return parsed.map((item, idx) => {
    if (typeof item !== 'object' || item === null) {
      throw new Error(`Invalid process object at index ${idx}.`);
    }
    const obj = item as Record<string, unknown>;
    const pid = String(obj.pid ?? '').trim();
    const arrivalTime = Number(obj.arrivalTime);
    const priority = Number(obj.priority ?? 1);
    const bursts = Array.isArray(obj.bursts)
      ? obj.bursts.map((b) => Number(b))
      : typeof obj.bursts === 'string'
        ? parseBurstsString(obj.bursts)
        : [];
    return { pid, arrivalTime, priority, bursts };
  });
}

export function parseWorkloadCsv(text: string): ProcessInput[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error('CSV input is empty.');
  }

  // Skip header row if present
  const startIdx = lines[0].toLowerCase().startsWith('pid') ? 1 : 0;
  const processes: ProcessInput[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    // Format: pid,arrivalTime,priority,bursts (semicolon or space separated, e.g. P1,0,1,4;2;3)
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 4) {
      throw new Error(
        `CSV line ${i + 1} must have 4 columns: pid,arrivalTime,priority,bursts (e.g. P1,0,1,4;2;3).`,
      );
    }
    const [pid, atRaw, prioRaw, ...rest] = cols;
    const burstsRaw = rest.join(';');
    processes.push({
      pid,
      arrivalTime: Number(atRaw),
      priority: Number(prioRaw),
      bursts: parseBurstsString(burstsRaw),
    });
  }

  return processes;
}
