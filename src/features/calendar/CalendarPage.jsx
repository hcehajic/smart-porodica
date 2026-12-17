import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { expandEvents, useEventDone } from './events';
import { api, errorMessage, toast } from '../../lib/api';
import {
  MONTHS,
  WEEKDAYS_SHORT,
  addDays,
  formatDayMonth,
  formatLongDate,
  formatTime,
  sameDay,
  startOfDay,
  toIsoDate,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Avatar, CheckCircle, Field, Icon, MemberChips, Sheet } from '../../ui/kit';

export const obligationsWord = (e) => {
  if (e % 10 >= 2 && e % 10 <= 4 && (e % 100 < 12 || e % 100 > 14)) {
    return 'obaveze';
  }
  return 'obaveza';
};

export function startOfWeek(e) {
  let t = startOfDay(e);
  return addDays(t, -((t.getDay() + 6) % 7));
}

export function CalendarPage() {
  let { family, members, me, memberById } = useSession();
  let family_id = family.id;
  let [a, o] = useSearchParams();
  let { rows } = useTable('events', family_id);
  let [c, setC] = React.useState(() => startOfDay(new Date()));
  let [u, setU] = React.useState('all');
  let [f, setF] = React.useState(null);
  let [m, setM] = React.useState(false);
  let { doneOf, toggle } = useEventDone();
  let y = startOfWeek(c);
  let b = Array.from(
    {
      length: 7,
    },
    (e, t) => addDays(y, t),
  );
  let x = (e) => u === 'all' || e.ev.member_ids.length === 0 || e.ev.member_ids.includes(u);
  let S = React.useMemo(() => expandEvents(rows, y, addDays(y, 7)).filter(x), [rows, y.getTime(), u]);
  let C = S.filter((e) => sameDay(e.start, c));
  let w = React.useMemo(
    () => expandEvents(rows, addDays(c, 1), addDays(c, 30)).filter(x).slice(0, 6),
    [rows, c.getTime(), u],
  );
  let T = (e = c) => ({
    title: '',
    date: toIsoDate(e),
    time: '',
    member_ids: u === 'all' ? [] : [u],
    needs_driver: false,
    repeat: 'none',
    note: '',
  });
  React.useEffect(() => {
    if (a.get('novi')) {
      setF(T());
      a.delete('novi');
      o(a, {
        replace: true,
      });
    }
  }, [a]);
  function ee(e) {
    let t = new Date(e.starts_at);
    setF({
      id: e.id,
      title: e.title,
      date: toIsoDate(t),
      time: e.all_day ? '' : formatTime(e.starts_at),
      member_ids: e.member_ids,
      needs_driver: e.needs_driver,
      repeat: e.repeat,
      note: e.note ?? '',
    });
  }
  async function E(e) {
    e.preventDefault();
    if (!f) {
      return;
    }
    setM(true);
    let [t, a, o] = f.date.split('-').map(Number);
    let all_day = !f.time;
    let [c, u] = all_day ? [0, 0] : f.time.split(':').map(Number);
    let starts_at = new Date(t, a - 1, o, c, u).toISOString();
    let m = {
      title: f.title.trim(),
      starts_at,
      all_day,
      member_ids: f.member_ids,
      needs_driver: f.needs_driver,
      repeat: f.repeat,
      note: f.note.trim() || null,
    };
    try {
      if (f.id) {
        await api.update('events', f.id, m);
      } else {
        await api.insert('events', {
          ...m,
          family_id,
          created_by: me.id,
        });
        let e = f.member_ids.filter((e) => e !== me.id && memberById(e)?.user_id);
        api.notify({
          family_id,
          to: f.member_ids.length && e.length ? e : undefined,
          title: 'Nova obaveza',
          body: `${me.name} je dodao/la: ${m.title}, ${formatDayMonth(f.date)}${all_day ? '' : ` u ${f.time}`}${f.needs_driver ? ' · ko vodi?' : ''}`,
          url: '/kalendar',
        });
      }
      setC(startOfDay(new Date(starts_at)));
      setF(null);
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    } finally {
      setM(false);
    }
  }
  async function te() {
    if (f?.id && confirm('Obrisati ovu obavezu?')) {
      await api.remove('events', f.id);
      setF(null);
    }
  }
  async function D(e) {
    await api.update('events', e.id, {
      driver_id: me.id,
    });
    api.notify({
      family_id,
      title: `${me.name} preuzima`,
      body: `${e.title} u ${formatTime(e.starts_at)}: ${me.name} vodi/vozi.`,
      url: '/kalendar',
    });
  }
  let ne = `${MONTHS[c.getMonth()][0].toUpperCase()}${MONTHS[c.getMonth()].slice(1)} ${c.getFullYear()}`;
  return (
    <div className="screen">
      <header className="topbar rise">
        <div>
          <h1>Kalendar</h1>
          <p className="sub">{ne}</p>
        </div>
        <button className="iconbtn coral" aria-label="Nova obaveza" onClick={() => setF(T())}>
          <Icon name="plus" size={24} stroke={2.6} />
        </button>
      </header>
      <div className="chips scroll rise d1" role="group" aria-label="Filter po članu">
        <button
          className={`chip ${u === 'all' ? 'on' : ''}`}
          onClick={() => setU('all')}
          style={
            u === 'all'
              ? {
                  background: 'var(--violet)',
                }
              : undefined
          }
        >
          <span
            className="dot"
            style={{
              background: u === 'all' ? '#fff' : 'var(--violet)',
            }}
          />
          {' Svi'}
        </button>
        {members.map((e) => (
          <button
            key={e.id}
            className="chip"
            onClick={() => setU(e.id)}
            aria-pressed={u === e.id}
            style={
              u === e.id
                ? {
                    background: e.color,
                    color: '#fff',
                  }
                : undefined
            }
          >
            <span
              className="dot"
              style={{
                background: u === e.id ? '#fff' : e.color,
              }}
            />{' '}
            {e.name}
          </button>
        ))}
      </div>
      <div
        className="card rise d2"
        style={{
          padding: '8px 6px',
        }}
      >
        <div
          className="row"
          style={{
            justifyContent: 'space-between',
            padding: '0 6px 6px',
          }}
        >
          <button
            className="iconbtn"
            style={{
              width: 36,
              height: 36,
              background: 'var(--bg)',
            }}
            onClick={() => setC(addDays(c, -7))}
            aria-label="Prethodna sedmica"
          >
            <Icon name="back" size={18} stroke={2.4} />
          </button>
          <button className="linkbtn" onClick={() => setC(startOfDay(new Date()))}>
            Danas
          </button>
          <button
            className="iconbtn"
            style={{
              width: 36,
              height: 36,
              background: 'var(--bg)',
            }}
            onClick={() => setC(addDays(c, 7))}
            aria-label="Sljedeća sedmica"
          >
            <Icon name="next" size={18} stroke={2.4} />
          </button>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0,1fr))',
            gap: 2,
          }}
        >
          {b.map((e) => {
            let t = sameDay(e, c);
            let n = sameDay(e, new Date());
            let i = S.filter((t) => sameDay(t.start, e)).slice(0, 3);
            return (
              <button
                key={e.toISOString()}
                onClick={() => setC(e)}
                aria-pressed={t}
                style={{
                  border: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                  padding: '6px 0',
                  borderRadius: 14,
                  background: t ? 'var(--violet)' : 'transparent',
                  color: t ? '#fff' : 'var(--ink)',
                  transition: 'background .2s',
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: t ? '#fff' : n ? 'var(--violet-ink)' : 'var(--muted)',
                  }}
                >
                  {WEEKDAYS_SHORT[e.getDay()]}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--display)',
                    fontSize: 18,
                    fontWeight: 600,
                  }}
                >
                  {e.getDate()}
                </span>
                <span
                  style={{
                    display: 'flex',
                    gap: 2,
                    height: 5,
                  }}
                >
                  {i.map((e) => (
                    <span
                      key={e.key}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        opacity: doneOf(e.ev, e.start) ? 0.35 : 1,
                        background: t ? '#fff' : (memberById(e.ev.member_ids[0])?.color ?? 'var(--violet)'),
                      }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="label">
        {formatLongDate(c)}
        {' · '}
        {C.length} {obligationsWord(C.length)}
        {C.length ? ` · završeno ${C.filter((e) => doneOf(e.ev, e.start)).length}` : ''}
      </div>
      {C.length === 0 ? (
        <button
          className="card"
          style={{
            border: '2px dashed #BFDCD9',
            background: 'transparent',
            fontWeight: 800,
            color: 'var(--violet-ink)',
          }}
          onClick={() => setF(T())}
        >
          + Dodaj nešto za ovaj dan
        </button>
      ) : (
        <div className="stack">
          {C.filter((e) => e.ev.all_day).length > 0 && (
            <div
              className="muted"
              style={{
                fontSize: 12.5,
                fontWeight: 800,
                marginBottom: -4,
              }}
            >
              U toku dana
            </div>
          )}
          {C.filter((e) => e.ev.all_day).map((e) => (
            <EventRow
              key={e.key}
              o={e}
              done={doneOf(e.ev, e.start)}
              onToggle={() => toggle(e.ev, e.start)}
              onOpen={() => ee(e.ev)}
              onClaim={() => D(e.ev)}
            />
          ))}
          {C.some((e) => e.ev.all_day) && C.some((e) => !e.ev.all_day) && (
            <div
              className="muted"
              style={{
                fontSize: 12.5,
                fontWeight: 800,
                marginBottom: -4,
                marginTop: 4,
              }}
            >
              Po satu
            </div>
          )}
          {C.filter((e) => !e.ev.all_day).map((e) => (
            <EventRow
              key={e.key}
              o={e}
              done={doneOf(e.ev, e.start)}
              onToggle={() => toggle(e.ev, e.start)}
              onOpen={() => ee(e.ev)}
              onClaim={() => D(e.ev)}
            />
          ))}
        </div>
      )}
      {w.length > 0 && (
        <>
          <div
            className="label"
            style={{
              marginTop: 6,
            }}
          >
            Uskoro
          </div>
          <div className="card list">
            {w.map((e) => (
              <button key={e.key} className="item" onClick={() => ee(e.ev)}>
                <span
                  className="pill violet"
                  style={{
                    minWidth: 54,
                    textAlign: 'center',
                  }}
                >
                  {formatDayMonth(toIsoDate(e.start))}
                </span>
                <div className="grow">
                  <div
                    className="t"
                    style={{
                      fontSize: 14,
                    }}
                  >
                    {e.ev.title}
                  </div>
                  <div className="s">
                    {e.ev.all_day ? 'u toku dana' : formatTime(e.start.toISOString())}
                    {' · '}
                    {e.ev.member_ids.length ? e.ev.member_ids.map((e) => memberById(e)?.name).join(', ') : 'svi'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
      <Sheet open={!!f} onClose={() => setF(null)} title={f?.id ? 'Uredi obavezu' : 'Nova obaveza'}>
        {f && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={E}
          >
            <Field label="Šta?">
              <input
                required
                value={f.title}
                onChange={(e) =>
                  setF({
                    ...f,
                    title: e.target.value,
                  })
                }
                placeholder="npr. Platiti račun, pedijatar u 12:30, trening…"
              />
            </Field>
            <div className="grid2">
              <Field label="Datum">
                <input
                  type="date"
                  required
                  value={f.date}
                  onChange={(e) =>
                    setF({
                      ...f,
                      date: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Vrijeme (nije obavezno)">
                <input
                  type="time"
                  value={f.time}
                  onChange={(e) =>
                    setF({
                      ...f,
                      time: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <div
              className="row"
              style={{
                justifyContent: 'space-between',
                marginTop: -4,
              }}
            >
              <span
                className="muted"
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {f.time ? `U ${f.time}` : 'Bez vremena: bitno je da se uradi tog dana'}
              </span>
              {f.time && (
                <button
                  type="button"
                  className="linkbtn"
                  onClick={() =>
                    setF({
                      ...f,
                      time: '',
                    })
                  }
                >
                  Bez vremena
                </button>
              )}
            </div>
            <div className="field">
              <span>Za koga? (ništa označeno = cijela porodica)</span>
              <MemberChips
                members={members}
                value={f.member_ids}
                onChange={(e) =>
                  setF({
                    ...f,
                    member_ids: e,
                  })
                }
                multi
              />
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={f.needs_driver}
                onChange={(e) =>
                  setF({
                    ...f,
                    needs_driver: e.target.checked,
                  })
                }
              />
              {' Treba neko da vodi / vozi'}
            </label>
            <Field label="Ponavlja se">
              <select
                value={f.repeat}
                onChange={(e) =>
                  setF({
                    ...f,
                    repeat: e.target.value,
                  })
                }
              >
                <option value="none">Ne ponavlja se</option>
                <option value="weekly">Svake sedmice</option>
                <option value="monthly">Svakog mjeseca</option>
                <option value="yearly">Svake godine (rođendan, godišnjica)</option>
              </select>
            </Field>
            <Field label="Napomena">
              <textarea
                value={f.note}
                onChange={(e) =>
                  setF({
                    ...f,
                    note: e.target.value,
                  })
                }
                placeholder="npr. ponijeti zdravstvenu knjižicu"
              />
            </Field>
            <button className="btn primary big block" disabled={m}>
              {m ? 'Čuvam…' : 'Sačuvaj'}
            </button>
            {f.id && (
              <button type="button" className="btn danger block" onClick={te}>
                <Icon name="trash" size={18} />
                {' Obriši'}
              </button>
            )}
          </form>
        )}
      </Sheet>
    </div>
  );
}

export function EventRow({ o: o_1, done, onToggle, onOpen, onClaim }) {
  let { memberById } = useSession();
  let o_1_ev = o_1.ev;
  let m = memberById(o_1_ev.member_ids[0]);
  let c = memberById(o_1_ev.driver_id);
  let l = o_1_ev.member_ids.length === 0;
  let u = done ? memberById(done.done_by) : undefined;
  return (
    <div
      className="row slide"
      style={{
        alignItems: 'stretch',
        gap: 10,
      }}
    >
      {!o_1_ev.all_day && (
        <div
          style={{
            width: 46,
            paddingTop: 12,
            fontFamily: 'var(--display)',
            fontWeight: 600,
            fontSize: 14,
            color: 'var(--muted)',
            textDecoration: done ? 'line-through' : undefined,
          }}
        >
          {formatTime(o_1.start.toISOString())}
        </div>
      )}
      <div
        className="card row grow"
        style={{
          padding: '10px 12px',
          gap: 10,
          background: done ? 'var(--ok-bg)' : undefined,
          transition: 'background .25s',
        }}
      >
        <CheckCircle done={!!done} onClick={onToggle} />
        <button
          onClick={onOpen}
          className="row grow"
          style={{
            border: 0,
            background: 'none',
            padding: 0,
            textAlign: 'left',
            gap: 10,
            minWidth: 0,
          }}
        >
          <div
            className="grow"
            style={{
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontWeight: 800,
                fontSize: 14,
                textDecoration: done ? 'line-through' : undefined,
                color: done ? 'var(--muted)' : undefined,
              }}
            >
              {o_1_ev.title}
            </div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: done ? 'var(--ok-fg)' : 'var(--muted)',
              }}
            >
              {done ? (
                `Završio/la ${u?.name ?? ''} u ${formatTime(done.done_at)}`
              ) : (
                <>
                  {o_1_ev.needs_driver
                    ? c
                      ? `${c.name} vodi`
                      : 'Niko još ne vodi'
                    : l
                      ? 'Cijela porodica'
                      : o_1_ev.member_ids.map((e) => memberById(e)?.name).join(', ')}
                  {o_1_ev.repeat === 'none' ? '' : ' · ponavlja se'}
                </>
              )}
            </div>
          </div>
          {l ? (
            <span
              className="avatar"
              style={{
                width: 30,
                height: 30,
                background: 'var(--violet)',
                fontSize: 12,
                opacity: done ? 0.5 : 1,
              }}
            >
              S
            </span>
          ) : (
            <span
              style={{
                opacity: done ? 0.5 : 1,
              }}
            >
              <Avatar m={m} size={30} />
            </span>
          )}
        </button>
        {!done && o_1_ev.needs_driver && !c && (
          <button className="btn coral sm" onClick={onClaim}>
            Ja ću
          </button>
        )}
      </div>
    </div>
  );
}
