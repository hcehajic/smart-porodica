import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { resetDemo } from '../../lib/demoBackend';
import { disablePush, enablePush, isIos, isStandalone, pushStatus } from '../../lib/push';
import { useSession } from '../../lib/session';
import { ColorPicker, Field, Icon, TopBar } from '../../ui/kit';

export const REMINDER_DAY_OPTIONS = [60, 30, 14, 10, 7, 3, 1];

export function SettingsPage() {
  let { family, me, admin } = useSession();
  let [r, setR] = React.useState(me.name);
  let [a, setA] = React.useState(me.color);
  let [s, setS] = React.useState(family.name);
  let [l, setL] = React.useState('loading');
  let [d, setD] = React.useState('');
  let p = new URLSearchParams(location.search).has('nova-lozinka');
  React.useEffect(() => {
    pushStatus()
      .then(setL)
      .catch(() => setL('unsupported'));
    if (location.hash === '#instalacija') {
      setTimeout(
        () =>
          document.getElementById('instalacija')?.scrollIntoView({
            behavior: 'smooth',
          }),
        200,
      );
    }
  }, []);
  async function m(i) {
    i.preventDefault();
    try {
      await api.update('members', me.id, {
        name: r.trim(),
        color: a,
      });
      if (admin && s.trim() !== family.name) {
        await api.updateFamily(family.id, {
          name: s.trim(),
        });
      }
      toast('Sačuvano');
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function h() {
    try {
      if (l === 'on') {
        await disablePush();
        setL('off');
      } else {
        let e = await enablePush();
        setL(e);
        if (e === 'on') {
          toast('Notifikacije su uključene', 'Pošalji probnu da vidiš kako izgleda.');
        }
      }
    } catch (error) {
      toast('Nije uspjelo', errorMessage(error));
    }
  }
  async function g() {
    let n = await api.notify({
      family_id: family.id,
      to: [me.id],
      title: 'Smart porodica radi!',
      body: 'Ovako će izgledati podsjetnici i obavijesti.',
      url: '/',
    });
    if (!api.demo) {
      switch (n) {
        case null:
          toast('Nije poslano', 'Provjeri internet pa pokušaj ponovo.');
          break;
        case 0:
          toast('Nema prijavljenog uređaja', 'Isključi pa ponovo uključi notifikacije.');
          break;
        default:
          toast('Poslano', 'Obavijest bi trebala stići za par sekundi.');
      }
    }
  }
  async function v(t) {
    let family_reminder_days = family.reminder_days;
    let reminder_days = family_reminder_days.includes(t)
      ? family_reminder_days.filter((e) => e !== t)
      : [...family_reminder_days, t].sort((e, t) => t - e);
    try {
      await api.updateFamily(family.id, {
        reminder_days,
      });
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function y(e) {
    e.preventDefault();
    try {
      await api.updatePassword(d);
      setD('');
      toast('Lozinka promijenjena');
      history.replaceState(null, '', '/postavke');
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function b() {
    if (confirm('Odjaviti se s ovog uređaja?')) {
      await disablePush().catch(() => {});
      await api.signOut();
    }
  }
  return (
    <div className="screen">
      <TopBar title="Postavke" />
      {p && (
        <form
          className="card stack"
          onSubmit={y}
          style={{
            gap: 12,
          }}
        >
          <h2
            style={{
              fontSize: 18,
            }}
          >
            Nova lozinka
          </h2>
          <Field label="Upiši novu lozinku">
            <input
              type="password"
              minLength={6}
              required
              value={d}
              onChange={(e) => setD(e.target.value)}
              autoComplete="new-password"
            />
          </Field>
          <button className="btn primary block">Sačuvaj lozinku</button>
        </form>
      )}
      <section
        className="card stack rise d1"
        style={{
          gap: 12,
        }}
      >
        <div className="row">
          <span
            className="icobox"
            style={{
              background: '#FBE3F0',
              color: '#8E1F57',
            }}
          >
            <Icon name="bell" />
          </span>
          <div className="grow">
            <div
              style={{
                fontWeight: 800,
              }}
            >
              Notifikacije
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--muted)',
              }}
            >
              {
                {
                  loading: 'Provjeravam…',
                  on: 'Uključene na ovom uređaju.',
                  off: 'Isključene. Uključi da dobijaš podsjetnike i poruke od porodice.',
                  denied: 'Blokirane u postavkama preglednika/telefona. Dozvoli ih u postavkama, pa se vrati ovdje.',
                  unsupported: 'Ovaj preglednik ne podržava notifikacije. Probaj Chrome (Android) ili Safari (iPhone).',
                  'needs-install':
                    'Na iPhoneu notifikacije rade tek kad aplikaciju dodaš na početni ekran (upute ispod).',
                }[l]
              }
            </div>
          </div>
        </div>
        {(l === 'on' || l === 'off') && (
          <div
            className="row"
            style={{
              gap: 8,
            }}
          >
            <button className={`btn grow ${l === 'on' ? 'soft' : 'primary'}`} onClick={h}>
              {l === 'on' ? 'Isključi' : 'Uključi notifikacije'}
            </button>
            {l === 'on' && (
              <button className="btn coral" onClick={g}>
                Probna
              </button>
            )}
          </div>
        )}
        <div>
          <div
            className="label"
            style={{
              marginBottom: 6,
            }}
          >
            Podsjetnik prije isteka (dana)
          </div>
          <div className="chips">
            {REMINDER_DAY_OPTIONS.map((t) => {
              let r = family.reminder_days.includes(t);
              return (
                <button key={t} disabled={!admin} className={`chip ${r ? 'on' : ''}`} onClick={() => v(t)}>
                  {t}
                </button>
              );
            })}
          </div>
          {!admin && (
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--muted)',
                marginTop: 6,
              }}
            >
              Ovo mijenja admin porodice.
            </div>
          )}
        </div>
      </section>
      <section
        id="instalacija"
        className="card stack rise d2"
        style={{
          gap: 10,
        }}
      >
        <div className="row">
          <span
            className="icobox"
            style={{
              background: 'var(--violet-soft)',
              color: 'var(--violet-ink)',
            }}
          >
            <Icon name="download" />
          </span>
          <div className="grow">
            <div
              style={{
                fontWeight: 800,
              }}
            >
              Aplikacija na telefonu
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--muted)',
              }}
            >
              {isStandalone() ? 'Već je instalirana.' : 'Dodaj aplikaciju na početni ekran.'}
            </div>
          </div>
        </div>
        {!isStandalone() &&
          (isIos() ? (
            <ol
              style={{
                margin: 0,
                paddingLeft: 20,
                fontWeight: 600,
                fontSize: 14,
                lineHeight: 1.7,
              }}
            >
              <li>
                {'Otvori ovu stranicu u '}
                <b>Safariju</b>.
              </li>
              <li>
                {'Dodirni dugme '}
                <b>Podijeli</b>
                {' (kvadrat sa strelicom).'}
              </li>
              <li>
                {'Izaberi '}
                <b>Dodaj na početni ekran</b>
                {', pa '}
                <b>Dodaj</b>.
              </li>
              <li>Otvori aplikaciju s početnog ekrana i ovdje uključi notifikacije.</li>
            </ol>
          ) : (
            <ol
              style={{
                margin: 0,
                paddingLeft: 20,
                fontWeight: 600,
                fontSize: 14,
                lineHeight: 1.7,
              }}
            >
              <li>
                {'Otvori stranicu u '}
                <b>Chromeu</b>.
              </li>
              <li>
                {'Dodirni '}
                <b>⋮</b>
                {' gore desno.'}
              </li>
              <li>
                {'Izaberi '}
                <b>Instaliraj aplikaciju</b>
                {' ili '}
                <b>Dodaj na početni ekran</b>.
              </li>
            </ol>
          ))}
      </section>
      <form
        className="card stack rise d3"
        style={{
          gap: 12,
        }}
        onSubmit={m}
      >
        <h2
          style={{
            fontSize: 18,
          }}
        >
          Moj profil
        </h2>
        <Field label="Ime">
          <input required value={r} onChange={(e) => setR(e.target.value)} />
        </Field>
        <div className="field">
          <span>Boja</span>
          <ColorPicker value={a} onChange={setA} />
        </div>
        {admin && (
          <Field label="Naziv porodice">
            <input required value={s} onChange={(e) => setS(e.target.value)} />
          </Field>
        )}
        <button className="btn primary block">Sačuvaj</button>
      </form>
      <div className="stack rise d4">
        {api.demo && (
          <button className="btn soft block" onClick={resetDemo}>
            Vrati demo podatke na početak
          </button>
        )}
        <button className="btn danger block" onClick={b}>
          <Icon name="logout" size={18} />
          {' Odjavi se'}
        </button>
        <div
          style={{
            textAlign: 'center',
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--muted)',
          }}
        >
          Smart porodica · verzija 0.2
        </div>
      </div>
    </div>
  );
}
