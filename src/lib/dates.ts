const DAY = 24 * 60 * 60 * 1000;

/** Broj dana od danas do datuma (YYYY-MM-DD). Negativno = već isteklo. */
export function daysUntil(isoDate: string, today = new Date()): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - now) / DAY);
}

/** Dokument "uskoro ističe" ako ističe za 90 dana ili manje. */
export const SOON_DAYS = 90;

export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d}. ${m}. ${y}.`;
}

/** Kratak opis preostalog vremena, npr. "za 34 dana", "2 god.", "isteklo". */
export function remainingLabel(days: number): string {
  if (days < 0) return 'isteklo';
  if (days === 0) return 'danas';
  if (days === 1) return 'sutra';
  if (days <= SOON_DAYS) return `za ${days} ${dani(days)}`;
  const months = Math.round(days / 30.4);
  if (months < 18) return `${months} mj.`;
  const years = Math.round((days / 365) * 2) / 2;
  return `${String(years).replace('.', ',')} god.`;
}

function dani(n: number) {
  const last = n % 10;
  const lastTwo = n % 100;
  return last === 1 && lastTwo !== 11 ? 'dan' : 'dana';
}

export function addDays(base: Date, days: number): string {
  const d = new Date(base.getTime() + days * DAY);
  return d.toISOString().slice(0, 10);
}
