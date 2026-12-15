import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { callApi, db } from './firebase';

const DEFAULT_STORES = [
  { name: 'Bingo', tone: 'sun' },
  { name: 'Konzum', tone: 'sky' },
  { name: 'Apoteka', tone: 'mint' },
  { name: 'DM', tone: 'grape' },
];

/**
 * Nova porodica. Upisi idu redom jer pravila baze provjeravaju prethodni korak
 * (prvo porodica, pa admin, pa trgovine, pa profil).
 */
export async function createFamily(uid: string, familyName: string, myName: string) {
  const family = await addDoc(collection(db!, 'families'), {
    name: familyName,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(family, 'members', uid), { name: myName, role: 'admin', tone: 'indigo', hasAccount: true });
  await Promise.all(
    DEFAULT_STORES.map((s, order) => setDoc(doc(collection(family, 'stores')), { ...s, order })),
  );
  await setDoc(doc(db!, 'users', uid), { familyId: family.id, name: myName }, { merge: true });
}

/** Ulazak u postojeću porodicu kodom; provjeru radi server (/api/join-family). */
export async function joinFamily(code: string, myName: string) {
  await callApi('/api/join-family', { code: code.replace(/[^a-z0-9]/gi, '').toUpperCase(), name: myName });
}
