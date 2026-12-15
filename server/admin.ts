import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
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

export const db = () => getFirestore(app());

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Provjeri Firebase ID token iz zaglavlja Authorization i vrati uid. */
export async function requireUid(request: Request): Promise<string> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Nisi prijavljen.');
  try {
    return (await getAuth(app()).verifyIdToken(token)).uid;
  } catch {
    throw new HttpError(401, 'Prijava je istekla. Prijavi se ponovo.');
  }
}

export async function requireMember(familyId: string, uid: string) {
  const snap = await db().doc(`families/${familyId}/members/${uid}`).get();
  if (!snap.exists) throw new HttpError(403, 'Nisi član ove porodice.');
  return snap.data() as { name: string; role: string };
}

/** Pretvara grešku u JSON odgovor. */
export function handle(fn: (request: Request) => Promise<Response>) {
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

export interface PushMessage {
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
export async function sendToUsers(uids: string[], msg: PushMessage) {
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
