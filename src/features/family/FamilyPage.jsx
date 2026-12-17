import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DocumentsTab } from './DocumentsTab';
import { VehiclesTab } from './VehiclesTab';
import { isKid, kidModulesLabel } from '../kids/kidModules';
import { APP_ORIGIN, api, errorMessage, toast } from '../../lib/api';
import { ageLabel } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Avatar, ColorPicker, Field, Icon, Sheet } from '../../ui/kit';

export function FamilyPage() {
  let { adult } = useSession();
  let [t, n] = useSearchParams();
  let r = t.get('tab') || (adult ? 'dokumenti' : 'clanovi');
  let i = (tab) =>
    n(
      {
        tab,
      },
      {
        replace: true,
      },
    );
  let a = adult
    ? [
        ['dokumenti', 'Dokumenti'],
        ['vozila', 'Vozila'],
        ['clanovi', 'Članovi'],
      ]
    : [['clanovi', 'Članovi']];
  return (
    <div className="screen">
      <header className="topbar rise">
        <h1>Porodica</h1>
      </header>
      {a.length > 1 && (
        <nav
          className="seg rise d1"
          style={{
            gridTemplateColumns: 'repeat(3, minmax(0,1fr))',
          }}
          aria-label="Porodica"
        >
          {a.map(([e, t]) => (
            <button key={e} className={r === e ? 'on' : ''} onClick={() => i(e)}>
              {t}
            </button>
          ))}
        </nav>
      )}
      {r === 'dokumenti' && adult && <DocumentsTab />}
      {r === 'vozila' && adult && <VehiclesTab />}
      {r === 'clanovi' && <MembersTab />}
    </div>
  );
}

