/**
 * Sve serverske funkcije u jednoj datoteci (Vercel: /api/<akcija>).
 * Čisti JavaScript (ESM) bez relativnih importa, da ga Vercel pokrene bez prevođenja.
 *   POST /api/join-family      ulazak u porodicu kodom
 *   POST /api/notify-item      obavijest o novoj stavci na spisku
 *   GET  /api/cron-reminders   dnevni podsjetnici (Vercel Cron)
 */

/**
 * firebase-admin se učitava tek unutar zahtjeva (ne na vrhu datoteke), da bi
 * svaka greška pri učitavanju došla do aplikacije kao poruka, a ne kao
 * FUNCTION_INVOCATION_FAILED bez objašnjenja.
 */
let A = null;
async function loadAdmin() {
  if (A) return A;
  try {
    const [appMod, authMod, fsMod, msgMod] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/auth'),
      import('firebase-admin/firestore'),
      import('firebase-admin/messaging'),
    ]);
    A = {
      cert: appMod.cert,
      getApps: appMod.getApps,
      initializeApp: appMod.initializeApp,
      getAuth: authMod.getAuth,
      getFirestore: fsMod.getFirestore,
      FieldValue: fsMod.FieldValue,
      getMessaging: msgMod.getMessaging,
    };
    return A;
  } catch (e) {
    throw new HttpError(500, `Server ne može učitati firebase-admin (Node ${process.version}): ${e instanceof Error ? e.message : e}`);
  }
}

/**
 * Firebase Admin za Vercel funkcije.
 * FIREBASE_SERVICE_ACCOUNT = cijeli JSON servisnog naloga (Firebase konzola →
 * Postavke projekta → Servisni nalozi → Generiši novi privatni ključ).
 */
function app() {
  if (A.getApps().length) return A.getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new HttpError(500, 'FIREBASE_SERVICE_ACCOUNT nije podešen na Vercelu.');
  let account;
  try {
    account = JSON.parse(raw);
  } catch {
    throw new HttpError(500, 'FIREBASE_SERVICE_ACCOUNT na Vercelu nije ispravan JSON. Zalijepi cijeli sadržaj preuzete datoteke.');
  }
  try {
    return A.initializeApp({ credential: A.cert(account) });
  } catch (e) {
    throw new HttpError(500, `FIREBASE_SERVICE_ACCOUNT nije prihvaćen: ${e instanceof Error ? e.message : e}`);
  }
}

const db = () => A.getFirestore(app());

class HttpError extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Provjeri Firebase ID token iz zaglavlja Authorization i vrati uid. */
async function requireUid(request) {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Nisi prijavljen.');
  try {
    return (await A.getAuth(app()).verifyIdToken(token)).uid;
  } catch {
    throw new HttpError(401, 'Prijava je istekla. Prijavi se ponovo.');
  }
}

async function requireMember(familyId, uid) {
  const snap = await db().doc(`families/${familyId}/members/${uid}`).get();
  if (!snap.exists) throw new HttpError(403, 'Nisi član ove porodice.');
  return snap.data();
}

/** Pretvara grešku u JSON odgovor. */
function handle(fn) {
  return async (request) => {
    try {
      return await fn(request);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      return Response.json({ error: e instanceof Error ? e.message : 'Greška' }, { status });
    }
  };
}

/**
 * Pošalji obavijest na sve uređaje navedenih korisnika (uid).
 * Tokeni koje FCM odbije (npr. aplikacija obrisana) brišu se iz baze.
 */
