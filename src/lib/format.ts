const pad = (n: number) => String(n).padStart(2, '0');

/** 128659.16 → "128,659.16" */
export function money(n: number, decimals = 2) {
  const neg = n < 0;
  const [int, dec] = Math.abs(n).toFixed(decimals).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '−' : ''}${grouped}${decimals ? `.${dec}` : ''}`;
}

/** 5000 → "+5,000.00", -3500 → "−3,500.00" */
export function signedMoney(n: number) {
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${money(Math.abs(n))}`;
}

/** Whole numbers with commas: 1000000 → "1,000,000" */
export const whole = (n: number) => money(n, 0);

/** "1,000.50" → 1000.5; returns NaN for empty input */
export function parseAmount(s: string) {
  const clean = s.replace(/[^0-9.]/g, '');
  return clean ? Number(clean) : NaN;
}

/** Keeps digits, one dot and up to two decimals, and adds commas while typing. */
export function formatAmountInput(s: string) {
  const clean = s.replace(/[^0-9.]/g, '');
  const [int, ...rest] = clean.split('.');
  const dec = rest.join('').slice(0, 2);
  const grouped = (int.replace(/^0+(?=\d)/, '') || (rest.length ? '0' : '')).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rest.length ? `${grouped}.${dec}` : grouped;
}

export const date = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${pad(x.getDate())}.${pad(x.getMonth() + 1)}.${x.getFullYear()}`;
};

export const time = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

export const dateTime = (d: Date | string) => `${date(d)} · ${time(d)}`;

/** Last 3 digits for the "№…593" style */
export const shortNo = (id: string) => `№…${id.slice(-3)}`;

export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export type PeriodKind = 'today' | 'week' | 'month' | 'custom';
export type Period = { kind: PeriodKind; from: Date; to: Date };

export function makePeriod(kind: Exclude<PeriodKind, 'custom'>): Period {
  const now = new Date();
  const days = kind === 'today' ? 0 : kind === 'week' ? 6 : 29;
  const from = startOfDay(new Date(now.getTime() - days * 86400000));
  return { kind, from, to: endOfDay(now) };
}

export function periodLabel(p: Period) {
  return p.kind === 'today' ? date(p.from) : `${date(p.from)} – ${date(p.to)}`;
}

/** Random id for Idempotency-Key headers */
export function newKey() {
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-4${s.slice(13, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
