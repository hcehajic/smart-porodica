import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import {
  addDays,
  daysUntil,
  formatDate,
  formatDayMonth,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Avatar, Empty, Field, Icon, MemberChips, Sheet, TopBar } from '../../ui/kit';

export const PACKING_BASE = [
  'Lične karte / pasoši',
  'Zdravstvene knjižice',
  'Punjači i powerbank',
  'Lijekovi i prva pomoć',
  'Odjeća za sve dane',
  'Pidžame',
  'Pribor za higijenu',
  'Grickalice i voda za put',
];

export const PACKING_KIDS = ['Pelene i vlažne maramice', 'Igračke i knjige za put', 'Dječija sjedalica'];

export const PACKING_ABROAD = [
  'Zeleni karton za auto',
  'Putno zdravstveno osiguranje',
  'Strana valuta / kartica',
  'Saglasnost za putovanje djeteta (ako putuje s jednim roditeljem)',
];

export function TripsPage() {
  let { family, members, adult, memberById } = useSession();
  let family_id = family.id;
  let { rows } = useTable('trips', family_id);
  let { rows: rows_1, setRows } = useTable('trip_items', family_id);
  let { rows: rows_2 } = useTable('documents', adult ? family_id : undefined);
  let [l, setL] = React.useState(null);
  let [d, setD] = React.useState(null);
  let [p, setP] = React.useState('');
  let h = React.useMemo(() => {
    let e = todayIso();
    return {
      up: rows.filter((t) => t.ends_on >= e).sort((e, t) => e.starts_on.localeCompare(t.starts_on)),
      past: rows.filter((t) => t.ends_on < e).sort((e, t) => t.starts_on.localeCompare(e.starts_on)),
    };
  }, [rows]);
  let g = rows.find((e) => e.id === l);
  async function save(e) {
    e.preventDefault();
    if (!d) {
      return;
    }
    if ((d.ends_on ?? '') < (d.starts_on ?? '')) {
      return toast('Provjeri datume', 'Povratak ne može biti prije polaska.');
    }
    let t = {
      title: (d.title ?? '').trim(),
      destination: d.destination?.trim() || null,
      abroad: !!d.abroad,
      starts_on: d.starts_on,
      ends_on: d.ends_on,
      member_ids: d.member_ids ?? [],
      note: d.note?.trim() || null,
    };
    try {
      if (d.id) {
        await api.update('trips', d.id, t);
      } else {
        let e = await api.insert('trips', {
          ...t,
          family_id,
        });
        setL(e.id);
      }
      setD(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function del() {
    if (d?.id && confirm('Obrisati putovanje i checklistu?')) {
      await api.remove('trips', d.id);
      setD(null);
      setL(null);
    }
  }
  if (g) {
    let e = rows_1
      .filter((e) => e.trip_id === g.id)
      .sort((e, t) => Number(e.checked) - Number(t.checked) || e.position - t.position);
    let a = e.filter((e) => e.checked).length;
    let l = daysUntil(g.starts_on);
    let h = g.member_ids.length ? g.member_ids.map((e) => memberById(e)).filter(Boolean) : members;
    let _ = h.some((e) => e && e.birth_date && (Date.now() - parseIsoDate(e.birth_date).getTime()) / 31557600000 < 6);
    let b = h.map((e) => {
      let t = g.abroad ? ['pasos'] : ['licna', 'pasos'];
      let n = rows_2
        .filter((n) => n.member_id === e.id && t.includes(n.kind) && n.expires_on)
        .sort((e, t) => t.expires_on.localeCompare(e.expires_on))[0];
      let r = !g.abroad && !!e.birth_date && (Date.now() - parseIsoDate(e.birth_date).getTime()) / 31557600000 < 18;
      if (n) {
        if (n.expires_on < g.ends_on) {
          return {
            m: e,
            st: 'bad',
            text: `${n.title} ističe ${formatDate(n.expires_on)}, prije povratka!`,
          };
        }
        if (g.abroad && n.expires_on < toIsoDate(addDays(parseIsoDate(g.ends_on), 90))) {
          return {
            m: e,
            st: 'warn',
            text: `${n.title} do ${formatDate(n.expires_on)}; neke zemlje traže 3 mj. nakon povratka`,
          };
        }
        return {
          m: e,
          st: 'ok',
          text: `${n.title} važi do ${formatDate(n.expires_on)}`,
        };
      }
      return {
        m: e,
        st: r ? 'warn' : 'bad',
        text: g.abroad ? 'nema upisan pasoš' : 'nema upisan lični dokument',
      };
    });
    async function x(e) {
      setRows((t) =>
        t.map((t) => {
          if (t.id === e.id) {
            return {
              ...t,
              checked: !t.checked,
            };
          }
          return t;
        }),
      );
      await api.update('trip_items', e.id, {
        checked: !e.checked,
      });
    }
    async function S(t) {
      if (!t.trim()) {
        return;
      }
      let n = await api.insert('trip_items', {
        family_id,
        trip_id: g.id,
        text: t.trim(),
        position: e.length,
      });
      setRows((e) => [...e, n]);
      setP('');
    }
    async function C() {
      let t = new Set(e.map((e) => e.text.toLowerCase()));
      let n = [...PACKING_BASE, ...(_ ? PACKING_KIDS : []), ...(g.abroad ? PACKING_ABROAD : [])].filter(
        (e) => !t.has(e.toLowerCase()),
      );
      for (let [t, r] of n.entries()) {
        let n = await api.insert('trip_items', {
          family_id,
          trip_id: g.id,
          text: r,
          position: e.length + t,
        });
        setRows((e) => [...e, n]);
      }
    }
    async function w(e) {
      setRows((t) => t.filter((t) => t.id !== e));
      await api.remove('trip_items', e).catch(() => {});
    }
    return (
      <div className="screen">
        <header className="topbar rise">
          <div className="left">
            <button className="iconbtn" aria-label="Nazad" onClick={() => setL(null)}>
              <Icon name="back" stroke={2.4} />
            </button>
            <h1
              style={{
                fontSize: 25,
              }}
            >
              {g.title}
            </h1>
          </div>
          <button
            className="iconbtn"
            aria-label="Uredi"
            onClick={() =>
              setD({
                ...g,
              })
            }
          >
            <Icon name="edit" />
          </button>
        </header>
        <section
          className="card violet rise d1"
          style={{
            borderRadius: 24,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            aria-hidden
            className="float"
            style={{
              position: 'absolute',
              right: -24,
              top: -30,
              width: 96,
              height: 96,
              borderRadius: '50%',
              background: 'var(--coral)',
            }}
          />
          <div
            style={{
              position: 'relative',
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#EAF8F6',
              }}
            >
              {g.destination ?? ''}
              {g.abroad ? ' · inostranstvo' : ''}
            </div>
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: 26,
                fontWeight: 600,
              }}
            >
              {l > 0
                ? `Još ${l} ${l % 10 == 1 && l % 100 != 11 ? 'dan' : 'dana'}`
                : l === 0
                  ? 'Polazak danas!'
                  : 'Na putu ste'}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#EAF8F6',
              }}
            >
              {formatDayMonth(g.starts_on)}
              {' – '}
              {formatDate(g.ends_on)}
            </div>
          </div>
          <div
            className="avatars"
            style={{
              position: 'relative',
            }}
          >
            {h.map((e) => e && <Avatar key={e.id} m={e} size={30} />)}
          </div>
        </section>
        {adult && (
          <section className="stack rise d2">
            <h2
              style={{
                fontSize: 18,
              }}
            >
              {g.abroad ? 'Pasoši' : 'Dokumenti'}
            </h2>
            <div className="card list">
              {b.map((e) => (
                <div key={e.m.id} className="item">
                  <Avatar m={e.m} size={34} />
                  <div className="grow">
                    <div
                      className="t"
                      style={{
                        fontSize: 14,
                      }}
                    >
                      {e.m.name}
                    </div>
                    <div
                      className="s"
                      style={{
                        color: e.st === 'bad' ? 'var(--bad-fg)' : e.st === 'warn' ? 'var(--warn-fg)' : 'var(--ok-fg)',
                        fontWeight: 700,
                      }}
                    >
                      {e.text}
                    </div>
                  </div>
                  <span className={`pill ${e.st}`}>{e.st === 'ok' ? 'OK' : e.st === 'warn' ? 'pazi' : 'riješi'}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        <section className="stack rise d3">
          <div className="section-title">
            <h2>
              {'Za ponijeti · '}
              {a}/{e.length}
            </h2>
            {e.length < 4 && (
              <button className="linkbtn" onClick={C}>
                + Osnovna lista
              </button>
            )}
          </div>
          <form
            className="addbar"
            onSubmit={(e) => {
              e.preventDefault();
              S(p);
            }}
          >
            <label className="box">
              <span className="sr-only">Dodaj</span>
              <Icon name="plus" size={20} />
              <input value={p} onChange={(e) => setP(e.target.value)} placeholder="Dodaj stvar…" />
            </label>
            <button
              className="iconbtn violet"
              style={{
                width: 50,
                height: 50,
                borderRadius: 16,
              }}
              aria-label="Dodaj"
            >
              <Icon name="check" stroke={2.6} />
            </button>
          </form>
          {e.length > 0 && (
            <div
              className="card"
              style={{
                padding: '6px 14px',
              }}
            >
              {e.length > 0 && (
                <div
                  className="bar"
                  style={{
                    height: 8,
                    margin: '6px 0',
                  }}
                >
                  <div
                    style={{
                      width: `${(a / e.length) * 100}%`,
                      background: 'var(--ok)',
                    }}
                  />
                </div>
              )}
              {e.map((e) => (
                <div
                  key={e.id}
                  className="row"
                  style={{
                    minHeight: 44,
                    gap: 10,
                  }}
                >
                  <button
                    className="row grow"
                    style={{
                      border: 0,
                      background: 'none',
                      padding: '4px 0',
                      textAlign: 'left',
                      gap: 12,
                    }}
                    onClick={() => x(e)}
                  >
                    <span className={`box-check ${e.checked ? 'on pop' : ''}`}>
                      {e.checked && <Icon name="check" size={16} stroke={3} />}
                    </span>
                    <span
                      className={e.checked ? 'done-text' : ''}
                      style={{
                        fontWeight: 700,
                        fontSize: 15,
                      }}
                    >
                      {e.text}
                    </span>
                  </button>
                  <button
                    className="iconbtn"
                    style={{
                      width: 32,
                      height: 32,
                      background: 'transparent',
                      color: 'var(--muted)',
                    }}
                    aria-label="Ukloni"
                    onClick={() => w(e.id)}
                  >
                    <Icon name="x" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
        <TripSheet tf={d} setTf={setD} save={save} del={del} />
      </div>
    );
  }
  return (
    <div className="screen">
      <TopBar
        title="Putovanja"
        right={
          <button
            className="iconbtn coral"
            aria-label="Novo putovanje"
            onClick={() =>
              setD({
                title: '',
                starts_on: todayIso(),
                ends_on: todayIso(),
                member_ids: members.map((e) => e.id),
                abroad: false,
              })
            }
          >
            <Icon name="plus" stroke={2.6} />
          </button>
        }
      />
      {rows.length === 0 ? (
        <Empty
          icon="mountain"
          text="Planirate put? Dodaj ga i dobit ćeš checklistu za pakovanje i provjeru da li svima važe pasoši."
        >
          <button
            className="btn primary"
            onClick={() =>
              setD({
                title: '',
                starts_on: todayIso(),
                ends_on: todayIso(),
                member_ids: members.map((e) => e.id),
                abroad: false,
              })
            }
          >
            Novo putovanje
          </button>
        </Empty>
      ) : (
        <div className="stack">
          {h.up.map((e, t) => {
            let n = daysUntil(e.starts_on);
            let r = rows_1.filter((t) => t.trip_id === e.id);
            return (
              <button
                key={e.id}
                className={`card row rise d${Math.min(4, t + 1)}`}
                style={{
                  border: 0,
                  textAlign: 'left',
                  padding: 14,
                }}
                onClick={() => setL(e.id)}
              >
                <span
                  className="icobox"
                  style={{
                    background: e.abroad ? '#E3EEFF' : 'var(--violet-soft)',
                    color: e.abroad ? '#1A4F9C' : 'var(--violet-ink)',
                  }}
                >
                  <Icon name="mountain" />
                </span>
                <div className="grow">
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 15,
                    }}
                  >
                    {e.title}
                    {e.destination ? ` · ${e.destination}` : ''}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--muted)',
                    }}
                  >
                    {formatDayMonth(e.starts_on)}
                    {' – '}
                    {formatDayMonth(e.ends_on)}
                    {' · spakovano '}
                    {r.filter((e) => e.checked).length}/{r.length}
                  </div>
                </div>
                <span className={`pill ${n <= 3 && n >= 0 ? 'warn' : 'violet'}`}>
                  {n < 0 ? 'u toku' : relativeDays(n)}
                </span>
              </button>
            );
          })}
          {h.past.length > 0 && (
            <div
              className="label"
              style={{
                marginTop: 8,
              }}
            >
              Prošla putovanja
            </div>
          )}
          {h.past.map((e) => (
            <button
              key={e.id}
              className="card row"
              style={{
                border: 0,
                textAlign: 'left',
                opacity: 0.7,
              }}
              onClick={() => setL(e.id)}
            >
              <div className="grow">
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  {e.title}
                  {e.destination ? ` · ${e.destination}` : ''}
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--muted)',
                  }}
                >
                  {formatDate(e.starts_on)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      <TripSheet tf={d} setTf={setD} save={save} del={del} />
    </div>
  );
}

export function TripSheet({ tf, setTf, save, del }) {
  let { members } = useSession();
  return (
    <Sheet open={!!tf} onClose={() => setTf(null)} title={tf?.id ? 'Uredi putovanje' : 'Novo putovanje'}>
      {tf && (
        <form
          className="stack"
          style={{
            gap: 12,
          }}
          onSubmit={save}
        >
          <Field label="Naziv">
            <input
              required
              autoFocus
              value={tf.title ?? ''}
              onChange={(n) =>
                setTf({
                  ...tf,
                  title: n.target.value,
                })
              }
              placeholder="npr. Ljeto na moru"
            />
          </Field>
          <Field label="Gdje">
            <input
              value={tf.destination ?? ''}
              onChange={(n) =>
                setTf({
                  ...tf,
                  destination: n.target.value,
                })
              }
              placeholder="npr. Makarska"
            />
          </Field>
          <label className="check">
            <input
              type="checkbox"
              checked={!!tf.abroad}
              onChange={(n) =>
                setTf({
                  ...tf,
                  abroad: n.target.checked,
                })
              }
            />
            {' Putujemo u inostranstvo (provjeri pasoše)'}
          </label>
          <div className="grid2">
            <Field label="Polazak">
              <input
                type="date"
                required
                value={tf.starts_on ?? ''}
                onChange={(n) =>
                  setTf({
                    ...tf,
                    starts_on: n.target.value,
                    ends_on: (tf.ends_on ?? '') < n.target.value ? n.target.value : tf.ends_on,
                  })
                }
              />
            </Field>
            <Field label="Povratak">
              <input
                type="date"
                required
                value={tf.ends_on ?? ''}
                onChange={(n) =>
                  setTf({
                    ...tf,
                    ends_on: n.target.value,
                  })
                }
              />
            </Field>
          </div>
          <div className="field">
            <span>Ko putuje</span>
            <MemberChips
              members={members}
              value={tf.member_ids ?? []}
              onChange={(n) =>
                setTf({
                  ...tf,
                  member_ids: n,
                })
              }
              multi
            />
          </div>
          <Field label="Napomena">
            <input
              value={tf.note ?? ''}
              onChange={(n) =>
                setTf({
                  ...tf,
                  note: n.target.value,
                })
              }
              placeholder="smještaj, broj rezervacije…"
            />
          </Field>
          <button className="btn primary big block">Sačuvaj</button>
          {tf.id && (
            <button type="button" className="btn danger block" onClick={del}>
              <Icon name="trash" size={18} />
              {' Obriši putovanje'}
            </button>
          )}
        </form>
      )}
    </Sheet>
  );
}
