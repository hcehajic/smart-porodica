export const MONTHS = [
  'januar',
  'februar',
  'mart',
  'april',
  'maj',
  'juni',
  'juli',
  'august',
  'septembar',
  'oktobar',
  'novembar',
  'decembar',
];

export const MONTHS_GENITIVE = [
  'januara',
  'februara',
  'marta',
  'aprila',
  'maja',
  'juna',
  'jula',
  'augusta',
  'septembra',
  'oktobra',
  'novembra',
  'decembra',
];

export const WEEKDAYS = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];

export const WEEKDAYS_SHORT = ['NED', 'PON', 'UTO', 'SRI', 'ČET', 'PET', 'SUB'];

export function toIsoDate(e) {
  return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function parseIsoDate(e) {
  let [t, n, r] = e.split('-').map(Number);
  return new Date(t, n - 1, r);
}

export function addDays(e, t) {
  let n = new Date(e);
  n.setDate(n.getDate() + t);
  return n;
}

export function startOfDay(e) {
  let t = new Date(e);
  t.setHours(0, 0, 0, 0);
  return t;
}

export function sameDay(e, t) {
  return e.getFullYear() === t.getFullYear() && e.getMonth() === t.getMonth() && e.getDate() === t.getDate();
}

export function daysUntil(e) {
  let t = parseIsoDate(e).getTime() - startOfDay(new Date()).getTime();
  return Math.round(t / 86400000);
}

export function formatDate(e) {
  if (!e) {
    return '—';
  }
  let t = parseIsoDate(e.slice(0, 10));
  return `${String(t.getDate()).padStart(2, '0')}.${String(t.getMonth() + 1).padStart(2, '0')}.${t.getFullYear()}`;
}

export function formatDayMonth(e) {
  let t = parseIsoDate(e.slice(0, 10));
  return `${String(t.getDate()).padStart(2, '0')}.${String(t.getMonth() + 1).padStart(2, '0')}.`;
}

export function formatTime(e) {
  let t = new Date(e);
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

export function formatLongDate(e) {
  return `${WEEKDAYS[e.getDay()]}, ${e.getDate()}. ${MONTHS[e.getMonth()]}`;
}

export function dayWord(e) {
  if (e % 10 == 1 && e % 100 != 11) {
    return 'dan';
  }
  return 'dana';
}

export function relativeDays(e) {
  if (e === 0) {
    return 'danas';
  }
  if (e === 1) {
    return 'sutra';
  }
  if (e === -1) {
    return 'jučer';
  }
  if (e > 0) {
    if (e > 60) {
      return `za ${Math.round(e / 30)} mj.`;
    }
    return `za ${e} ${dayWord(e)}`;
  }
  let t = -e;
  if (t > 60) {
    return `prije ${Math.round(t / 30)} mj.`;
  }
  return `prije ${t} ${dayWord(t)}`;
}

export function deadlineStatus(e, t = 30) {
  if (!e) {
    return 'none';
  }
  let n = daysUntil(e);
  if (n < 0) {
    return 'bad';
  }
  if (n <= t) {
    return 'warn';
  }
  return 'ok';
}

export function ageLabel(birth_date) {
  if (!birth_date) {
    return '';
  }
  let t = parseIsoDate(birth_date);
  let date = new Date();
  let r = (date.getFullYear() - t.getFullYear()) * 12 + date.getMonth() - t.getMonth();
  if (date.getDate() < t.getDate()) {
    r--;
  }
  if (r < 24) {
    return `${Math.max(0, r)} mj.`;
  }
  return `${Math.floor(r / 12)} god.`;
}

export function ageYears(birth_date) {
  if (!birth_date) {
    return null;
  }
  let t = parseIsoDate(birth_date);
  let date = new Date();
  let r = date.getFullYear() - t.getFullYear();
  if (date.getMonth() < t.getMonth() || (date.getMonth() === t.getMonth() && date.getDate() < t.getDate())) {
    r--;
  }
  return r;
}

export function greeting() {
  let e = new Date().getHours();
  if (e < 11) {
    return 'Dobro jutro';
  }
  if (e < 18) {
    return 'Dobar dan';
  }
  return 'Dobro veče';
}

export function formatNumber(e, t = 0) {
  let n = e < 0;
  let [r, i] = Math.abs(e).toFixed(t).split('.');
  let a = r.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n ? '-' : '') + a + (i ? `,${i}` : '');
}

export function formatMoney(e) {
  if (e == null) {
    return '—';
  }
  let t = Number(e);
  return formatNumber(t, t % 1 ? 2 : 0);
}
