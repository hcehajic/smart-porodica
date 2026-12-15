import type { Tone } from '../ui/tone';

export type Role = 'admin' | 'member' | 'child';

export interface Member {
  id: string;
  name: string;
  role: Role;
  tone: Tone;
  /** Ima li član svoj nalog i telefon (djeca često nemaju). Za članove s nalogom id = Firebase uid. */
  hasAccount: boolean;
}

export type DocumentKind = 'passport' | 'id-card' | 'driving-licence' | 'health-card' | 'car-registration' | 'other';

export interface FamilyDocument {
  id: string;
  kind: DocumentKind;
  title: string;
  ownerId: string; // Member.id ili 'family'
  expiresOn: string; // YYYY-MM-DD
  note?: string;
}

export interface Store {
  id: string;
  name: string;
  tone: Tone;
  order?: number;
}

export interface ShoppingItem {
  id: string;
  storeId: string;
  name: string;
  note?: string;
  addedBy: string; // Member.id
  addedAt: number;
  done: boolean;
}