async function sendToUsers(uids, msg) {
  const firestore = db();
  const devices = (await Promise.all(uids.map((uid) => firestore.collection(`users/${uid}/devices`).get()))).flatMap(
    (s) => s.docs,
  );
  if (devices.length === 0) return { sent: 0 };

  const origin = process.env.APP_URL ?? 'https://smart-porodica.vercel.app';
  const res = await A.getMessaging(app()).sendEach(
    devices.map((d) => ({
      token: d.get('token'),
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
const joinFamily = async (request) => {
  const uid = await requireUid(request);
  const { code, name } = (await request.json());
  if (!code || !name?.trim()) throw new HttpError(400, 'Upiši kod i svoje ime.');

  const firestore = db();
  const result = await firestore.runTransaction(async (tx) => {
    const inviteRef = firestore.doc(`invites/${code}`);
    const invite = await tx.get(inviteRef);
    if (!invite.exists) throw new HttpError(404, 'Kod ne postoji. Provjeri da li je tačno prepisan.');
    if (invite.get('usedBy')) throw new HttpError(410, 'Ovaj kod je već iskorišten. Traži novi.');
    if ((invite.get('expiresAt')).toMillis() < Date.now()) throw new HttpError(410, 'Kod je istekao. Traži novi.');

    const familyId = invite.get('familyId');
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
    tx.update(inviteRef, { usedBy: uid, usedAt: A.FieldValue.serverTimestamp() });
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
const notifyItem = async (request) => {
  const uid = await requireUid(request);
  const { familyId, storeId, name } = (await request.json());
  if (!familyId || !storeId || !name) throw new HttpError(400, 'Nedostaju podaci.');
  const me = await requireMember(familyId, uid);

  const firestore = db();
  const throttleRef = firestore.doc(`families/${familyId}/meta/notify-${storeId}`);
  const send = await firestore.runTransaction(async (tx) => {
    const last = (await tx.get(throttleRef)).get('lastSentAt');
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
  const storeName = (store.get('name')) ?? 'kupovinu';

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

function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${m}. ${y}.`;
}

/**
 * Pokreće ga Vercel Cron jednom dnevno (vercel.json).
 * Vercel šalje "Authorization: Bearer <CRON_SECRET>" kad je CRON_SECRET podešen.
 */
const cronReminders = async (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) throw new HttpError(401, 'Zabranjeno.');

  const firestore = db();
  const today = todayInSarajevo();
  const docs = await firestore.collectionGroup('documents').get();
  let notified = 0;

  for (const d of docs.docs) {
    const familyRef = d.ref.parent.parent;
    if (!familyRef) continue;
    const expiresOn = d.get('expiresOn');
    const sent = (d.get('remindersSent')) ?? [];
    const days = daysBetween(today, expiresOn);
    if (days < 0) continue;

    // Npr. dokument dodan 20 dana prije isteka: šalje se jedan podsjetnik (30), ne i onaj za 90.
    const due = THRESHOLDS.filter((t) => days <= t && !sent.includes(t));
    if (due.length === 0) continue;

    const members = await familyRef.collection('members').get();
    const ownerId = d.get('ownerId');
    const owner = members.docs.find((m) => m.id === ownerId);
    const recipients = members.docs
      .filter((m) => m.get('hasAccount') && (m.id === ownerId || m.get('role') === 'admin'))
      .map((m) => m.id);
    const who = ownerId === 'family' ? 'porodica' : ((owner?.get('name')) ?? '');
    const when = days === 0 ? 'ističe danas' : days === 1 ? 'ističe sutra' : `ističe za ${days} dana`;

    await sendToUsers(recipients, {
      title: `${d.get('title')} (${who}) ${when}`,
      body: `Rok: ${formatDate(expiresOn)}. Vrijeme je za obnovu.`,
      link: '/dokumenti',
      tag: `doc-${d.id}`,
    });
    await d.ref.update({ remindersSent: A.FieldValue.arrayUnion(...due) });
    notified++;
  }

  return Response.json({ today, checked: docs.size, notified });
};

/** GET /api/health: provjera da server radi i da je Firebase podešen. */
async function health() {
  app();
  await db().collection('families').limit(1).get();
  return Response.json({ ok: true, node: process.version });
}

const ROUTES = {
  health: { method: 'GET', run: health },
  'join-family': { method: 'POST', run: joinFamily },
  'notify-item': { method: 'POST', run: notifyItem },
  'cron-reminders': { method: 'GET', run: cronReminders },
};

async function route(request) {
  const action = new URL(request.url).pathname.split('/').filter(Boolean).pop() ?? '';
  const r = ROUTES[action];
  if (!r) throw new HttpError(404, 'Nepoznata akcija.');
  if (request.method !== r.method) throw new HttpError(405, 'Pogrešna metoda.');
  await loadAdmin();
  return r.run(request);
}

const run = handle(route);

/** Klasični Vercel Node handler (req, res); iznutra radimo s Web Request/Response. */
export default async function handler(req, res) {
  try {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers.set(k, v);
      else if (Array.isArray(v)) headers.set(k, v.join(', '));
    }
    const url = `https://${req.headers.host ?? 'localhost'}${req.url}`;
    let body;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
    }
    const response = await run(new Request(url, { method: req.method, headers, body }));
    res.statusCode = response.status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(await response.text());
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: `Neočekivana greška: ${e instanceof Error ? e.message : e}` }));
  }
}
