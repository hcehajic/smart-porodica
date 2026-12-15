import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as mock from './mockData';
import { FamilyCtx, nextTone, type FamilyState } from './familyContext';
import type { FamilyDocument, Member, ShoppingItem } from './types';

export { useFamily } from './familyContext';

/**
 * Probni način: podaci samo na ovom uređaju (localStorage).
 * Koristi se dok Firebase ključevi nisu podešeni.
 */
const KEY = 'smart-porodica:v1';

interface Saved {
  items: ShoppingItem[];
  documents: FamilyDocument[];
  extraMembers?: Member[];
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

export function LocalFamilyProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(saved));
  }, [saved]);

  const members = useMemo(() => [...mock.members, ...(saved.extraMembers ?? [])], [saved.extraMembers]);
  const memberById = useCallback((id: string) => members.find((m) => m.id === id), [members]);
  const me = members.find((m) => m.id === mock.currentMemberId)!;

  const value = useMemo<FamilyState>(
    () => ({
      mode: 'local',
      familyName: 'Naša porodica',
      members,
      stores: mock.stores,
      documents: saved.documents,
      items: saved.items,
      me,
      isAdmin: true,
      memberById,
      addItem: (storeId, name) =>
        setSaved((s) => ({
          ...s,
          items: [
            { id: crypto.randomUUID(), storeId, name, addedBy: me.id, addedAt: Date.now(), done: false },
            ...s.items,
          ],
        })),
      toggleItem: (id) => setSaved((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) })),
      addDocument: (doc) => setSaved((s) => ({ ...s, documents: [...s.documents, { ...doc, id: crypto.randomUUID() }] })),
      addChild: (name) =>
        setSaved((s) => ({
          ...s,
          extraMembers: [
            ...(s.extraMembers ?? []),
            { id: crypto.randomUUID(), name, role: 'child', tone: nextTone(members), hasAccount: false },
          ],
        })),
      createInvite: async () => 'K7P42Q',
    }),
    [saved, me, members, memberById],
  );

  return <FamilyCtx.Provider value={value}>{children}</FamilyCtx.Provider>;
}
