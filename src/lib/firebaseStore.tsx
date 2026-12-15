import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { callApi, db } from './firebase';
import { FamilyCtx, nextTone, randomCode, type FamilyState } from './familyContext';
import type { FamilyDocument, Member, ShoppingItem, Store } from './types';

type WithTime<T> = Omit<T, 'addedAt'> & { addedAt?: Timestamp | null };

/** Pravi podaci iz Firestorea, uživo za sve članove porodice. */
export function FirebaseFamilyProvider({ familyId, uid, children }: { familyId: string; uid: string; children: ReactNode }) {
  const [familyName, setFamilyName] = useState('Naša porodica');
  const [members, setMembers] = useState<Member[] | null>(null);
  const [documents, setDocuments] = useState<FamilyDocument[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [items, setItems] = useState<ShoppingItem[]>([]);

  useEffect(() => {
    const f = doc(db!, 'families', familyId);
    const subs = [
      onSnapshot(f, (s) => setFamilyName((s.data()?.name as string) ?? 'Naša porodica')),
      onSnapshot(
        collection(f, 'members'),
        (s) => setMembers(s.docs.map((d) => ({ ...(d.data() as Member), id: d.id }))),
        // Kad te admin ukloni, pravila ti zabrane čitanje: tretiraj to kao "nisi više član".
        (e) => {
          if (e.code === 'permission-denied') setMembers([]);
        },
      ),
      onSnapshot(collection(f, 'documents'), (s) =>
        setDocuments(s.docs.map((d) => ({ ...(d.data() as FamilyDocument), id: d.id }))),
      ),
      onSnapshot(query(collection(f, 'stores'), orderBy('order')), (s) =>
        setStores(s.docs.map((d) => ({ ...(d.data() as Store), id: d.id }))),
      ),
      onSnapshot(collection(f, 'items'), (s) =>
        setItems(
          s.docs.map((d) => {
            const data = d.data() as WithTime<ShoppingItem>;
            // Dok server ne potvrdi vrijeme (npr. offline), uzimamo lokalno.
            return { ...data, id: d.id, addedAt: data.addedAt?.toMillis() ?? Date.now() };
          }),
        ),
      ),
    ];
    return () => subs.forEach((u) => u());
  }, [familyId]);

  const removed = members !== null && !members.some((m) => m.id === uid);

  // Ako me admin uklonio iz porodice: brišemo vezu u profilu, pa se vraćam na izbor porodice.
  useEffect(() => {
    if (removed) void setDoc(doc(db!, 'users', uid), { familyId: deleteField() }, { merge: true });
  }, [removed, uid]);

  const value = useMemo<FamilyState | null>(() => {
    if (!members) return null;
    const me = members.find((m) => m.id === uid);
    if (!me) return null;
    const f = doc(db!, 'families', familyId);
    return {
      mode: 'firebase',
      familyName,
      members,
      documents,
      stores,
      items,
      me,
      isAdmin: me.role === 'admin',
      memberById: (id) => members.find((m) => m.id === id),
      addItem: (storeId, name) => {
        void addDoc(collection(f, 'items'), { storeId, name, addedBy: uid, addedAt: serverTimestamp(), done: false });
        // Obavijest ostalima; ako nema interneta, preskače se (spisak se svejedno sinhronizuje).
        void callApi('/api/notify-item', { familyId, storeId, name }).catch(() => undefined);
      },
      toggleItem: (id) => {
        const it = items.find((i) => i.id === id);
        if (!it) return;
        void updateDoc(doc(f, 'items', id), { done: !it.done, doneBy: it.done ? null : uid, doneAt: serverTimestamp() });
      },
      addDocument: (d) => {
        void addDoc(collection(f, 'documents'), { ...d, remindersSent: [], createdBy: uid, createdAt: serverTimestamp() });
      },
      addChild: (name) => {
        void addDoc(collection(f, 'members'), { name, role: 'child', tone: nextTone(members), hasAccount: false });
      },
      addStore: async (name, tone) => {
        const order = Math.max(-1, ...stores.map((s) => s.order ?? 0)) + 1;
        const ref = doc(collection(f, 'stores'));
        void setDoc(ref, { name, tone, order });
        return ref.id;
      },
      updateStore: (id, patch) => {
        void updateDoc(doc(f, 'stores', id), patch);
      },
      deleteStore: (id) => {
        const batch = writeBatch(db!);
        batch.delete(doc(f, 'stores', id));
        items.filter((i) => i.storeId === id).forEach((i) => batch.delete(doc(f, 'items', i.id)));
        void batch.commit();
      },
      removeMember: async (id) => {
        await deleteDoc(doc(f, 'members', id));
      },
      setRole: (id, role) => {
        void updateDoc(doc(f, 'members', id), { role });
      },
      leaveFamily: async () => {
        await deleteDoc(doc(f, 'members', uid));
        await setDoc(doc(db!, 'users', uid), { familyId: deleteField() }, { merge: true });
      },
      createInvite: async () => {
        const code = randomCode();
        await setDoc(doc(db!, 'invites', code), {
          familyId,
          createdBy: uid,
          expiresAt: Timestamp.fromMillis(Date.now() + 48 * 3600 * 1000),
          usedBy: null,
        });
        return code;
      },
    };
  }, [familyId, uid, familyName, members, documents, stores, items]);

  if (!value) return <Loading />;
  return <FamilyCtx.Provider value={value}>{children}</FamilyCtx.Provider>;
}

export function Loading() {
  return (
    <div className="flex h-full items-center justify-center" role="status" aria-label="Učitavanje">
      <span className="g3 g3-indigo size-12 animate-bounce rounded-2xl" />
    </div>
  );
}
