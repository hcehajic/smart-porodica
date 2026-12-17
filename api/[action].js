/**
 * Sve serverske funkcije u jednoj datoteci (Vercel: /api/<akcija>).
 * Čisti JavaScript (ESM) bez relativnih importa, da ga Vercel pokrene bez prevođenja.
 *   POST /api/join-family      ulazak u porodicu kodom
 *   POST /api/notify           obavijest članovima porodice
 *   POST /api/push-members     ko ima uključene obavijesti
 *   POST /api/sync-rules       postavi pravila baze iz firestore.rules
 *   GET  /api/cron-reminders   dnevni podsjetnici (Vercel Cron)
 *   GET  /api/health           provjera servera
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

// ---------- pomoćno

const nowIso = () => new Date().toISOString();

/** uid člana s nalogom (stari zapisi: id = uid i hasAccount). */
function memberUid(doc) {
  const userId = doc.get('user_id');
  if (userId !== undefined) return userId || null;
  return doc.get('hasAccount') ? doc.id : null;
}

const isAdultRole = (role) => role === 'admin' || role === 'member';

// ---------- join-family

const COLORS = ['#1F63C6', '#C2337A', '#B45309', '#0F7F6C', '#5B3FD9', '#B42318', '#4D7C0F', '#0E7490'];

/** Ulazak u porodicu kodom (npr. SP-7K2QX). Kod važi dok ga admin ne promijeni. */
const joinFamily = async (request) => {
  const uid = await requireUid(request);
  const { code, name, color } = await request.json();
  if (!code || !name?.trim()) throw new HttpError(400, 'Upiši kod i svoje ime.');

  const firestore = db();
  const clean = String(code).trim().toUpperCase().replace(/\s+/g, '');
  const result = await firestore.runTransaction(async (tx) => {
    let inviteRef = firestore.doc(`invites/${clean}`);
    let invite = await tx.get(inviteRef);
    if (!invite.exists) {
      // Kodovi iz ranije verzije nisu imali crticu.
      inviteRef = firestore.doc(`invites/${clean.replace(/[^A-Z0-9]/g, '')}`);
      invite = await tx.get(inviteRef);
    }
    if (!invite.exists) throw new HttpError(404, 'Kod ne postoji. Provjeri da li je tačno prepisan.');
    if (invite.get('usedBy')) throw new HttpError(410, 'Ovaj kod je već iskorišten. Traži novi.');
    const expiresAt = invite.get('expiresAt');
    if (expiresAt && expiresAt.toMillis() < Date.now()) throw new HttpError(410, 'Kod je istekao. Traži novi.');

    const familyId = invite.get('familyId');
    const members = await tx.get(firestore.collection(`families/${familyId}/members`));
    const mine = members.docs.find((d) => d.id === uid);
    const used = members.docs.map((d) => d.get('color'));
    const admins = members.docs.filter((d) => d.get('role') === 'admin' && d.id !== uid).map((d) => memberUid(d)).filter(Boolean);

    tx.set(
      firestore.doc(`families/${familyId}/members/${uid}`),
      {
        name: name.trim(),
        color: color || COLORS.find((c) => !used.includes(c)) || COLORS[0],
        role: mine?.get('role') ?? 'member',
        user_id: uid,
        family_id: familyId,
        created_at: mine?.get('created_at') ?? nowIso(),
        ...(mine ? {} : { birth_date: null, blood_type: null, allergies: null, medical_note: null, phone: null }),
      },
      { merge: true },
    );
    tx.set(firestore.doc(`users/${uid}`), { familyId, name: name.trim() }, { merge: true });
    // Stari kodovi su bili jednokratni.
    if (expiresAt) tx.update(inviteRef, { usedBy: uid, usedAt: A.FieldValue.serverTimestamp() });
    return { familyId, admins, rejoined: !!mine };
  });

  if (!result.rejoined) {
    await sendToUsers(result.admins, {
      title: 'Novi član porodice',
      body: `${name.trim()} je ušao/la u porodicu.`,
      link: '/porodica',
    }).catch(() => undefined);
  }

  return Response.json({ familyId: result.familyId });
};

// ---------- notify

/**
 * Obavijest članovima porodice.
 * { family_id, to?: [memberId], title, body, url } → bez "to" ide svima osim pošiljaocu.
 */
const notify = async (request) => {
  const uid = await requireUid(request);
  const { family_id: familyId, to, title, body, url } = await request.json();
  if (!familyId || !title) throw new HttpError(400, 'Nedostaju podaci.');
  await requireMember(familyId, uid);

  const members = await db().collection(`families/${familyId}/members`).get();
  const targets = members.docs
    .filter((d) => (Array.isArray(to) && to.length ? to.includes(d.id) : memberUid(d) !== uid))
    .map(memberUid)
    .filter(Boolean);
  const result = await sendToUsers([...new Set(targets)], {
    title: String(title).slice(0, 120),
    body: String(body ?? '').slice(0, 400),
    link: typeof url === 'string' && url.startsWith('/') ? url : '/',
  });
  return Response.json(result);
};

