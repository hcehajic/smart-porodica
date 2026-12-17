import { ageYears } from '../../lib/format';

export const KID_MODULES = [
  {
    k: 'njega',
    short: 'Njega',
    label: 'Njega bebe',
    sub: 'hranjenje, spavanje, pelene',
    bg: 'var(--coral-soft)',
    fg: '#8A3A00',
  },
  {
    k: 'rast',
    short: 'Rast',
    label: 'Rast i prve stvari',
    sub: 'težina, visina, prvi zubić…',
    bg: 'var(--ok-bg)',
    fg: 'var(--ok-fg)',
  },
  {
    k: 'vrtic',
    short: 'Vrtić',
    label: 'Vrtić / jaslice',
    sub: 'šta ponijeti',
    bg: '#FFF3C4',
    fg: '#7A5A00',
  },
  {
    k: 'skola',
    short: 'Škola',
    label: 'Škola',
    sub: 'raspored, kontrolni, ocjene',
    bg: '#E3EEFF',
    fg: '#1A4F9C',
  },
  {
    k: 'zadaci',
    short: 'Zadaci',
    label: 'Kućni zadaci',
    sub: 'bodovi i nagrade',
    bg: 'var(--violet-soft)',
    fg: 'var(--violet-ink)',
  },
];

export function isKid(e) {
  let t = ageYears(e.birth_date);
  if (t === null) {
    return e.role === 'child';
  }
  return t < 18;
}

export function defaultKidModules(e) {
  let t = ageYears(e.birth_date);
  if (t === null) {
    return ['rast'];
  }
  if (t < 1) {
    return ['njega', 'rast'];
  }
  if (t < 3) {
    return ['njega', 'rast', 'vrtic'];
  }
  if (t < 6) {
    return ['vrtic', 'rast', 'zadaci'];
  }
  return ['skola', 'zadaci'];
}

export function kidModules(e) {
  return e.child_modules ?? defaultKidModules(e);
}

export function kidModulesLabel(e) {
  return kidModules(e)
    .map((e) => KID_MODULES.find((t) => t.k === e).short)
    .join(' · ');
}
