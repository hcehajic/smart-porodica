import { FieldValue } from 'firebase-admin/firestore';
import { db, handle, HttpError, sendToUsers } from '../server/admin.js';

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
export const GET = handle(async (request) => {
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
});
