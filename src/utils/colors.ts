export const PID_PALETTE = [
  { bg: '#38BDF8', text: '#0A0C10' }, // Sky
  { bg: '#10B981', text: '#0A0C10' }, // Emerald
  { bg: '#F59E0B', text: '#0A0C10' }, // Amber
  { bg: '#A78BFA', text: '#0A0C10' }, // Violet
  { bg: '#FB7185', text: '#0A0C10' }, // Coral
  { bg: '#2DD4BF', text: '#0A0C10' }, // Teal
  { bg: '#FBBF24', text: '#0A0C10' }, // Gold
  { bg: '#60A5FA', text: '#0A0C10' }, // Blue
] as const;

export function getPidColor(pid: string, pidOrder: string[]) {
  const index = pidOrder.indexOf(pid);
  const safeIndex = index >= 0 ? index : 0;
  return PID_PALETTE[safeIndex % PID_PALETTE.length];
}
