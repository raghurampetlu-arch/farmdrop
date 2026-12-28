export interface RelayDayInfo {
  date: string;
  label: string;
  kg: number;
  count: number;
  status: 'open' | 'filling' | 'full';
}

// Relay thresholds: districts are sized so a single-day load over 1200 kg is
// oversupplied, 500-1200 kg is filling up, below that the slot is open demand.
export function classifyLoad(kg: number): 'open' | 'filling' | 'full' {
  if (kg >= 1200) return 'full';
  if (kg >= 500) return 'filling';
  return 'open';
}

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function next7Days(): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    out.push(dayKey(d));
  }
  return out;
}

// Database dates are plain 'YYYY-MM-DD'; parse as local days, not UTC midnight.
export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}