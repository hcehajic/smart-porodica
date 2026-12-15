import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { app, db } from './firebase';

export type PushState = 'unsupported' | 'needs-install' | 'default' | 'granted' | 'denied';

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export async function pushState(): Promise<PushState> {
  // Na iPhoneu push radi tek kad je aplikacija dodana na početni ekran.
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!('Notification' in window) || !app || !(await isSupported())) return 'unsupported';
  return Notification.permission as PushState;
}

async function hash(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Mora se pozvati direktno iz dodira na dugme (iPhone to traži).
 * Traži dozvolu, uzme FCM token ovog uređaja i spremi ga pod korisnika.
 */
export async function enablePush(uid: string): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission as PushState;
  const registration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app!), {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  await setDoc(doc(db!, 'users', uid, 'devices', await hash(token)), {
    token,
    platform: navigator.userAgent.slice(0, 200),
    updatedAt: serverTimestamp(),
  });
  return 'granted';
}

/** Kad je aplikacija otvorena, poruka ne ide u sistemske obavijesti sama; prikažemo je mi. */
export async function listenForeground() {
  if (!app || !(await isSupported())) return;
  onMessage(getMessaging(app), async (payload) => {
    const reg = await navigator.serviceWorker.ready;
    const n = payload.notification;
    if (n?.title) await reg.showNotification(n.title, { body: n.body, icon: '/icons/icon-192.png', data: payload.fcmOptions });
  });
}