/** Koji članovi imaju bar jedan uređaj s uključenim obavijestima. */
const pushMembers = async (request) => {
  const uid = await requireUid(request);
  const { family_id: familyId } = await request.json();
  if (!familyId) throw new HttpError(400, 'Nedostaju podaci.');
  await requireMember(familyId, uid);
  const firestore = db();
  const members = await firestore.collection(`families/${familyId}/members`).get();
  const withPush = await Promise.all(
    members.docs.map(async (d) => {
      const u = memberUid(d);
      if (!u) return null;
      const devices = await firestore.collection(`users/${u}/devices`).limit(1).get();
      return devices.empty ? null : d.id;
    }),
  );
  return Response.json({ members: withPush.filter(Boolean) });
};

// ---------- sync-rules

/**
 * Postavlja pravila baze iz firestore.rules (dio ovog repozitorija), ako se razlikuju od trenutnih.
 * Može ga pozvati svaki prijavljeni korisnik: sadržaj je uvijek isti, pa nema šta da se zloupotrijebi.
 */
const syncRules = async (request) => {
  await requireUid(request);
  const [{ readFile }, { join }, rulesMod] = await Promise.all([
    import('node:fs/promises'),
    import('node:path'),
    import('firebase-admin/security-rules'),
  ]);
  const source = await readFile(join(process.cwd(), 'firestore.rules'), 'utf8');
  const rules = rulesMod.getSecurityRules(app());
  try {
    const current = await rules.getFirestoreRuleset();
    if (current.source?.[0]?.content?.trim() === source.trim()) return Response.json({ changed: false });
  } catch {
    // Nema još pravila ili se ne mogu pročitati: samo postavi nova.
  }
  await rules.releaseFirestoreRulesetFromSource(source);
  return Response.json({ changed: true });
};

// ---------- cron-reminders

function todayInSarajevo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sarajevo' }).format(new Date()); // YYYY-MM-DD
}

function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(`${toIso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

function formatDate(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}.`;
}

function when(days) {
  if (days === 0) return 'danas';
  if (days === 1) return 'sutra';
  return `za ${days} dana`;
}

/**
 * Pokreće ga Vercel Cron jednom dnevno (vercel.json).
 * Za svaku porodicu: dokumenti, rokovi vozila, neplaćeni računi, garancije i obaveze ljubimaca.
 * Podsjetnik ide odraslima na dane iz postavki porodice (npr. 30, 7, 1) i na sam dan roka.
 */
const cronReminders = async (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) throw new HttpError(401, 'Zabranjeno.');

  const firestore = db();
  const today = todayInSarajevo();
  const families = await firestore.collection('families').get();
  let notified = 0;

  for (const family of families.docs) {
    const days = family.get('reminder_days') ?? [30, 7, 1];
    const fref = family.ref;
    const [members, documents, deadlines, vehicles, bills, warranties, petEvents, pets] = await Promise.all(
      ['members', 'documents', 'vehicle_deadlines', 'vehicles', 'bills', 'warranties', 'pet_events', 'pets'].map((c) =>
        fref.collection(c).get(),
      ),
    );
    const adults = members.docs.filter((m) => isAdultRole(m.get('role'))).map(memberUid).filter(Boolean);
    const everyone = members.docs.map(memberUid).filter(Boolean);
    const nameOf = (snap, id) => snap.docs.find((d) => d.id === id)?.get('name') ?? '';

    const items = [];
    for (const d of documents.docs) {
      const due = d.get('expires_on') ?? d.get('expiresOn');
      const owner = d.get('member_id') ?? d.get('ownerId');
      items.push({ d, due, title: `${d.get('title')}${owner && owner !== 'family' ? ` · ${nameOf(members, owner)}` : ''}`, verb: 'ističe', link: '/porodica?tab=dokumenti', to: adults });
    }
    for (const d of deadlines.docs) {
      items.push({ d, due: d.get('due_on'), title: `${d.get('title')} · ${nameOf(vehicles, d.get('vehicle_id'))}`, verb: 'rok', link: `/vozilo/${d.get('vehicle_id')}`, to: adults });
    }
    for (const d of bills.docs) {
      if (d.get('paid_on')) continue;
      items.push({ d, due: d.get('due_on'), title: `Račun · ${d.get('name')}`, verb: 'plaćanje', link: '/racuni', to: adults });
    }
    for (const d of warranties.docs) {
      items.push({ d, due: d.get('expires_on'), title: `Garancija · ${d.get('name')}`, verb: 'ističe', link: '/garancije', to: adults });
    }
    for (const d of petEvents.docs) {
      if (d.get('done_on')) continue;
      items.push({ d, due: d.get('due_on'), title: `${nameOf(pets, d.get('pet_id'))} · ${d.get('title')}`, verb: 'rok', link: '/ljubimci', to: everyone });
    }

    for (const item of items) {
      if (!item.due) continue;
      const left = daysBetween(today, item.due);
      if (left < 0 || !(left === 0 || days.includes(left))) continue;
      const mark = `${String(item.due).slice(0, 10)}:${left}`;
      const sent = item.d.get('reminders_sent') ?? [];
      if (sent.includes(mark)) continue;
      await sendToUsers(item.to, {
        title: `${item.title}: ${item.verb} ${when(left)}`,
        body: `Rok: ${formatDate(item.due)}`,
        link: item.link,
        tag: `rok-${item.d.id}`,
      });
      await item.d.ref.update({ reminders_sent: A.FieldValue.arrayUnion(mark) });
      notified++;
    }
  }

  return Response.json({ today, families: families.size, notified });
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
  notify: { method: 'POST', run: notify },
  'push-members': { method: 'POST', run: pushMembers },
  'sync-rules': { method: 'POST', run: syncRules },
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
