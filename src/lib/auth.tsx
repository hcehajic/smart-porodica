import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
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
      await signInWithPopup(auth!, new GoogleAuthProvider());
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
  if (code.includes('popup-closed')) return 'Prijava je prekinuta.';
  if (code.includes('network')) return 'Nema interneta.';
  return 'Nešto nije u redu. Pokušaj ponovo.';
}