export function MembersTab() {
  let { family, members, me, admin, adult } = useSession();
  let [a, o] = useSearchParams();
  let s = useNavigate();
  let [c, setC] = React.useState(() => {
    let e = a.get('uredi');
    let n = e ? members.find((t) => t.id === e) : null;
    if (n) {
      return {
        id: n.id,
        name: n.name,
        color: n.color,
        role: n.role,
        birth_date: n.birth_date ?? '',
        hasAccount: !!n.user_id,
      };
    }
    if (a.get('novo') === 'dijete') {
      return {
        name: '',
        color: '#0F7F6C',
        role: 'child',
        birth_date: '',
        hasAccount: false,
      };
    }
    return null;
  });
  function onClose() {
    setC(null);
    if (a.get('uredi') || a.get('novo')) {
      a.delete('uredi');
      a.delete('novo');
      o(a, {
        replace: true,
      });
    }
  }
  let url = `${APP_ORIGIN}/?kod=${family.invite_code}`;
  async function f() {
    let t = `Pridruži se našoj porodici u aplikaciji Smart porodica. Kod: ${family.invite_code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Smart porodica',
          text: t,
          url,
        });
      } catch {}
    } else {
      await navigator.clipboard.writeText(`${t}
${url}`);
      toast('Kopirano', 'Pošalji poruku članu porodice.');
    }
  }
  async function p() {
    if (confirm('Napraviti novi kod? Stari više neće raditi.')) {
      try {
        await api.regenerateInvite(family.id);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  async function m(t) {
    t.preventDefault();
    if (!c) {
      return;
    }
    let n = {
      name: c.name.trim(),
      color: c.color,
      role: c.role,
      birth_date: c.birth_date || null,
    };
    try {
      if (c.id) {
        await api.update('members', c.id, n);
        onClose();
      } else {
        let t = await api.insert('members', {
          ...n,
          family_id: family.id,
        });
        onClose();
        if (isKid(t)) {
          s(`/djeca/${t.id}`);
        }
      }
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  async function h() {
    if (c?.id && confirm(`Ukloniti ${c.name} iz porodice? Brišu se i njegovi/njeni dokumenti.`)) {
      try {
        await api.remove('members', c.id);
        onClose();
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  let g = (e) =>
    ({
      admin: 'Admin',
      member: 'Odrasli',
      child: 'Dijete',
      guest: 'Gost',
    })[e.role];
  return (
    <>
      <section
        className="card dark rise d1"
        style={{
          borderRadius: 22,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          className="label"
          style={{
            color: '#CFE3E1',
          }}
        >
          Kod za pozivanje
        </div>
        <div
          style={{
            fontFamily: 'var(--display)',
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: '.08em',
            color: 'var(--sun)',
          }}
        >
          {family.invite_code}
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: '#CFE3E1',
          }}
        >
          Pošalji kod ili link supruzi/suprugu, djeci, baki… Kad se prijave, upišu kod i odmah su u porodici.
        </div>
        <div
          className="row"
          style={{
            gap: 8,
          }}
        >
          <button className="btn coral grow" onClick={f}>
            <Icon name="share" size={18} />
            {' Pošalji pozivnicu'}
          </button>
          {admin && (
            <button
              className="btn sm"
              style={{
                background: '#1C4746',
                color: '#fff',
                minHeight: 44,
              }}
              onClick={p}
            >
              Novi kod
            </button>
          )}
        </div>
      </section>
      <div className="card list rise d2">
        {members.map((e) => {
          let t = isKid(e);
          let a = admin || e.id === me.id;
          let o = t && (adult || e.id === me.id);
          return (
            <button
              key={e.id}
              className="item"
              disabled={!a && !o}
              onClick={() => {
                if (o) {
                  return s(`/djeca/${e.id}`);
                }
                return setC({
                  id: e.id,
                  name: e.name,
                  color: e.color,
                  role: e.role,
                  birth_date: e.birth_date ?? '',
                  hasAccount: !!e.user_id,
                });
              }}
            >
              <Avatar m={e} size={42} />
              <div className="grow">
                <div className="t">
                  {e.name}
                  {e.id === me.id ? ' (ti)' : ''}
                </div>
                <div className="s">
                  {g(e)}
                  {e.birth_date ? ` · ${ageLabel(e.birth_date)}` : ''}
                  {e.user_id ? '' : ' · bez naloga'}
                </div>
                {t && (
                  <div
                    className="s"
                    style={{
                      color: 'var(--violet)',
                    }}
                  >
                    {kidModulesLabel(e)}
                  </div>
                )}
              </div>
              {t && <span className="pill violet">Profil</span>}
              {(a || o) && <Icon name="next" size={18} />}
            </button>
          );
        })}
      </div>
      {admin && (
        <button
          className="btn soft block"
          onClick={() =>
            setC({
              name: '',
              color: '#0F7F6C',
              role: 'child',
              birth_date: '',
              hasAccount: false,
            })
          }
        >
          <Icon name="plus" size={18} stroke={2.6} />
          {' Dodaj člana bez telefona (npr. bebu)'}
        </button>
      )}
      <Sheet open={!!c} onClose={onClose} title={c?.id ? 'Član porodice' : 'Novi član'}>
        {c && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={m}
          >
            <Field label="Ime">
              <input
                required
                value={c.name}
                onChange={(e) =>
                  setC({
                    ...c,
                    name: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Datum rođenja (za dječije module i hitnu karticu)">
              <input
                type="date"
                value={c.birth_date}
                onChange={(e) =>
                  setC({
                    ...c,
                    birth_date: e.target.value,
                  })
                }
              />
            </Field>
            <div className="field">
              <span>Boja</span>
              <ColorPicker
                value={c.color}
                onChange={(e) =>
                  setC({
                    ...c,
                    color: e,
                  })
                }
              />
            </div>
            {admin && c.id !== me.id && (
              <Field label="Uloga">
                <select
                  value={c.role}
                  onChange={(e) =>
                    setC({
                      ...c,
                      role: e.target.value,
                    })
                  }
                >
                  <option value="admin">Admin (sve, uključujući članove)</option>
                  <option value="member">Odrasli (sve osim upravljanja članovima)</option>
                  <option value="child">Dijete (kupovina, kalendar, bez dokumenata)</option>
                  <option value="guest">Gost, npr. baka ili dadilja (kupovina, kalendar)</option>
                </select>
              </Field>
            )}
            <button className="btn primary big block">Sačuvaj</button>
            {admin && c.id && c.id !== me.id && (
              <button type="button" className="btn danger block" onClick={h}>
                <Icon name="trash" size={18} />
                {' Ukloni iz porodice'}
              </button>
            )}
          </form>
        )}
      </Sheet>
    </>
  );
}
