import * as React from 'react';
import { api, errorMessage } from '../../lib/api';
import { useSession } from '../../lib/session';
import { ColorPicker, Field, Icon, NestLogo } from '../../ui/kit';

export function FamilySetup() {
  let { refresh, selectFamily } = useSession();
  let n = new URLSearchParams(location.search).get('kod') ?? '';
  let [r, setR] = React.useState(n ? 'join' : 'new');
  let [a, setA] = React.useState('');
  let [s, setS] = React.useState(n ? '#C2337A' : '#1F63C6');
  let [l, setL] = React.useState('');
  let [d, setD] = React.useState(n);
  let [p, setP] = React.useState(false);
  let [h, setH] = React.useState('');
  async function v(n) {
    n.preventDefault();
    setP(true);
    setH('');
    try {
      let n = r === 'new' ? await api.createFamily(l.trim(), a.trim(), s) : await api.joinFamily(d.trim(), a.trim(), s);
      selectFamily(n);
      history.replaceState(null, '', '/');
      await refresh();
    } catch (error) {
      setH(errorMessage(error));
    } finally {
      setP(false);
    }
  }
  return (
    <div className="screen no-nav">
      <div
        className="row rise"
        style={{
          gap: 8,
          color: 'var(--violet)',
          fontFamily: 'var(--display)',
          fontWeight: 600,
          fontSize: 17,
        }}
      >
        <NestLogo size={24} />
        {' Smart porodica'}
      </div>
      <h1
        className="rise"
        style={{
          fontSize: 30,
        }}
      >
        Dobro došli!
      </h1>
      <p
        className="sub rise"
        style={{
          marginTop: -6,
        }}
      >
        Napravi porodicu ili se pridruži postojećoj pomoću koda koji ti je neko poslao.
      </p>
      <div className="grid2 rise d1">
        <button
          type="button"
          className="tile"
          onClick={() => setR('new')}
          style={
            r === 'new'
              ? {
                  boxShadow: '0 0 0 3px var(--violet)',
                }
              : undefined
          }
        >
          <span
            className="icobox"
            style={{
              background: 'var(--violet-soft)',
              color: 'var(--violet-ink)',
            }}
          >
            <Icon name="plus" />
          </span>
          <span className="t">Nova porodica</span>
          <span className="s">Ti postaješ admin</span>
        </button>
        <button
          type="button"
          className="tile"
          onClick={() => setR('join')}
          style={
            r === 'join'
              ? {
                  boxShadow: '0 0 0 3px var(--violet)',
                }
              : undefined
          }
        >
          <span
            className="icobox"
            style={{
              background: 'var(--coral-soft)',
              color: '#B23A12',
            }}
          >
            <Icon name="key" />
          </span>
          <span className="t">Imam kod</span>
          <span className="s">npr. SP-7K2QX</span>
        </button>
      </div>
      <form
        className="stack rise d2"
        style={{
          gap: 12,
        }}
        onSubmit={v}
      >
        {r === 'new' ? (
          <Field label="Naziv porodice">
            <input
              required
              value={l}
              onChange={(e) => setL(e.target.value)}
              placeholder="npr. Porodica Hodžić"
              maxLength={80}
            />
          </Field>
        ) : (
          <Field label="Kod porodice">
            <input
              required
              value={d}
              onChange={(e) => setD(e.target.value.toUpperCase())}
              placeholder="SP-XXXXX"
              autoCapitalize="characters"
              style={{
                letterSpacing: '.08em',
              }}
            />
          </Field>
        )}
        <Field label="Tvoje ime (kako te porodica zove)">
          <input required value={a} onChange={(e) => setA(e.target.value)} placeholder="npr. Lejla" maxLength={60} />
        </Field>
        <div className="field">
          <span>Tvoja boja u kalendaru</span>
          <ColorPicker value={s} onChange={setS} />
        </div>
        {h && <div className="err">{h}</div>}
        <button className="btn primary big block" disabled={p}>
          {p ? 'Sačekaj…' : r === 'new' ? 'Napravi porodicu' : 'Pridruži se'}
        </button>
        <button type="button" className="linkbtn" onClick={() => api.signOut()}>
          Odjavi se
        </button>
      </form>
    </div>
  );
}
