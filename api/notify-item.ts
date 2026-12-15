import { db, handle, HttpError, requireMember, requireUid, sendToUsers } from '../server/admin.js';

const QUIET_MS = 10 * 60 * 1000;

/**
 * Javlja ostalima da je dodana stavka na spisak.
 * Najviše jedna obavijest u 10 minuta po trgovini, da ne zatrpava telefone.
 */
export const POST = handle(async (request) => {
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
});
