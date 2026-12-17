/**
 * Podaci aplikacije. Ekrani rade samo s objektom `api`:
 *   - Firebase (Firestore + Authentication) kad su ključevi podešeni,
 *   - probni način (podaci u pregledniku) bez ključeva ili s ?demo u adresi.
 *
 * Firestore raspored:
 *   users/{uid}                        { familyId, name }
 *   invites/{kod}                      { familyId, createdBy }
 *   families/{fid}                     { name, invite_code, reminder_days, createdBy }
 *   families/{fid}/members/{id}        članovi (za one s nalogom id = uid)
 *   families/{fid}/{tabela}/{id}       sve ostalo (events, bills, pets, ...)
 *   families/{fid}/doc_images/{id}     slike dokumenata i računa (Spark plan nema Storage)
 */
import { onAuthStateChanged, sendPasswordResetEmail, signOut, updatePassword } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, callApi, db, firebaseEnabled } from './firebase';
import { createDemoBackend, isDemoRequested } from './demoBackend';

export const APP_ORIGIN = location.origin;

/** Mala obavijest na dnu ekrana (vidi Toaster u ui/kit.jsx). */
export function toast(title, body) {
  window.dispatchEvent(new CustomEvent('gnijezdo-toast', { detail: { title, body } }));
}

export function errorMessage(e) {
  return e instanceof Error ? e.message : String(e);
}

/** Ranije verzije aplikacije su spisak za kupovinu čuvale pod ovim imenima. */
const COLLECTION = { shopping_lists: 'stores', shopping_items: 'items' };
const col = (fid, table) => collection(db, 'families', fid, COLLECTION[table] ?? table);
const ref = (fid, table, id) => doc(db, 'families', fid, COLLECTION[table] ?? table, id);

/** Šta se briše zajedno s glavnim zapisom. */
const CASCADE = {
  shopping_lists: [['shopping_items', 'list_id']],
  chores: [['chore_done', 'chore_id']],
  events: [['event_done', 'event_id']],
  pets: [['pet_events', 'pet_id']],
  trips: [['trip_items', 'trip_id']],
  vehicles: [
    ['vehicle_deadlines', 'vehicle_id'],
    ['vehicle_costs', 'vehicle_id'],
  ],
  members: [['documents', 'member_id']],
};

const TONE_COLOR = {
  indigo: '#5B3FD9',
  coral: '#B42318',
  sky: '#1F63C6',
  grape: '#C2337A',
  mint: '#0F7F6C',
  sun: '#B45309',
};
const DOC_KIND = {
  passport: 'pasos',
  'id-card': 'licna',
  'driving-licence': 'vozacka',
  'health-card': 'zdravstvena',
};

const iso = (v) => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return new Date(v).toISOString();
  if (typeof v.toDate === 'function') return v.toDate().toISOString();
  return '';
};

/** Zapisi iz starije verzije aplikacije dobiju polja koja ekrani očekuju. */
function normalize(table, id, data, fid) {
  const row = { ...data, id, family_id: fid, created_at: iso(data.created_at ?? data.createdAt ?? data.addedAt) };
  switch (table) {
    case 'members':
      return {
        birth_date: null,
        blood_type: null,
        allergies: null,
        medical_note: null,
        phone: null,
        ...row,
        user_id: data.user_id !== undefined ? data.user_id : data.hasAccount ? id : null,
        color: data.color ?? TONE_COLOR[data.tone] ?? '#1F63C6',
        role: data.role ?? 'member',
      };
    case 'documents':
      return {
        number: null,
        issued_on: null,
        note: null,
        image_path: null,
        ...row,
        kind: DOC_KIND[data.kind] ?? (data.kind === 'car-registration' || data.kind === 'other' ? 'ostalo' : data.kind),
        member_id: data.member_id !== undefined ? data.member_id : data.ownerId && data.ownerId !== 'family' ? data.ownerId : null,
        expires_on: data.expires_on !== undefined ? data.expires_on : (data.expiresOn ?? null),
      };
    case 'shopping_lists':
      return { ...row, position: data.position ?? data.order ?? 0 };
    case 'shopping_items':
      return {
        note: null,
        urgent: false,
        checked_at: null,
        ...row,
        list_id: data.list_id ?? data.storeId,
        category: data.category ?? 'Ostalo',
        checked: data.checked ?? data.done ?? false,
        added_by: data.added_by ?? data.addedBy ?? null,
      };
    default:
      return row;
  }
}

function normalizeFamily(id, data) {
  return {
    ...data,
    id,
    name: data.name ?? 'Porodica',
    invite_code: data.invite_code ?? null,
    reminder_days: data.reminder_days ?? [30, 7, 1],
    created_at: iso(data.created_at ?? data.createdAt),
  };
}

