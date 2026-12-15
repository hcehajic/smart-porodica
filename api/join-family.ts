import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { db, handle, HttpError, requireUid, sendToUsers } from '../server/admin.js';

const TONES = ['indigo', 'coral', 'sky', 'grape', 'mint', 'sun'];

/** Ulazak u porodicu kodom pozivnice. Kod važi 48 sati i jednom. */
export const POST = handle(async (request) => {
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
});
