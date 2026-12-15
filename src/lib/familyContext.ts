import { createContext, useContext } from 'react';
import type { Tone } from '../ui/tone';
import type { FamilyDocument, Member, Role, ShoppingItem, Store } from './types';

/** Sve što ekrani trebaju od podataka. Isto sučelje za probni način i za Firebase. */
export interface FamilyState {
  mode: 'local' | 'firebase';
  familyName: string;
  members: Member[];
  documents: FamilyDocument[];
  stores: Store[];
  items: ShoppingItem[];
  me: Member;
  isAdmin: boolean;
  memberById: (id: string) => Member | undefined;
  addItem: (storeId: string, name: string) => void;
  toggleItem: (id: string) => void;
  addDocument: (doc: Omit<FamilyDocument, 'id'>) => void;
  addChild: (name: string) => void;
  /** Admin uklanja člana (ili dijete) iz porodice. */
  removeMember: (id: string) => Promise<void>;
  setRole: (id: string, role: Role) => void;
  /** Prijavljeni član sam izlazi iz porodice. */
  leaveFamily: () => Promise<void>;
  addStore: (name: string, tone: Tone) => Promise<string>;
  updateStore: (id: string, patch: { name?: string; tone?: Tone }) => void;
  /** Briše radnju i sve njene stavke. */
  deleteStore: (id: string) => void;
  createInvite: () => Promise<string>;
}

export const FamilyCtx = createContext<FamilyState | null>(null);

export function useFamily() {
  const v = useContext(FamilyCtx);
  if (!v) throw new Error('useFamily mora biti unutar providera porodice');
  return v;
}

export const TONES = ['indigo', 'coral', 'sky', 'grape', 'mint', 'sun'] as const;

/** Prva boja koju niko u porodici još nema. */
export function nextTone(members: Member[]) {
  return TONES.find((t) => !members.some((m) => m.tone === t)) ?? TONES[members.length % TONES.length];
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode(len = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
