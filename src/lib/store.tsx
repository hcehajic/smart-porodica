import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as mock from './mockData';
import type { FamilyDocument, Member, ShoppingItem, Store } from './types';

/**
 * Privremeni lokalni sloj podataka (localStorage).
 * U fazi 2 ga zamjenjuje Firestore, a komponente ostaju iste jer koriste samo useFamily().
 */
interface FamilyState {
  members: Member[];
  documents: FamilyDocument[];
  stores: Store[];
  items: ShoppingItem[];
  me: Member;
  memberById: (id: string) => Member | undefined;
  addItem: (storeId: string, name: string) => void;
  toggleItem: (id: string) => void;
  addDocument: (doc: Omit<FamilyDocument, 'id'>) => void;
}

const KEY = 'smart-porodica:v1';
const Ctx = createContext<FamilyState | null>(null);

interface Saved {
  items: ShoppingItem[];
  documents: FamilyDocument[];
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    /* pokvareni podaci: krećemo od probnih */
  }
  return { items: mock.items, documents: mock.documents };
}

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(saved));
  }, [saved]);

  const memberById = useCallback((id: string) => mock.members.find((m) => m.id === id), []);
  const me = memberById(mock.currentMemberId)!;

  const addItem = useCallback((storeId: string, name: string) => {
    setSaved((s) => ({
      ...s,
      items: [
        { id: crypto.randomUUID(), storeId, name, addedBy: mock.currentMemberId, addedAt: Date.now(), done: false },
        ...s.items,
      ],
    }));
  }, []);

  const toggleItem = useCallback((id: string) => {
    setSaved((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));
  }, []);

  const addDocument = useCallback((doc: Omit<FamilyDocument, 'id'>) => {
    setSaved((s) => ({ ...s, documents: [...s.documents, { ...doc, id: crypto.randomUUID() }] }));
  }, []);

  const value = useMemo<FamilyState>(
    () => ({
      members: mock.members,
      stores: mock.stores,
      documents: saved.documents,
      items: saved.items,
      me,
      memberById,
      addItem,
      toggleItem,
      addDocument,
    }),
    [saved, me, memberById, addItem, toggleItem, addDocument],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFamily() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFamily mora biti unutar <FamilyProvider>');
  return v;
}