const byCreated = (a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0);

/** Upis u Firestore; bez interneta ne čekamo server (upis ide čim se veza vrati). */
async function write(promise) {
  let failed = null;
  const guarded = promise.catch((e) => {
    failed = e;
    toast('Nije sačuvano', errorMessage(e));
  });
  await Promise.race([guarded, new Promise((r) => setTimeout(r, 2500))]);
  if (failed) throw failed;
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function inviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return 'SP-' + Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]).join('');
}

/** Ime + format slike: smanjena JPEG slika kao data URL (stane u Firestore dokument). */
async function compressImage(file, maxSide = 1400, quality = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Slika se ne može otvoriti.'));
      i.src = url;
    });
    let side = maxSide;
    let q = quality;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, side / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', q);
      if (data.length < 900_000) return data;
      side *= 0.8;
      q = Math.max(0.5, q - 0.05);
    }
    throw new Error('Slika je prevelika.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Jednom po verziji: server postavi pravila baze iz firestore.rules. */
const RULES_VERSION = '2';
async function ensureRules() {
  if (localStorage.getItem('sp-rules') === RULES_VERSION) return;
  // Ako ne uspije, ponovo tek za sat (da ne usporava svako otvaranje).
  const lastTry = Number(localStorage.getItem('sp-rules-try') || 0);
  if (Date.now() - lastTry < 3600_000) return;
  localStorage.setItem('sp-rules-try', String(Date.now()));
  try {
    await Promise.race([callApi('/api/sync-rules', {}), new Promise((r) => setTimeout(r, 8000))]);
    localStorage.setItem('sp-rules', RULES_VERSION);
  } catch (e) {
    console.warn('Pravila baze nisu osvježena', e);
  }
}

function createFirebaseBackend() {
  /** Jedan živi Firestore slušač po tabeli; svi ekrani dijele iste podatke. */
  const live = new Map();
  function channel(fid, table) {
    const key = `${fid}/${table}`;
    let ch = live.get(key);
    if (ch) return ch;
    let resolve;
    ch = { rows: [], error: null, subs: new Set(), ready: new Promise((r) => (resolve = r)) };
    ch.unsub = onSnapshot(
      col(fid, table),
      (snap) => {
        ch.error = null;
        ch.rows = snap.docs.map((d) => normalize(table, d.id, d.data(), fid)).sort(byCreated);
        resolve();
        ch.subs.forEach((f) => f());
      },
      (e) => {
        console.warn(table, e);
        ch.error = e;
        resolve();
        live.delete(key);
      },
    );
    live.set(key, ch);
    return ch;
  }
  async function rowsOf(fid, table) {
    const ch = channel(fid, table);
    await ch.ready;
    if (ch.error) throw ch.error;
    return ch.rows;
  }
  const uid = () => auth.currentUser?.uid;

  return {
    demo: false,
    async getUser() {
      await auth.authStateReady();
      const u = auth.currentUser;
      return u ? { id: u.uid, email: u.email ?? null } : null;
    },
    onAuth(cb) {
      return onAuthStateChanged(auth, (u) => cb(u ? { id: u.uid, email: u.email ?? null } : null));
    },
    async signIn() {
      throw new Error('Prijava ide preko ekrana za prijavu.');
    },
    async signUp() {
      throw new Error('Nalog se pravi na ekranu za prijavu.');
    },
    async resetPassword(email) {
      await sendPasswordResetEmail(auth, email);
    },
    async updatePassword(password) {
      if (!auth.currentUser) throw new Error('Nisi prijavljen.');
      await updatePassword(auth.currentUser, password);
    },
    async signOut() {
      live.forEach((ch) => ch.unsub());
      live.clear();
      await signOut(auth);
    },
    async myMemberships() {
      const me = uid();
      if (!me) return [];
      await ensureRules();
      const profile = await getDoc(doc(db, 'users', me));
      const fid = profile.get('familyId');
      if (!fid) return [];
      const member = await getDoc(ref(fid, 'members', me)).catch(() => null);
      if (!member?.exists()) return [];
      return [normalize('members', member.id, member.data(), fid)];
    },
    async getFamily(fid) {
      const snap = await getDoc(doc(db, 'families', fid));
      if (!snap.exists()) return null;
      const family = normalizeFamily(snap.id, snap.data());
      // Porodice iz ranije verzije nemaju stalni kod: admin ga dobije automatski.
      if (!family.invite_code && family.createdBy === uid()) {
        family.invite_code = await this.regenerateInvite(fid).catch(() => null);
      }
      return family;
    },
    async updateFamily(fid, patch) {
      await write(updateDoc(doc(db, 'families', fid), patch));
    },
    async createFamily(name, myName, color) {
      const me = uid();
      const familyRef = doc(collection(db, 'families'));
      const now = new Date().toISOString();
      // Redoslijed je bitan: pravila baze provjeravaju prethodni korak.
      await setDoc(familyRef, { name, createdBy: me, created_at: now, reminder_days: [30, 7, 1], invite_code: null });
      await setDoc(ref(familyRef.id, 'members', me), {
        name: myName,
        color,
        role: 'admin',
        user_id: me,
        family_id: familyRef.id,
        created_at: now,
        birth_date: null,
        blood_type: null,
        allergies: null,
        medical_note: null,
        phone: null,
      });
      const batch = writeBatch(db);
      ['Market', 'Apoteka'].forEach((list, position) =>
        batch.set(doc(col(familyRef.id, 'shopping_lists')), { name: list, position, family_id: familyRef.id, created_at: now }),
      );
      await batch.commit();
      await this.regenerateInvite(familyRef.id);
      await setDoc(doc(db, 'users', me), { familyId: familyRef.id, name: myName }, { merge: true });
      return familyRef.id;
    },
    async joinFamily(code, myName, color) {
      const res = await callApi('/api/join-family', { code, name: myName, color });
      return res.familyId;
    },
    async regenerateInvite(fid) {
      const familyRef = doc(db, 'families', fid);
      const old = (await getDoc(familyRef)).get('invite_code');
      const code = inviteCode();
      await setDoc(doc(db, 'invites', code), { familyId: fid, createdBy: uid(), created_at: new Date().toISOString() });
      await updateDoc(familyRef, { invite_code: code });
      if (old) await deleteDoc(doc(db, 'invites', old)).catch(() => {});
      return code;
    },
    async list(table, fid) {
      return (await rowsOf(fid, table)).map((r) => ({ ...r }));
    },
    async insert(table, row) {
      const { family_id: fid, id: wantedId, ...rest } = row;
      const target = wantedId ? ref(fid, table, wantedId) : doc(col(fid, table));
      const data = { ...rest, family_id: fid, created_at: new Date().toISOString() };
      await write(setDoc(target, data));
      return normalize(table, target.id, data, fid);
    },
    async update(table, id, patch) {
      const fid = findFamily(table, id);
      await write(updateDoc(ref(fid, table, id), patch));
    },
    async remove(table, id) {
      const fid = findFamily(table, id);
      const batch = writeBatch(db);
      batch.delete(ref(fid, table, id));
      for (const [child, field] of CASCADE[table] ?? []) {
        const rows = await rowsOf(fid, child).catch(() => []);
        rows.filter((r) => r[field] === id).forEach((r) => batch.delete(ref(fid, child, r.id)));
      }
      await write(batch.commit());
    },
    subscribe(table, fid, cb) {
      if (table === 'families') {
        let first = true;
        return onSnapshot(doc(db, 'families', fid), () => {
          if (first) first = false;
          else cb();
        });
      }
      const ch = channel(fid, table);
      ch.subs.add(cb);
      return () => ch.subs.delete(cb);
    },
    async uploadDocImage(fid, file) {
      const data = await compressImage(file);
      const target = doc(col(fid, 'doc_images'));
      await setDoc(target, { data, created_at: new Date().toISOString() });
      return `${fid}/${target.id}`;
    },
    async docImageUrl(path) {
      const [fid, id] = path.split('/');
      const snap = await getDoc(ref(fid, 'doc_images', id));
      if (!snap.exists()) throw new Error('Slika nije pronađena.');
      return snap.get('data');
    },
    async removeDocImage(path) {
      const [fid, id] = path.split('/');
      await deleteDoc(ref(fid, 'doc_images', id));
    },
    async notify(payload) {
      try {
        const res = await callApi('/api/notify', payload);
        return typeof res?.sent === 'number' ? res.sent : null;
      } catch (e) {
        console.warn('Obavijest nije poslana', e);
        return null;
      }
    },
    async pushMembers(fid) {
      try {
        return (await callApi('/api/push-members', { family_id: fid })).members ?? [];
      } catch {
        return [];
      }
    },
    async savePushSubscription() {},
    async removePushSubscription() {},
  };

  /** Ekrani za update/remove ne šalju porodicu; nađemo je po učitanim podacima. */
  function findFamily(table, id) {
    for (const [key, ch] of live) {
      const [fid, t] = key.split('/');
      if (t === table && ch.rows.some((r) => r.id === id)) return fid;
    }
    const fallback = [...live.keys()][0]?.split('/')[0];
    if (!fallback) throw new Error('Porodica nije učitana.');
    return fallback;
  }
}

export const api = !firebaseEnabled || isDemoRequested() ? createDemoBackend() : createFirebaseBackend();
