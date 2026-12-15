import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { createFamily, joinFamily } from '../../lib/familySetup';
import { Card, PageTitle } from '../../ui/bits';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3 } from '../../ui/tone';
import { inputCls } from './LoginPage';

/** Poslije prve prijave: napravi novu porodicu ili uđi u postojeću kodom. */
export function SetupFamilyPage() {
  const { user, signOut } = useAuth();
  const [myName, setMyName] = useState(user?.displayName?.split(' ')[0] ?? '');
  const [familyName, setFamilyName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    if (!myName.trim()) {
      setError('Upiši svoje ime.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu.');
      setBusy(false);
    }
  };

  return (
    <Screen tone="grape" heroHeight={220} withTabs={false}>
      <div className="pt-4">
        <PageTitle>Tvoja porodica</PageTitle>
        <p className="mt-1 text-sm text-[#EFE4FF]">Napravi novu porodicu ili uđi kodom koji ti je neko poslao.</p>
      </div>

      <Card delay={0.05} className="mt-4">
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
          Kako da te zovemo?
          <input className={inputCls} value={myName} onChange={(e) => setMyName(e.target.value)} autoComplete="given-name" />
        </label>
      </Card>

      <Card delay={0.1}>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => joinFamily(code, myName.trim()));
          }}
        >
          <h2 className="m-0 text-[17px] font-extrabold">Imam kod</h2>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
            Kod pozivnice
            <input
              className={`${inputCls} text-center text-xl font-extrabold uppercase tracking-[0.2em]`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="K7P 42Q"
              autoCapitalize="characters"
              required
            />
          </label>
          <button disabled={busy} className={`${g3('grape')} press h-12 rounded-2xl border-0 text-[15px] font-extrabold text-white`}>
            Uđi u porodicu
          </button>
        </form>
      </Card>

      <Card delay={0.15}>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => createFamily(user!.uid, familyName.trim() || 'Naša porodica', myName.trim()));
          }}
        >
          <h2 className="m-0 text-[17px] font-extrabold">Nova porodica</h2>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
            Naziv porodice
            <input className={inputCls} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Naša porodica" />
          </label>
          <button disabled={busy} className={`${g3('indigo')} press flex h-12 items-center justify-center gap-2 rounded-2xl border-0 text-[15px] font-extrabold text-white`}>
            <Icon name="plus" size={20} stroke={2.4} />
            Napravi porodicu
          </button>
        </form>
      </Card>

      {error && (
        <p role="alert" className="m-0 rounded-xl bg-warn-bg px-3 py-2 text-sm font-semibold text-warn-fg">
          {error}
        </p>
      )}
      <button onClick={() => void signOut()} className="border-0 bg-transparent py-2 text-sm font-bold text-muted">
        Odjavi se
      </button>
    </Screen>
  );
}
