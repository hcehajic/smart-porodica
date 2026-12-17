import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { expandEvents, useEventDone } from '../calendar/events';
import { api, errorMessage, toast } from '../../lib/api';
import {
  addDays,
  daysUntil,
  formatDayMonth,
  formatLongDate,
  formatTime,
  greeting,
  relativeDays,
  startOfDay,
} from '../../lib/format';
import { enablePush, pushStatus } from '../../lib/push';
import { useSession, useTable } from '../../lib/session';
import { Avatar, CheckCircle, Icon, NestLogo, Sheet } from '../../ui/kit';

export function PushBanner() {
  let [e, setE] = React.useState(null);
  let [n, setN] = React.useState(false);
  React.useEffect(() => {
    if (!api.demo) {
      pushStatus()
        .then(setE)
        .catch(() => setE('unsupported'));
    }
  }, []);
  if (!e || e === 'on' || e === 'unsupported') {
    return null;
  }
  async function i() {
    setN(true);
    try {
      let e = await enablePush();
      setE(e);
      if (e === 'on') {
        toast('Notifikacije su uključene', 'Sad ti stižu spiskovi, obaveze i podsjetnici.');
      } else if (e === 'denied') {
        toast('Notifikacije su blokirane', 'Dozvoli ih u postavkama telefona za ovu aplikaciju.');
      }
    } catch (error) {
      toast('Nije uspjelo', errorMessage(error));
    } finally {
      setN(false);
    }
  }
  return (
    <section
      className="card dark row rise"
      style={{
        borderRadius: 22,
        gap: 12,
        alignItems: 'center',
      }}
    >
      <span
        className="icobox pulse"
        style={{
          background: 'var(--coral)',
          color: 'var(--ink)',
        }}
      >
        <Icon name="bell" />
      </span>
      <div className="grow">
        <div
          style={{
            fontWeight: 800,
            fontSize: 15,
          }}
        >
          Notifikacije su isključene
        </div>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: '#CFE3E1',
          }}
        >
          {e === 'needs-install'
            ? 'Na iPhoneu prvo dodaj aplikaciju na početni ekran, pa ga otvori s ikone.'
            : e === 'denied'
              ? 'Blokirane su u postavkama telefona. Dozvoli ih za ovu aplikaciju.'
              : 'Uključi ih da ti stignu spiskovi i podsjetnici.'}
        </div>
      </div>
      {e === 'off' && (
        <button className="btn coral sm" disabled={n} onClick={i}>
          {n ? '…' : 'Uključi'}
        </button>
      )}
      {e === 'needs-install' && (
        <Link className="btn coral sm" to="/postavke#instalacija">
          Kako?
        </Link>
      )}
    </section>
  );
}

