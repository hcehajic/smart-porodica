import * as React from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage, toast } from '../../lib/api';
import {
  daysUntil,
  deadlineStatus,
  formatDate,
  formatMoney,
  formatNumber,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Icon, Pill, Sheet, TopBar } from '../../ui/kit';

export const DEADLINE_KINDS = [
  ['registracija', 'Registracija i tehnički'],
  ['osiguranje', 'Osiguranje (AO)'],
  ['kasko', 'Kasko'],
  ['gume', 'Zamjena guma'],
  ['vinjeta', 'Vinjeta'],
  ['ostalo', 'Ostalo'],
];

export const COST_CATEGORIES = [
  ['gorivo', 'Gorivo'],
  ['servis', 'Servis'],
  ['registracija', 'Registracija'],
  ['osiguranje', 'Osiguranje'],
  ['gume', 'Gume'],
  ['ostalo', 'Ostalo'],
];

export const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export function VehiclePage() {
  let { id: id_1 } = useParams();
  let t = useNavigate();
  let { family } = useSession();
  let family_id = family.id;
  let { rows, loading } = useTable('vehicles', family_id);
  let { rows: rows_1 } = useTable('vehicle_deadlines', family_id);
  let { rows: rows_2 } = useTable('vehicle_costs', family_id);
  let c = rows.find((t) => t.id === id_1);
  let [l, setL] = React.useState(false);
  let [d, setD] = React.useState('');
  let [p, setP] = React.useState(null);
  let [h, setH] = React.useState(null);
  let [v, setV] = React.useState(null);
  let b = rows_1.filter((t) => t.vehicle_id === id_1).sort((e, t) => e.due_on.localeCompare(t.due_on));
  let x = new Date().getFullYear();
  let S = rows_2.filter((t) => t.vehicle_id === id_1 && t.spent_on.startsWith(String(x)));
  let C = S.reduce((acc, item) => acc + Number(item.amount), 0);
  let w = COST_CATEGORIES.map(([e, t]) => [
    t,
    S.filter((t) => t.category === e).reduce((acc, item) => acc + Number(item.amount), 0),
  ]).filter(([, e]) => e > 0);
  let T = React.useMemo(() => {
    let e = Array(12).fill(0);
    for (let t of S) {
      e[parseIsoDate(t.spent_on).getMonth()] += Number(t.amount);
    }
    return e;
  }, [S]);
  let ee = Math.max(1, ...T);
  if (!loading && !c) {
    return <Navigate to="/porodica?tab=vozila" />;
  }
  if (!c) {
    return null;
  }
  let E = c.km - c.last_service_km;
  let te = c.service_interval_km - E;
  let D = Math.min(100, Math.max(0, (E / c.service_interval_km) * 100));
  let ne = te <= 0 ? 'var(--bad)' : te <= 1000 ? 'var(--warn)' : 'var(--ok)';
  async function re(e) {
    e.preventDefault();
    let t = Number(d);
    if (t) {
      await api.update('vehicles', c.id, {
        km: t,
      });
      setL(false);
      if (c.service_interval_km - (t - c.last_service_km) <= 0) {
        api.notify({
          family_id,
          title: `${c.name}: vrijeme za servis`,
          body: `Kilometraža ${formatNumber(t)} km, servis je na redu.`,
          url: `/vozilo/${c.id}`,
        });
      }
    }
  }
  async function ie() {
    if (confirm('Upisati da je servis urađen na trenutnoj kilometraži?')) {
      await api.update('vehicles', c.id, {
        last_service_km: c.km,
      });
      setH({
        category: 'servis',
        amount: '',
        spent_on: todayIso(),
        note: `Servis na ${c.km} km`,
      });
    }
  }
  async function ae(e) {
    e.preventDefault();
    if (!p) {
      return;
    }
    let t = {
      kind: p.kind ?? 'ostalo',
      title: (p.title ?? '').trim(),
      due_on: p.due_on,
      note: p.note || null,
    };
    try {
      if (p.id) {
        await api.update('vehicle_deadlines', p.id, t);
      } else {
        await api.insert('vehicle_deadlines', {
          ...t,
          family_id,
          vehicle_id: c.id,
        });
      }
      setP(null);
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  async function oe() {
    if (!p?.id) {
      return;
    }
    let e = parseIsoDate(p.due_on);
    e.setFullYear(e.getFullYear() + 1);
    await api.update('vehicle_deadlines', p.id, {
      due_on: toIsoDate(e),
    });
    toast('Obnovljeno', `Sljedeći rok: ${formatDate(toIsoDate(e))}`);
    setP(null);
  }
  async function se() {
    if (p?.id && confirm('Obrisati rok?')) {
      await api.remove('vehicle_deadlines', p.id);
      setP(null);
    }
  }
  async function ce(e) {
    e.preventDefault();
    if (h) {
      try {
        await api.insert('vehicle_costs', {
          family_id,
          vehicle_id: c.id,
          category: h.category,
          amount: Number(h.amount.replace(',', '.')) || 0,
          spent_on: h.spent_on,
          note: h.note || null,
          km: c.km,
        });
        setH(null);
      } catch (error) {
        toast('Nije sačuvano', errorMessage(error));
      }
    }
  }
  async function le(e) {
    e.preventDefault();
    if (v) {
      await api.update('vehicles', c.id, {
        name: v.name.trim(),
        plate: v.plate.trim().toUpperCase() || null,
        service_interval_km: Number(v.interval) || 15000,
        last_service_km: Number(v.last) || 0,
      });
      setV(null);
    }
  }
  async function ue() {
    if (confirm(`Obrisati ${c.name} i sve njegove rokove i troškove?`)) {
      await api.remove('vehicles', c.id);
      t('/porodica?tab=vozila');
    }
  }
  return (
    <div className="screen">
      <TopBar
        title="Vozilo"
        to="/porodica?tab=vozila"
        right={
          <button
            className="iconbtn"
            aria-label="Uredi vozilo"
            onClick={() =>
              setV({
                name: c.name,
                plate: c.plate ?? '',
                interval: String(c.service_interval_km),
                last: String(c.last_service_km),
              })
            }
          >
            <Icon name="edit" />
          </button>
        }
      />
      <section
        className="card violet rise d1"
        style={{
          borderRadius: 24,
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          overflow: 'hidden',
        }}
      >
        <div className="grow">
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            {c.name}
          </div>
          {c.plate && (
            <span
              style={{
                display: 'inline-block',
                marginTop: 4,
                background: '#fff',
                color: 'var(--ink)',
                fontWeight: 800,
                fontSize: 12,
                padding: '3px 8px',
                borderRadius: 6,
                letterSpacing: '.06em',
              }}
            >
              {c.plate}
            </span>
          )}
          <div
            style={{
              marginTop: 10,
              fontSize: 12,
              fontWeight: 700,
              color: '#EAF8F6',
            }}
          >
            Kilometraža
          </div>
          <button
            onClick={() => {
              setD(String(c.km));
              setL(true);
            }}
            style={{
              border: 0,
              background: 'none',
              color: '#fff',
              padding: 0,
              fontFamily: 'var(--display)',
              fontSize: 24,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {formatNumber(c.km)}
            {' km '}
            <Icon name="edit" size={16} />
          </button>
        </div>
        <div
          className="drive"
          style={{
            flexShrink: 0,
          }}
        >
          <svg className="float" width="140" height="66" viewBox="0 0 150 70" aria-hidden="true">
            <path d="M10 50V38q2-8 12-10l23-2 17-14q4-3 10-3h32q6 0 10 4l14 13 10 3q6 2 6 9v12z" fill="#FF7A59" />
            <path d="M66 14l-8 12h34V14z" fill="#fff" opacity=".85" />
            <path d="M97 14v12h25l-12-12z" fill="#fff" opacity=".85" />
            <circle cx="40" cy="52" r="11" fill="#123332" />
            <circle cx="40" cy="52" r="4" fill="#E0EEEC" />
            <circle cx="116" cy="52" r="11" fill="#123332" />
            <circle cx="116" cy="52" r="4" fill="#E0EEEC" />
          </svg>
        </div>
      </section>
      <section className="card stack rise d2">
        <div
          className="row"
          style={{
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: 15,
              }}
            >
              Sljedeći servis
            </div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--muted)',
              }}
            >
              {'svakih '}
              {formatNumber(c.service_interval_km)}
              {' km · zadnji na '}
              {formatNumber(c.last_service_km)}
              {' km'}
            </div>
          </div>
          <button className="btn soft sm" onClick={ie}>
            Urađen
          </button>
        </div>
        <div className="bar">
          <div
            style={{
              width: `${D}%`,
              background: ne,
            }}
          />
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: te <= 0 ? 'var(--bad-fg)' : te <= 1000 ? 'var(--warn-fg)' : 'var(--ok-fg)',
          }}
        >
          {te <= 0 ? `Servis kasni ${formatNumber(-te)} km!` : `Još ${formatNumber(te)} km do servisa`}
        </div>
      </section>
      <section className="stack rise d3">
        <div className="section-title">
          <h2>Rokovi</h2>
          <button
            className="linkbtn"
            onClick={() =>
              setP({
                kind: 'registracija',
                title: 'Registracija i tehnički',
                due_on: todayIso(),
              })
            }
          >
            + Dodaj
          </button>
        </div>
        {b.length === 0 ? (
          <div
            className="card muted"
            style={{
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            Dodaj datum registracije i osiguranja, a aplikacija će podsjetiti 30, 10 i 1 dan ranije.
          </div>
        ) : (
          <div className="card list">
            {b.map((e) => {
              let t = deadlineStatus(e.due_on);
              return (
                <button
                  key={e.id}
                  className="item"
                  onClick={() =>
                    setP({
                      ...e,
                    })
                  }
                >
                  <div className="grow">
                    <div
                      className="t"
                      style={{
                        fontSize: 14,
                      }}
                    >
                      {e.title}
                    </div>
                    <div className="s">
                      {formatDate(e.due_on)}
                      {e.note ? ` · ${e.note}` : ''}
                    </div>
                  </div>
                  <Pill status={t}>{t === 'ok' ? 'važi' : relativeDays(daysUntil(e.due_on))}</Pill>
                </button>
              );
            })}
          </div>
        )}
      </section>
      <section
        className="card rise d4"
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'flex-end',
        }}
      >
        <div className="grow">
          <div className="label">
            {'Troškovi '}
            {x}.
          </div>
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 24,
              fontWeight: 600,
            }}
          >
            {formatMoney(C)}
            {' KM'}
          </div>
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: 'var(--muted)',
              lineHeight: 1.5,
            }}
          >
            {w.map(([e, t]) => `${e} ${formatMoney(t)}`).join(' · ') || 'Još nema unosa'}
          </div>
          <button
            className="linkbtn"
            onClick={() =>
              setH({
                category: 'gorivo',
                amount: '',
                spent_on: todayIso(),
                note: '',
              })
            }
          >
            + Dodaj trošak
          </button>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 4,
            height: 70,
          }}
          role="img"
          aria-label="Troškovi po mjesecima"
        >
          {T.map((e, t) => (
            <div
              key={t}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <span
                className="growbar"
                style={{
                  width: 8,
                  borderRadius: 4,
                  height: Math.round((e / ee) * 52) + 3,
                  background: t === new Date().getMonth() ? 'var(--coral)' : '#8FCFCB',
                  animationDelay: `${0.3 + t * 0.04}s`,
                }}
              />
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 800,
                  color: 'var(--muted)',
                }}
              >
                {MONTH_LETTERS[t]}
              </span>
            </div>
          ))}
        </div>
      </section>
      <Sheet open={l} onClose={() => setL(false)} title="Nova kilometraža">
        <form
          className="stack"
          style={{
            gap: 12,
          }}
          onSubmit={re}
        >
          <Field label="Kilometraža sa sata">
            <input inputMode="numeric" autoFocus value={d} onChange={(e) => setD(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <button className="btn primary big block">Sačuvaj</button>
        </form>
      </Sheet>
      <Sheet open={!!p} onClose={() => setP(null)} title={p?.id ? 'Rok' : 'Novi rok'}>
        {p && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={ae}
          >
            <Field label="Vrsta">
              <select
                value={p.kind}
                onChange={(e) => {
                  let value = e.target.value;
                  setP({
                    ...p,
                    kind: value,
                    title: DEADLINE_KINDS.find((e) => e[0] === value)?.[1] ?? p.title,
                  });
                }}
              >
                {DEADLINE_KINDS.map(([e, t]) => (
                  <option key={e} value={e}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Naziv">
              <input
                required
                value={p.title ?? ''}
                onChange={(e) =>
                  setP({
                    ...p,
                    title: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Datum">
              <input
                type="date"
                required
                value={p.due_on}
                onChange={(e) =>
                  setP({
                    ...p,
                    due_on: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Napomena">
              <input
                value={p.note ?? ''}
                onChange={(e) =>
                  setP({
                    ...p,
                    note: e.target.value,
                  })
                }
                placeholder="npr. osiguravajuća kuća, broj police"
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
            {p.id && (
              <button type="button" className="btn ok block" onClick={oe}>
                <Icon name="check" size={18} stroke={2.6} />
                {' Obnovljeno, pomjeri za godinu dana'}
              </button>
            )}
            {p.id && (
              <button type="button" className="btn danger block" onClick={se}>
                <Icon name="trash" size={18} />
                {' Obriši'}
              </button>
            )}
          </form>
        )}
      </Sheet>
      <Sheet open={!!h} onClose={() => setH(null)} title="Novi trošak">
        {h && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={ce}
          >
            <div className="chips">
              {COST_CATEGORIES.map(([e, t]) => (
                <button
                  key={e}
                  type="button"
                  className={`chip ${h.category === e ? 'on' : ''}`}
                  onClick={() =>
                    setH({
                      ...h,
                      category: e,
                    })
                  }
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="grid2">
              <Field label="Iznos (KM)">
                <input
                  inputMode="decimal"
                  required
                  value={h.amount}
                  onChange={(e) =>
                    setH({
                      ...h,
                      amount: e.target.value,
                    })
                  }
                  placeholder="0,00"
                />
              </Field>
              <Field label="Datum">
                <input
                  type="date"
                  value={h.spent_on}
                  onChange={(e) =>
                    setH({
                      ...h,
                      spent_on: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Napomena">
              <input
                value={h.note}
                onChange={(e) =>
                  setH({
                    ...h,
                    note: e.target.value,
                  })
                }
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!v} onClose={() => setV(null)} title="Uredi vozilo">
        {v && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={le}
          >
            <Field label="Naziv">
              <input
                required
                value={v.name}
                onChange={(e) =>
                  setV({
                    ...v,
                    name: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Tablice">
              <input
                value={v.plate}
                onChange={(e) =>
                  setV({
                    ...v,
                    plate: e.target.value,
                  })
                }
              />
            </Field>
            <div className="grid2">
              <Field label="Servis svakih (km)">
                <input
                  inputMode="numeric"
                  value={v.interval}
                  onChange={(e) =>
                    setV({
                      ...v,
                      interval: e.target.value.replace(/\D/g, ''),
                    })
                  }
                />
              </Field>
              <Field label="Zadnji servis (km)">
                <input
                  inputMode="numeric"
                  value={v.last}
                  onChange={(e) =>
                    setV({
                      ...v,
                      last: e.target.value.replace(/\D/g, ''),
                    })
                  }
                />
              </Field>
            </div>
            <button className="btn primary big block">Sačuvaj</button>
            <button type="button" className="btn danger block" onClick={ue}>
              <Icon name="trash" size={18} />
              {' Obriši vozilo'}
            </button>
          </form>
        )}
      </Sheet>
    </div>
  );
}
