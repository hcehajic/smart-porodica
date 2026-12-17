import * as React from 'react';
import { api } from './api';

export function useTable(e, t) {
  let [rows, setRows] = React.useState([]);
  let [loading, setLoading] = React.useState(true);
  let oRef = React.useRef(true);
  let reload = React.useCallback(async () => {
    if (t) {
      try {
        let n = await api.list(e, t);
        if (oRef.current) {
          setRows(n);
        }
      } catch (error) {
        console.warn(e, error);
      } finally {
        if (oRef.current) {
          setLoading(false);
        }
      }
    }
  }, [e, t]);
  React.useEffect(() => {
    oRef.current = true;
    if (!t) {
      return;
    }
    reload();
    let n = api.subscribe(e, t, reload);
    let r = () => reload();
    window.addEventListener('focus', r);
    return () => {
      oRef.current = false;
      n();
      window.removeEventListener('focus', r);
    };
  }, [e, t, reload]);
  return {
    rows,
    setRows,
    loading,
    reload,
  };
}

export const SessionContext = React.createContext(null);

export const FAMILY_KEY = 'gnijezdo-family';

export function SessionProvider({ children }) {
  let [t, setT] = React.useState(undefined);
  // Isti korisnik ne pokreće ponovno učitavanje.
  let setUser = React.useCallback((u) => setT((prev) => (prev && u && prev.id === u.id ? prev : u)), []);
  let [r, setR] = React.useState(undefined);
  let [a, setA] = React.useState(() => localStorage.getItem(FAMILY_KEY));
  let [family, setFamily] = React.useState(null);
  React.useEffect(() => {
    api.getUser().then(setUser);
    return api.onAuth(setUser);
  }, []);
  let refresh = React.useCallback(async () => {
    if (!t) {
      setR(t === null ? [] : undefined);
      return;
    }
    try {
      setR(await api.myMemberships());
    } catch (error) {
      console.warn('Članstvo', error);
      setTimeout(() => refresh(), 3000);
    }
  }, [t]);
  React.useEffect(() => {
    refresh();
  }, [refresh]);
  let u = React.useMemo(() => {
    if (r?.length) {
      return r.find((e) => e.family_id === a)?.family_id ?? r[0].family_id;
    }
  }, [r, a]);
  React.useEffect(() => {
    if (!u) {
      setFamily(null);
      return;
    }
    let e = true;
    let t = () => api.getFamily(u).then((t) => e && setFamily(t));
    t();
    let n = api.subscribe('families', u, t);
    return () => {
      e = false;
      n();
    };
  }, [u]);
  let { rows } = useTable('members', u);
  let me = React.useMemo(() => {
    if (t) {
      return rows.find((e) => e.user_id === t.id) ?? r?.find((e) => e.family_id === u) ?? null;
    }
    return null;
  }, [rows, r, t, u]);
  let p = {
    user: t,
    memberships: r,
    family,
    members: rows,
    me,
    adult: me?.role === 'admin' || me?.role === 'member',
    admin: me?.role === 'admin',
    memberById: (e) => rows.find((t) => t.id === e),
    selectFamily: (e) => {
      localStorage.setItem(FAMILY_KEY, e);
      setA(e);
    },
    refresh,
  };
  return <SessionContext.Provider value={p}>{children}</SessionContext.Provider>;
}

export function useSession() {
  let e = React.useContext(SessionContext);
  if (!e) {
    throw Error('SessionProvider nedostaje');
  }
  return e;
}
