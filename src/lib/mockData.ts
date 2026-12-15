import { addDays } from './dates';
import type { FamilyDocument, Member, ShoppingItem, Store } from './types';

/** Probni podaci dok se ne spoji Firebase. */
export const members: Member[] = [
  { id: 'harun', name: 'Harun', role: 'admin', tone: 'indigo', hasAccount: true },
  { id: 'supruga', name: 'Supruga', role: 'admin', tone: 'coral', hasAccount: true },
  { id: 'emin', name: 'Emin', role: 'child', tone: 'sky', hasAccount: false },
  { id: 'lejla', name: 'Lejla', role: 'child', tone: 'grape', hasAccount: false },
];

const today = new Date();

export const documents: FamilyDocument[] = [
  { id: 'd1', kind: 'passport', title: 'Pasoš', ownerId: 'harun', expiresOn: addDays(today, 34) },
  { id: 'd2', kind: 'driving-licence', title: 'Vozačka dozvola', ownerId: 'supruga', expiresOn: addDays(today, 78) },
  { id: 'd3', kind: 'id-card', title: 'Lična karta', ownerId: 'harun', expiresOn: addDays(today, 1000) },
  { id: 'd4', kind: 'passport', title: 'Pasoš', ownerId: 'emin', expiresOn: addDays(today, 540) },
  { id: 'd5', kind: 'health-card', title: 'Zdravstvena knjižica', ownerId: 'lejla', expiresOn: addDays(today, 120) },
  { id: 'd6', kind: 'car-registration', title: 'Registracija auta', ownerId: 'family', expiresOn: addDays(today, 65) },
];

export const stores: Store[] = [
  { id: 'bingo', name: 'Bingo', tone: 'sun' },
  { id: 'konzum', name: 'Konzum', tone: 'sky' },
  { id: 'apoteka', name: 'Apoteka', tone: 'mint' },
  { id: 'dm', name: 'DM', tone: 'grape' },
];

const t = Date.now();
let n = 0;
const item = (storeId: string, name: string, addedBy: string, note?: string, done = false): ShoppingItem => ({
  id: `i${++n}`,
  storeId,
  name,
  note,
  addedBy,
  addedAt: t - n * 60_000,
  done,
});

export const items: ShoppingItem[] = [
  item('bingo', 'Mlijeko 2,8%', 'supruga', '2 kom'),
  item('bingo', 'Hljeb', 'supruga', '1 kom'),
  item('bingo', 'Jaja', 'harun', '10 kom'),
  item('bingo', 'Paradajz', 'supruga', '1 kg'),
  item('bingo', 'Deterdžent za suđe', 'supruga', 'onaj zeleni'),
  item('bingo', 'Kafa', 'harun', '2 × 100 g'),
  item('bingo', 'Banane', 'supruga', undefined, true),
  item('konzum', 'Piletina', 'supruga', '1 kg'),
  item('konzum', 'Riža', 'harun'),
  item('konzum', 'Jogurt', 'supruga', '4 kom'),
  item('apoteka', 'Sirup za kašalj', 'supruga', 'za Lejlu'),
  item('apoteka', 'Vitamin D', 'harun'),
  item('dm', 'Pelene vel. 5', 'supruga'),
];

/** Ko je trenutno prijavljen (dok nema prave prijave). */
export const currentMemberId = 'harun';
