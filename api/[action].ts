/**
 * Sve serverske funkcije u jednoj datoteci (Vercel: /api/<akcija>).
 * Jedna datoteka bez relativnih importa: Vercel je sigurno pravilno spakuje.
 *   POST /api/join-family      ulazak u porodicu kodom
 *   POST /api/notify-item      obavijest o novoj stavci na spisku
 *   GET  /api/cron-reminders   dnevni podsjetnici (Vercel Cron)
 */
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';


/**
 * Firebase Admin za Vercel funkcije.
 * FIREBASE_SERVICE_ACCOUNT = cijeli JSON servisnog naloga (Firebase konzola →
 * Postavke projekta → Servisni nalozi → Generiši novi privatni ključ).
 */
function app() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new HttpError(500, 'FIREBASE_SERVICE_ACCOUNT nije podešen na Vercelu.');
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

const db = () => getFirestore(app());

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Provjeri Firebase ID token iz zaglavlja Authorization i vrati uid. */
async function requireUid(request: Request): Promise<string> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Nisi prijavljen.');
  try {
    return (await getAuth(app()).verifyIdToken(token)).uid;
  } catch {
    throw new HttpError(401, 'Prijava je istekla. Prijavi se ponovo.');
  }
}

async function requireMember(familyId: string, uid: string) {
  const snap = await db().doc(`families/${familyId}/members/${uid}`).get();
  if (!snap.exists) throw new HttpError(403, 'Nisi član ove porodice.');
  return snap.data() as { name: string; role: string };
}

/** Pretvara grešku u JSON odgovor. */
function handle(fn: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    try {
      return await fn(request);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      return Response.json({ error: e instanceof Error ? e.message : 'Greška' }, { status });
    }
  };
}

interface PushMessage {
  title: string;
  body: string;
  /** Putanja u aplikaciji koja se otvori na dodir, npr. /kupovina?trgovina=bingo */
  link: string;
  /** Poruke s istim tagom zamjenjuju jedna drugu umjesto da se gomilaju. */
  tag?: string;
}

/**
 * Pošalji obavijest na sve uređaje navedenih korisnika (uid).
 * Tokeni koje FCM odbije (npr. aplikacija obrisana) brišu se iz baze.
 */
async function sendToUsers(uids: string[], msg: PushMessage) {
  const firestore = db();
  const devices = (await Promise.all(uids.map((uid) => firestore.collection(`users/${uid}/devices`).get()))).flatMap(
    (s) => s.docs,
  );
  if (devices.length === 0) return { sent: 0 };

  const origin = process.env.APP_URL ?? 'https://smart-porodica.vercel.app';
  const res = await getMessaging(app()).sendEach(
    devices.map((d) => ({
      token: d.get('token') as string,
      webpush: {
        notification: {
          title: msg.title,
          body: msg.body,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          tag: msg.tag,
        },
        fcmOptions: { link: new URL(msg.link, origin).toString() },
        headers: { Urgency: 'high', TTL: String(24 * 3600) },
      },
    })),
  );

  await Promise.all(
    res.responses.map((r, i) => {
      const code = r.error?.code ?? '';
      if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
        return devices[i].ref.delete();
      }
    }),
  );
  return { sent: res.successCount };
}

// ---------- join-family

const TONES = ['indigo', 'coral', 'sky', 'grape', 'mint', 'sun'];

/** Ulazak u porodicu kodom pozivnice. Kod važi 48 sati i jednom. */
const joinFamily = async (request: Request) => {
  const uid = await requireUid(request);
  const { code, name } = (await request.json()) as { code?: string; name?: string };
  if (!code || !name?.trim()) throw new HttpError(400, 'Upiši kod i svoje ime.');

  const firestore = db();
  const result = await firestore.runTransaction(async (tx) => {
    const inviteRef = firestore.doc(`invites/${code}`);
    const invite = await tx.get(inviteRef);
    if (!invite.exists) throw new HttpError(404, 'Kod ne postoji. Provjeri da li je tačno prepisan.');
    if (invite.get('usedBy')) throw new HttpError(410, 'Ovaj kod je već iskorišten. Traži novi.');
    if ((invite.get('expiresAt') as Timestamp).toMillis() < Date.now()) throw new HttpError(410, 'Kod je istekao. Traži novi.');

    const familyId = invite.get('familyId') as string;
    const members = await tx.get(firestore.collection(`families/${familyId}/members`));
    const used = members.docs.map((d) => d.get('tone'));
    const tone = TONES.find((t) => !used.includes(t)) ?? TONES[members.size % TONES.length];
    const admins = members.docs.filter((d) => d.get('role') === 'admin' && d.id !== uid).map((d) => d.id);

    tx.set(firestore.doc(`families/${familyId}/members/${uid}`), {
      name: name.trim(),
      role: 'member',
      tone,
      hasAccount: true,
    });
    tx.set(firestore.doc(`users/${uid}`), { familyId, name: name.trim() }, { merge: true });
    tx.update(inviteRef, { usedBy: uid, usedAt: FieldValue.serverTimestamp() });
    return { familyId, admins };
  });

  await sendToUsers(result.admins, {
    title: 'Novi član porodice',
    body: `${name.trim()} je ušao/la u porodicu.`,
    link: '/porodica',
  }).catch(() => undefined);

  return Response.json({ familyId: result.familyId });
};

