import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface Profile {
  familyId?: string;
  name?: string;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) return;
    // Završetak prijave preko preusmjeravanja; greške se vide u konzoli.
    getRedirectResult(auth).catch((e) => console.error('Google prijava:', e));
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfile((snap.data() as Profile | undefined) ?? {});
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [user]);

  const value: AuthState = {
    user,
    profile,
    loading,
    signInGoogle: async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(auth!, provider);
      } catch (e) {
        // Instalirana aplikacija (posebno na iPhoneu) često ne može otvoriti popup: idemo preko preusmjeravanja.
        const code = (e as { code?: string })?.code ?? '';
        if (code.includes('popup-blocked') || code.includes('operation-not-supported-in-this-environment')) {
          await signInWithRedirect(auth!, provider);
          return;
        }
        throw e;
      }
    },
    signInEmail: async (email, password) => {
      await signInWithEmailAndPassword(auth!, email, password);
    },
    signUpEmail: async (name, email, password) => {
      const cred = await createUserWithEmailAndPassword(auth!, email, password);
      await updateProfile(cred.user, { displayName: name });
    },
    signOut: () => fbSignOut(auth!),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth mora biti unutar <AuthProvider>');
  return v;
}

/** Prevodi Firebase greške u poruke za korisnika. */
export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
    return 'Pogrešan email ili lozinka.';
  if (code.includes('email-already-in-use')) return 'Nalog s tim emailom već postoji. Prijavi se.';
  if (code.includes('weak-password')) return 'Lozinka mora imati najmanje 6 znakova.';
  if (code.includes('invalid-email')) return 'Email nije ispravan.';
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'Prijava je prekinuta.';
  if (code.includes('unauthorized-domain'))
    return `Ova adresa (${location.hostname}) nije dozvoljena u Firebaseu. Dodaj je u Authentication → Settings → Authorized domains.`;
  if (code.includes('operation-not-allowed'))
    return 'Ovaj način prijave nije uključen u Firebaseu (Authentication → Sign-in method).';
  if (code.includes('invalid-api-key') || code.includes('api-key-not-valid'))
    return 'Firebase ključ (VITE_FIREBASE_API_KEY) na Vercelu nije tačan.';
  if (code.includes('configuration-not-found') || code.includes('project-not-found'))
    return 'Authentication nije pokrenut u Firebase projektu ili ključevi ne odgovaraju projektu.';
  if (code.includes('network')) return 'Nema interneta.';
  if (code.includes('too-many-requests')) return 'Previše pokušaja. Sačekaj malo pa probaj ponovo.';
  return `Nešto nije u redu (${code || 'nepoznata greška'}). Pokušaj ponovo.`;
}
