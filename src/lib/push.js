/**
 * Push obavijesti preko Firebase Cloud Messaging.
 * Token uređaja se čuva u users/{uid}/devices/{hash}; server (/api/notify) šalje na sve uređaje člana.
 */
import { deleteToken, getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { app, auth, db } from './firebase';
import { api, toast } from './api';

const TOKEN_KEY = 'sp-fcm-token';

export function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

async function supported() {
  return 'serviceWorker' in navigator && 'Notification' in window && !!app && (await isSupported().catch(() => false));
}

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function saveToken(token) {
  const uid = auth?.currentUser?.uid;
  if (!uid) return;
  const old = localStorage.getItem(TOKEN_KEY);
  if (old && old !== token) await deleteDoc(doc(db, 'users', uid, 'devices', await hash(old))).catch(() => {});
  await setDoc(doc(db, 'users', uid, 'devices', await hash(token)), {
    token,
    platform: navigator.userAgent.slice(0, 200),
    updatedAt: serverTimestamp(),
  });
  localStorage.setItem(TOKEN_KEY, token);
}

async function currentToken() {
  const registration = await navigator.serviceWorker.ready;
  return getToken(getMessaging(app), {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
}

/** 'on' | 'off' | 'denied' | 'unsupported' | 'needs-install' */
export async function pushStatus() {
  if (api.demo) return 'Notification' in window && Notification.permission === 'granted' ? 'on' : 'off';
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!(await supported())) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && localStorage.getItem(TOKEN_KEY) ? 'on' : 'off';
}

/** Mora se pozvati direktno iz dodira na dugme (iPhone to traži). */
export async function enablePush() {
  if (api.demo) {
    if ('Notification' in window) await Notification.requestPermission();
    return 'on';
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  try {
    await saveToken(await currentToken());
  } catch (e) {
    throw new Error(pushErrorMessage(e));
  }
  return 'on';
}

export async function disablePush() {
  if (api.demo) return;
  const token = localStorage.getItem(TOKEN_KEY);
  const uid = auth?.currentUser?.uid;
  if (token && uid) await deleteDoc(doc(db, 'users', uid, 'devices', await hash(token))).catch(() => {});
  localStorage.removeItem(TOKEN_KEY);
  if (await supported()) await deleteToken(getMessaging(app)).catch(() => {});
}

let listening = false;
/** Poziva se pri pokretanju: osvježi token i prikaži obavijesti dok je aplikacija otvorena. */
export async function refreshPush() {
  if (api.demo || !(await supported())) return;
  if (!listening) {
    listening = true;
    onMessage(getMessaging(app), (payload) => {
      const n = payload.notification ?? {};
      toast(n.title || 'Smart porodica', n.body || '');
    });
  }
  if (Notification.permission !== 'granted' || !localStorage.getItem(TOKEN_KEY)) return;
  try {
    const token = await currentToken();
    if (token !== localStorage.getItem(TOKEN_KEY) || Math.random() < 0.1) await saveToken(token);
  } catch (e) {
    console.warn('Push token', e);
  }
}

function pushErrorMessage(e) {
  const message = e instanceof Error ? e.message : String(e);
  if (/push service|messaging\/token-subscribe-failed|AbortError/i.test(message)) {
    const ua = navigator.userAgent;
    if (/Brave/i.test(ua) || navigator.brave)
      return 'Brave preglednik blokira notifikacije. U Brave postavkama → Privatnost uključi „Use Google services for push messaging”, ili otvori aplikaciju u Chromeu.';
    if (/Huawei|HONOR|HarmonyOS/i.test(ua)) return 'Ovaj telefon nema Google usluge za notifikacije. Probaj u Firefoxu ili na drugom telefonu.';
    return 'Telefon ne može doći do servisa za notifikacije. Provjeri da je preglednik ažuriran, pa pokušaj ponovo.';
  }
  return message;
}