// ---------- notify-item

const QUIET_MS = 10 * 60 * 1000;

/**
 * Javlja ostalima da je dodana stavka na spisak.
 * Najviše jedna obavijest u 10 minuta po trgovini, da ne zatrpava telefone.
 */
const notifyItem = async (request: Request) => {
  const uid = await requireUid(request);
  const { familyId, storeId, name } = (await request.json()) as { familyId?: string; storeId?: string; name?: string };
  if (!familyId || !storeId || !name) throw new HttpError(400, 'Nedostaju podaci.');
  const me = await requireMember(familyId, uid);

  const firestore = db();
  const throttleRef = firestore.doc(`families/${familyId}/meta/notify-${storeId}`);
  const send = await firestore.runTransaction(async (tx) => {
    const last = (await tx.get(throttleRef)).get('lastSentAt') as number | undefined;
    if (last && Date.now() - last < QUIET_MS) return false;
    tx.set(throttleRef, { lastSentAt: Date.now() });
    return true;
  });
  if (!send) return Response.json({ sent: 0, throttled: true });

  const [store, members] = await Promise.all([
    firestore.doc(`families/${familyId}/stores/${storeId}`).get(),
    firestore.collection(`families/${familyId}/members`).where('hasAccount', '==', true).get(),
  ]);
  const others = members.docs.map((d) => d.id).filter((id) => id !== uid);
  const storeName = (store.get('name') as string) ?? 'kupovinu';

  const result = await sendToUsers(others, {
    title: `Nova stavka za ${storeName}`,
    body: `${me.name}: ${name}`,
    link: `/kupovina?trgovina=${storeId}`,
    tag: `store-${storeId}`,
  });
  return Response.json(result);
};

// ---------- cron-reminders

/** Podsjetnici: 90, 30 i 7 dana prije isteka, i na dan isteka. */
const THRESHOLDS = [90, 30, 7, 0];

function todayInSarajevo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sarajevo' }).format(new Date()); // YYYY-MM-DD
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${m}. ${y}.`;
}

/**
 * Pokreće ga Vercel Cron jednom dnevno (vercel.json).
 * Vercel šalje "Authorization: Bearer <CRON_SECRET>" kad je CRON_SECRET podešen.
 */
const cronReminders = async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) throw new HttpError(401, 'Zabranjeno.');

  const firestore = db();
  const today = todayInSarajevo();
  const docs = await firestore.collectionGroup('documents').get();
  let notified = 0;

  for (const d of docs.docs) {
    const familyRef = d.ref.parent.parent;
    if (!familyRef) continue;
    const expiresOn = d.get('expiresOn') as string;
    const sent = (d.get('remindersSent') as number[] | undefined) ?? [];
    const days = daysBetween(today, expiresOn);
    if (days < 0) continue;

    // Npr. dokument dodan 20 dana prije isteka: šalje se jedan podsjetnik (30), ne i onaj za 90.
    const due = THRESHOLDS.filter((t) => days <= t && !sent.includes(t));
    if (due.length === 0) continue;

    const members = await familyRef.collection('members').get();
    const ownerId = d.get('ownerId') as string;
    const owner = members.docs.find((m) => m.id === ownerId);
    const recipients = members.docs
      .filter((m) => m.get('hasAccount') && (m.id === ownerId || m.get('role') === 'admin'))
      .map((m) => m.id);
    const who = ownerId === 'family' ? 'porodica' : ((owner?.get('name') as string) ?? '');
    const when = days === 0 ? 'ističe danas' : days === 1 ? 'ističe sutra' : `ističe za ${days} dana`;

    await sendToUsers(recipients, {
      title: `${d.get('title')} (${who}) ${when}`,
      body: `Rok: ${formatDate(expiresOn)}. Vrijeme je za obnovu.`,
      link: '/dokumenti',
      tag: `doc-${d.id}`,
    });
    await d.ref.update({ remindersSent: FieldValue.arrayUnion(...due) });
    notified++;
  }

  return Response.json({ today, checked: docs.size, notified });
};

const ROUTES: Record<string, { method: string; run: (request: Request) => Promise<Response> }> = {
  'join-family': { method: 'POST', run: joinFamily },
  'notify-item': { method: 'POST', run: notifyItem },
  'cron-reminders': { method: 'GET', run: cronReminders },
};

async function route(request: Request) {
  const action = new URL(request.url).pathname.split('/').filter(Boolean).pop() ?? '';
  const r = ROUTES[action];
  if (!r) throw new HttpError(404, 'Nepoznata akcija.');
  if (request.method !== r.method) throw new HttpError(405, 'Pogrešna metoda.');
  return r.run(request);
}

export default { fetch: handle(route) };