export function HomePage() {
  let { family, members, me, adult, memberById } = useSession();
  let { doneOf, toggle } = useEventDone();
  let family_id = family.id;
  let c = useNavigate();
  let [l, setL] = React.useState(false);
  let { rows } = useTable('events', family_id);
  let { rows: rows_1 } = useTable('shopping_items', family_id);
  let { rows: rows_2 } = useTable('shopping_lists', family_id);
  let { rows: rows_3 } = useTable('documents', adult ? family_id : undefined);
  let { rows: rows_4 } = useTable('vehicle_deadlines', adult ? family_id : undefined);
  let { rows: rows_5 } = useTable('vehicles', adult ? family_id : undefined);
  let { rows: rows_6 } = useTable('bills', adult ? family_id : undefined);
  let { rows: rows_7 } = useTable('warranties', adult ? family_id : undefined);
  let { rows: rows_8 } = useTable('pet_events', family_id);
  let { rows: rows_9 } = useTable('pets', family_id);
  let S = startOfDay(new Date());
  let C = React.useMemo(() => expandEvents(rows, S, addDays(S, 1)), [rows]);
  let w = React.useMemo(() => {
    let e = [];
    for (let t of rows_3) {
      if (!t.expires_on) {
        continue;
      }
      let n = daysUntil(t.expires_on);
      if (n <= 30) {
        e.push({
          key: t.id,
          title: `${t.title} · ${memberById(t.member_id)?.name ?? ''}`,
          sub: `${formatDayMonth(t.expires_on)} — ${n < 0 ? `istekao ${relativeDays(n)}` : relativeDays(n)}`,
          days: n,
          icon: 'passport',
          to: '/porodica',
          action: n < 0 ? 'Obnovi' : 'Pogledaj',
        });
      }
    }
    for (let t of rows_4) {
      let n = daysUntil(t.due_on);
      if (n <= 30) {
        e.push({
          key: t.id,
          title: `${t.title} · ${rows_5.find((e) => e.id === t.vehicle_id)?.name ?? ''}`,
          sub: `${formatDayMonth(t.due_on)} — ${relativeDays(n)}`,
          days: n,
          icon: 'car',
          to: `/vozilo/${t.vehicle_id}`,
          action: 'Detalji',
        });
      }
    }
    for (let t of rows_6) {
      if (t.paid_on) {
        continue;
      }
      let n = daysUntil(t.due_on);
      if (n <= 7) {
        e.push({
          key: t.id,
          title: `Račun · ${t.name}`,
          sub: `${formatDayMonth(t.due_on)} — ${relativeDays(n)}`,
          days: n,
          icon: 'receipt',
          to: '/racuni',
          action: 'Plati',
        });
      }
    }
    for (let t of rows_7) {
      if (!t.expires_on) {
        continue;
      }
      let n = daysUntil(t.expires_on);
      if (n >= 0 && n <= 30) {
        e.push({
          key: t.id,
          title: `Garancija · ${t.name}`,
          sub: `${formatDayMonth(t.expires_on)} — ${relativeDays(n)}`,
          days: n,
          icon: 'shield',
          to: '/garancije',
          action: 'Pogledaj',
        });
      }
    }
    for (let t of rows_8) {
      if (t.done_on) {
        continue;
      }
      let n = daysUntil(t.due_on);
      if (n <= 7) {
        e.push({
          key: t.id,
          title: `${rows_9.find((e) => e.id === t.pet_id)?.name ?? 'Ljubimac'} · ${t.title}`,
          sub: `${formatDayMonth(t.due_on)} — ${relativeDays(n)}`,
          days: n,
          icon: 'paw',
          to: '/ljubimci',
          action: 'Otvori',
        });
      }
    }
    return e.sort((e, t) => e.days - t.days);
  }, [rows_3, rows_4, rows_5, rows_6, rows_7, rows_8, rows_9, memberById]);
  let T = rows_1.filter((e) => !e.checked);
  let ee = [...rows_2].sort((e, t) => e.position - t.position)[0];
  let E = ee ? T.filter((e) => e.list_id === ee.id).length : 0;
  let te = (e) => {
    if (e % 10 == 1 && e % 100 != 11) {
      return 'stavka';
    }
    if (e % 10 >= 2 && e % 10 <= 4 && (e % 100 < 12 || e % 100 > 14)) {
      return 'stavke';
    }
    return 'stavki';
  };
  let D = [...rows_2]
    .sort((e, t) => e.position - t.position)
    .map((l_1) => ({
      l: l_1,
      n: T.filter((t) => t.list_id === l_1.id).length,
    }))
    .filter((e) => e.n > 0);
  let ne =
    D.length === 1
      ? `${D[0].l.name} · ${T.length} ${te(T.length)}`
      : D.length > 1
        ? `Kupovina · ${T.length} ${te(T.length)}`
        : `${ee?.name ?? 'Kupovina'} · ${E} ${te(E)}`;
  async function re(e) {
    try {
      await api.update('events', e.id, {
        driver_id: me.id,
      });
      toast('Super, preuzeo/la si!', 'Ostali su obaviješteni.');
      api.notify({
        family_id,
        title: `${me.name} preuzima`,
        body: `${e.title} u ${formatTime(e.starts_at)}: ${me.name} vodi/vozi.`,
        url: '/kalendar',
      });
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function ie(e) {
    await api.update('events', e.id, {
      driver_id: null,
    });
  }
  return (
    <div className="screen">
      <header
        className="topbar rise"
        style={{
          alignItems: 'flex-start',
        }}
      >
        <div
          className="stack"
          style={{
            gap: 4,
          }}
        >
          <Link
            to="/postavke"
            className="row"
            style={{
              gap: 6,
              fontFamily: 'var(--display)',
              fontWeight: 600,
              fontSize: 15,
              color: 'var(--violet)',
              textDecoration: 'none',
            }}
          >
            <NestLogo /> {family.name}
          </Link>
          <h1
            style={{
              fontSize: 26,
              lineHeight: 1.15,
            }}
          >
            {greeting()}
            {', '}
            {me.name}
          </h1>
          <p
            className="sub"
            style={{
              margin: 0,
            }}
          >
            {formatLongDate(new Date())}
          </p>
        </div>
        <Link
          to="/porodica?tab=clanovi"
          className="avatars"
          aria-label="Članovi porodice"
          style={{
            paddingTop: 4,
            textDecoration: 'none',
          }}
        >
          {members.slice(0, 5).map((e) => (
            <Avatar key={e.id} m={e} />
          ))}
        </Link>
      </header>
      <PushBanner />
      <section
        className="card violet rise d1"
        style={{
          borderRadius: 24,
          padding: 16,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          aria-hidden
          className="float"
          style={{
            position: 'absolute',
            right: -26,
            top: -56,
            width: 104,
            height: 104,
            borderRadius: '50%',
            background: 'var(--coral)',
          }}
        />
        <div
          aria-hidden
          style={{
            position: 'absolute',
            right: 70,
            bottom: -40,
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: '#13918F',
          }}
        />
        <p
          style={{
            margin: 0,
            fontFamily: 'var(--display)',
            fontSize: 18,
            fontWeight: 600,
            position: 'relative',
          }}
        >
          Danas u gnijezdu
        </p>
        <div
          className="grid3"
          style={{
            position: 'relative',
          }}
        >
          <Link
            to="/kalendar"
            className="stat"
            style={{
              color: '#fff',
              textDecoration: 'none',
            }}
          >
            <b>{C.length - C.filter((e) => doneOf(e.ev, e.start)).length}</b>
            <span>{C.length && C.every((e) => doneOf(e.ev, e.start)) ? 'sve gotovo' : 'za uraditi'}</span>
          </Link>
          <a
            href="#rokovi"
            className="stat"
            style={{
              color: '#fff',
              textDecoration: 'none',
            }}
          >
            <b>{w.length}</b>
            <span>{adult ? 'rokova' : 'podsjetnika'}</span>
          </a>
          <Link
            to="/kupovina"
            className="stat"
            style={{
              color: '#fff',
              textDecoration: 'none',
            }}
          >
            <b>{T.length}</b>
            <span>za kupiti</span>
          </Link>
        </div>
      </section>
      {w.length > 0 && (
        <section id="rokovi" className="stack rise d2">
          <h2
            style={{
              fontSize: 18,
            }}
          >
            Ističe uskoro
          </h2>
          {w.slice(0, 4).map((e, t) => {
            let n = e.days < 0;
            return (
              <div
                key={e.key}
                className="card row"
                style={{
                  padding: 12,
                }}
              >
                <span className={`icobox ${t === 0 ? 'pulse' : ''} ${n ? 'bad-soft' : 'warn-soft'}`}>
                  <Icon name={e.icon} />
                </span>
                <div className="grow">
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 15,
                    }}
                  >
                    {e.title}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: n ? 'var(--bad-fg)' : 'var(--muted)',
                    }}
                  >
                    {e.sub}
                  </div>
                </div>
                <Link to={e.to} className="btn soft sm">
                  {e.action}
                </Link>
              </div>
            );
          })}
        </section>
      )}
      <section className="stack rise d3">
        <div className="section-title">
          <h2>Danas</h2>
          <Link to="/kalendar">Cijeli kalendar</Link>
        </div>
        {C.length === 0 ? (
          <div
            className="card"
            style={{
              fontWeight: 700,
              color: 'var(--muted)',
              fontSize: 14,
            }}
          >
            Danas nema ništa u kalendaru. Uživajte!
          </div>
        ) : (
          <div className="card list">
            {C.map(({ ev, start, key }) => {
              let s = doneOf(ev, start);
              let c = ev.member_ids.length ? memberById(ev.member_ids[0]) : null;
              let l = memberById(ev.driver_id);
              return (
                <div
                  key={key}
                  className="item"
                  style={{
                    background: s ? 'var(--ok-bg)' : undefined,
                    transition: 'background .25s',
                  }}
                >
                  <CheckCircle done={!!s} onClick={() => toggle(ev, start)} />
                  <span
                    style={{
                      fontFamily: 'var(--display)',
                      fontWeight: 600,
                      fontSize: ev.all_day ? 11.5 : 14,
                      width: 44,
                      lineHeight: 1.1,
                      color: ev.all_day ? 'var(--muted)' : undefined,
                    }}
                  >
                    {ev.all_day ? 'u toku dana' : formatTime(start.toISOString())}
                  </span>
                  <div className="grow">
                    <div
                      className="t"
                      style={{
                        fontSize: 14,
                        textDecoration: s ? 'line-through' : undefined,
                        color: s ? 'var(--muted)' : undefined,
                      }}
                    >
                      <span
                        className="dot"
                        style={{
                          width: 8,
                          height: 8,
                          marginRight: 6,
                          display: 'inline-block',
                          verticalAlign: 'middle',
                          background: c?.color ?? 'var(--violet)',
                        }}
                      />
                      {ev.title}
                      {c && ev.member_ids.length === 1 && !ev.title.includes(c.name) ? ` · ${c.name}` : ''}
                    </div>
                    {s ? (
                      <div
                        className="s"
                        style={{
                          color: 'var(--ok-fg)',
                          fontWeight: 800,
                        }}
                      >
                        {'Završio/la '}
                        {memberById(s.done_by)?.name ?? ''}
                        {' u '}
                        {formatTime(s.done_at)}
                      </div>
                    ) : ev.needs_driver ? (
                      l ? (
                        <div
                          className="s pop"
                          style={{
                            color: 'var(--ok-fg)',
                            fontWeight: 800,
                          }}
                        >
                          {l.name}
                          {' vodi'}
                        </div>
                      ) : (
                        <div
                          className="s"
                          style={{
                            color: 'var(--bad-fg)',
                            fontWeight: 700,
                          }}
                        >
                          Niko još ne vodi
                        </div>
                      )
                    ) : (
                      <div className="s">
                        {ev.member_ids.length === 0
                          ? 'Cijela porodica'
                          : ev.member_ids
                              .map((e) => memberById(e)?.name)
                              .filter(Boolean)
                              .join(', ')}
                      </div>
                    )}
                  </div>
                  {!s && ev.needs_driver && !l && (
                    <button className="btn coral sm pulse" onClick={() => re(ev)}>
                      Ja ću
                    </button>
                  )}
                  {!s && ev.needs_driver && l?.id === me.id && (
                    <button
                      className="iconbtn pop ok-soft"
                      style={{
                        width: 40,
                        height: 40,
                      }}
                      onClick={() => ie(ev)}
                      aria-label="Poništi"
                    >
                      <Icon name="check" stroke={2.6} size={20} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <Link
        to="/kupovina"
        className="card coral row rise d4"
        style={{
          textDecoration: 'none',
          color: 'var(--ink)',
        }}
      >
        <span
          className="icobox"
          style={{
            background: 'var(--coral)',
          }}
        >
          <Icon name="bag" />
        </span>
        <div className="grow">
          <div
            style={{
              fontWeight: 800,
              fontSize: 15,
            }}
          >
            {ne}
          </div>
          <div
            style={{
              fontSize: 12.5,
              color: 'var(--coral-ink)',
              fontWeight: 700,
            }}
          >
            {D.length > 1
              ? D.map((e) => `${e.l.name} ${e.n}`).join(' · ') + (T.some((e) => e.urgent) ? ' · ima hitnih!' : '')
              : T.some((e) => e.urgent)
                ? 'Ima hitnih stavki!'
                : T.length
                  ? 'Pogledaj spisak'
                  : 'Spisak je prazan'}
          </div>
        </div>
        <Icon name="next" stroke={2.4} />
      </Link>
      <button className="fab float" aria-label="Dodaj novo" onClick={() => setL(true)}>
        <Icon name="plus" size={26} stroke={2.6} />
      </button>
      <Sheet open={l} onClose={() => setL(false)} title="Dodaj">
        <div className="grid2">
          <button className="tile" onClick={() => c('/kupovina?dodaj=1')}>
            <span
              className="icobox"
              style={{
                background: 'var(--coral-soft)',
                color: '#B23A12',
              }}
            >
              <Icon name="bag" />
            </span>
            <span className="t">Za kupiti</span>
          </button>
          <button className="tile" onClick={() => c('/kalendar?novi=1')}>
            <span
              className="icobox"
              style={{
                background: 'var(--violet-soft)',
                color: 'var(--violet-ink)',
              }}
            >
              <Icon name="calendar" />
            </span>
            <span className="t">Obaveza</span>
          </button>
          {adult && (
            <>
              <button className="tile" onClick={() => c('/porodica?novi=dokument')}>
                <span className="icobox warn-soft">
                  <Icon name="passport" />
                </span>
                <span className="t">Dokument</span>
              </button>
              <button className="tile" onClick={() => c('/racuni?novi=1')}>
                <span className="icobox ok-soft">
                  <Icon name="receipt" />
                </span>
                <span className="t">Račun</span>
              </button>
            </>
          )}
        </div>
      </Sheet>
    </div>
  );
}
