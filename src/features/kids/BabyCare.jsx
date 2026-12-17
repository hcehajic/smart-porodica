import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { formatDayMonth, formatTime, startOfDay } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Icon, Sheet } from '../../ui/kit';

export const BABY_LOG_KINDS = [
  {
    kind: 'hranjenje',
    label: 'Hranjenje',
    letter: 'H',
    bg: 'var(--coral-soft)',
    fg: '#8A3A00',
  },
  {
    kind: 'spavanje',
    label: 'Spavanje',
    letter: 'S',
    bg: '#E3EEFF',
    fg: '#1A4F9C',
  },
  {
    kind: 'pelena',
    label: 'Pelena',
    letter: 'P',
    bg: 'var(--ok-bg)',
    fg: 'var(--ok-fg)',
  },
];

export function timeAgo(e) {
  let t = Math.round((Date.now() - new Date(e).getTime()) / 60000);
  if (t < 1) {
    return 'upravo';
  }
  if (t < 60) {
    return `prije ${t} min`;
  }
  let n = Math.floor(t / 60);
  if (n < 24) {
    return `prije ${n} h ${t % 60 ? `${t % 60} min` : ''}`.trim();
  }
  return formatDayMonth(e.slice(0, 10));
}

export function formatDuration(e) {
  let t = Math.max(0, Math.round(e / 60000));
  let n = Math.floor(t / 60);
  if (n) {
    return `${n} h${t % 60 ? ` ${t % 60} min` : ''}`;
  }
  return `${t} min`;
}

export const hhmm = (e) => `${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`;

export const ymd = (e) =>
  `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;

export function BabyCare({ kid }) {
  let { family, me } = useSession();
  let family_id = family.id;
  let { rows, setRows } = useTable('child_logs', family_id);
  let o = rows.filter((t) => t.member_id === kid.id).sort((e, t) => t.at.localeCompare(e.at));
  let s = startOfDay(new Date()).getTime();
  let [, setC] = React.useState(0);
  React.useEffect(() => {
    let e = setInterval(() => setC((e) => e + 1), 30000);
    return () => clearInterval(e);
  }, []);
  let l = Date.now();
  let u = (e) => {
    if (e.ended_at) {
      return new Date(e.ended_at).getTime();
    }
    return l;
  };
  let d = o.find((e) => e.kind === 'spavanje' && !e.ended_at && l - new Date(e.at).getTime() < 86400000);
  let f = o.filter(
    (e) =>
      new Date(e.at).getTime() >= s ||
      (e.kind === 'spavanje' && (e === d || (e.ended_at && new Date(e.ended_at).getTime() >= s))),
  );
  let p = f
    .filter((e) => e.kind === 'spavanje' && (e.ended_at || e === d))
    .reduce((acc, item) => acc + Math.max(0, u(item) - Math.max(new Date(item.at).getTime(), s)), 0);
  let m = o.find((e) => e.kind === 'spavanje' && e.ended_at);
  let [h, setH] = React.useState(null);
  let [v, setV] = React.useState('');
  let [b, setB] = React.useState(null);
  async function S() {
    try {
      let t = await api.insert('child_logs', {
        family_id,
        member_id: kid.id,
        kind: 'spavanje',
        at: new Date().toISOString(),
        ended_at: null,
        note: null,
        created_by: me.id,
      });
      setRows((e) => {
        if (e.some((e) => e.id === t.id)) {
          return e;
        }
        return [...e, t];
      });
      toast(`${kid.name} spava`, `Od ${formatTime(t.at)}. Kad se probudi, dodirni isto dugme.`);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function C(t) {
    let ended_at = new Date().toISOString();
    setRows((e) =>
      e.map((e) => {
        if (e.id === t.id) {
          return {
            ...e,
            ended_at,
          };
        }
        return e;
      }),
    );
    try {
      await api.update('child_logs', t.id, {
        ended_at,
      });
      toast(
        `${kid.name} se probudio/la`,
        `Spavanje ${formatTime(t.at)}–${formatTime(ended_at)} · ${formatDuration(new Date(ended_at).getTime() - new Date(t.at).getTime())}`,
      );
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  function w(e) {
    let t = e ? new Date(e.at) : new Date(Date.now() - 3600000);
    let n = e?.ended_at ? new Date(e.ended_at) : new Date();
    setB({
      id: e?.id,
      day: ymd(t),
      from: hhmm(t),
      to: hhmm(n),
      awake: !e || !!e.ended_at,
    });
  }
  async function T(t) {
    t.preventDefault();
    if (!b) {
      return;
    }
    let i = new Date(`${b.day}T${b.from}`);
    let o = null;
    if (b.awake) {
      o = new Date(`${b.day}T${b.to}`);
      if (o <= i) {
        o = new Date(o.getTime() + 86400000);
      }
    }
    let s = {
      at: i.toISOString(),
      ended_at: o ? o.toISOString() : null,
    };
    try {
      if (b.id) {
        setRows((e) =>
          e.map((e) => {
            if (e.id === b.id) {
              return {
                ...e,
                ...s,
              };
            }
            return e;
          }),
        );
        await api.update('child_logs', b.id, s);
      } else {
        let t = await api.insert('child_logs', {
          family_id,
          member_id: kid.id,
          kind: 'spavanje',
          ...s,
          note: null,
          created_by: me.id,
        });
        setRows((e) => {
          if (e.some((e) => e.id === t.id)) {
            return e;
          }
          return [...e, t];
        });
      }
      setB(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function ee(kind, i) {
    try {
      let o = await api.insert('child_logs', {
        family_id,
        member_id: kid.id,
        kind,
        at: new Date().toISOString(),
        note: i?.trim() || null,
        created_by: me.id,
      });
      setRows((e) => {
        if (e.some((e) => e.id === o.id)) {
          return e;
        }
        return [...e, o];
      });
      toast('Upisano', `${BABY_LOG_KINDS.find((e) => e.kind === kind)?.label ?? 'Lijek'} · ${formatTime(o.at)}`);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function E(e) {
    setRows((t) => t.filter((t) => t.id !== e));
    await api.remove('child_logs', e).catch(() => {});
  }
  return (
    <>
      <section className="grid3 rise d2">
        {BABY_LOG_KINDS.map((e) => {
          let t = o.find((t) => t.kind === e.kind);
          let n = e.kind === 'spavanje';
          let r = n && !!d;
          let i = r
            ? `spava ${formatDuration(l - new Date(d.at).getTime())}`
            : n && m && m === t
              ? `budan/a ${formatDuration(l - new Date(m.ended_at).getTime())}`
              : t
                ? timeAgo(t.at)
                : 'još ništa';
          return (
            <button
              key={e.kind}
              className="tile"
              onClick={() => {
                if (n) {
                  if (d) {
                    return C(d);
                  }
                  return S();
                }
                return ee(e.kind);
              }}
              onContextMenu={(t) => {
                t.preventDefault();
                if (n) {
                  w();
                } else {
                  setV('');
                  setH(e.kind);
                }
              }}
              style={{
                background: r ? '#1A4F9C' : e.bg,
                color: r ? '#fff' : undefined,
                alignItems: 'center',
                padding: '12px 6px',
                gap: 6,
                transition: 'background .3s',
              }}
            >
              <span
                className={r ? 'pulse' : 'float'}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--display)',
                  fontWeight: 700,
                  fontSize: 18,
                  color: e.fg,
                }}
              >
                {r ? 'Z' : e.letter}
              </span>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                {r ? 'Probudio/la se' : e.label}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: r ? '#DCE8FF' : e.fg,
                }}
              >
                {i}
              </span>
            </button>
          );
        })}
      </section>
      <div
        className="row"
        style={{
          gap: 8,
        }}
      >
        <button
          className="btn soft sm grow"
          onClick={() => {
            setV('');
            setH('hranjenje');
          }}
        >
          + s napomenom
        </button>
        <button className="btn soft sm" onClick={() => w()}>
          Spavanje od–do
        </button>
        <button
          className="btn soft sm"
          onClick={() => {
            setV('');
            setH('lijek');
          }}
        >
          Lijek
        </button>
      </div>
      <section className="stack rise d3">
        <div
          className="row"
          style={{
            justifyContent: 'space-between',
          }}
        >
          <h2
            style={{
              fontSize: 18,
            }}
          >
            {'Danas · '}
            {f.length}
          </h2>
          {p > 0 && (
            <span
              className="pill"
              style={{
                background: '#E3EEFF',
                color: '#1A4F9C',
              }}
            >
              {'Spavao/la danas: '}
              {formatDuration(p)}
            </span>
          )}
        </div>
        {f.length === 0 ? (
          <div
            className="card muted"
            style={{
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            {'Dodirni dugme gore kad '}
            {kid.name}
            {' jede, spava ili promijeni pelenu.'}
          </div>
        ) : (
          <div className="card list">
            {f.map((e) => (
              <div
                key={e.id}
                className="item"
                onClick={e.kind === 'spavanje' ? () => w(e) : undefined}
                style={
                  e.kind === 'spavanje'
                    ? {
                        cursor: 'pointer',
                      }
                    : undefined
                }
              >
                <span
                  style={{
                    fontFamily: 'var(--display)',
                    fontWeight: 600,
                    width: 44,
                  }}
                >
                  {formatTime(e.at)}
                </span>
                <div className="grow">
                  <div
                    className="t"
                    style={{
                      fontSize: 14,
                    }}
                  >
                    {e.kind[0].toUpperCase() + e.kind.slice(1)}
                    {new Date(e.at).getTime() < s ? ' (od juče)' : ''}
                  </div>
                  {e.kind === 'spavanje' ? (
                    <div
                      className="s"
                      style={{
                        color: e.ended_at ? undefined : '#1A4F9C',
                      }}
                    >
                      {e.ended_at
                        ? `${formatTime(e.at)} – ${formatTime(e.ended_at)} · ${formatDuration(new Date(e.ended_at).getTime() - new Date(e.at).getTime())}`
                        : e === d
                          ? `još spava · ${formatDuration(l - new Date(e.at).getTime())}`
                          : 'kraj nije upisan, dodirni za ispravku'}
                    </div>
                  ) : (
                    e.note && <div className="s">{e.note}</div>
                  )}
                </div>
                <button
                  className="iconbtn"
                  style={{
                    width: 34,
                    height: 34,
                    background: 'transparent',
                    color: 'var(--muted)',
                  }}
                  onClick={(t) => {
                    t.stopPropagation();
                    E(e.id);
                  }}
                  aria-label="Obriši"
                >
                  <Icon name="x" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      <Sheet open={!!h} onClose={() => setH(null)} title={h === 'lijek' ? 'Lijek' : 'Upis s napomenom'}>
        {h && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={(e) => {
              e.preventDefault();
              ee(h, v);
              setH(null);
            }}
          >
            {h !== 'lijek' && (
              <div className="chips">
                {BABY_LOG_KINDS.map((e) => (
                  <button
                    key={e.kind}
                    type="button"
                    className={`chip ${h === e.kind ? 'on' : ''}`}
                    onClick={() => setH(e.kind)}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            )}
            <Field label={h === 'lijek' ? 'Koji lijek i doza (kako je propisao doktor)' : 'Napomena'}>
              <input
                autoFocus
                value={v}
                onChange={(e) => setV(e.target.value)}
                placeholder={h === 'lijek' ? 'npr. sirup, prema uputi pedijatra' : 'npr. 180 ml, spavao 1 h'}
                required={h === 'lijek'}
              />
            </Field>
            <button className="btn primary big block">Upiši sada</button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!b} onClose={() => setB(null)} title={b?.id ? 'Ispravi spavanje' : 'Upiši spavanje'}>
        {b && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={T}
          >
            <Field label="Dan kad je zaspao/la">
              <input
                type="date"
                required
                value={b.day}
                onChange={(e) =>
                  setB({
                    ...b,
                    day: e.target.value,
                  })
                }
              />
            </Field>
            <div className="grid2">
              <Field label="Zaspao/la u">
                <input
                  type="time"
                  required
                  value={b.from}
                  onChange={(e) =>
                    setB({
                      ...b,
                      from: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Probudio/la se u">
                <input
                  type="time"
                  required={b.awake}
                  disabled={!b.awake}
                  value={b.to}
                  onChange={(e) =>
                    setB({
                      ...b,
                      to: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <label
              className="row"
              style={{
                gap: 8,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <input
                type="checkbox"
                checked={!b.awake}
                onChange={(e) =>
                  setB({
                    ...b,
                    awake: !e.target.checked,
                  })
                }
              />
              {' Još spava'}
            </label>
            {b.awake &&
              b.from &&
              b.to &&
              (() => {
                let e = new Date(`2000-01-01T${b.from}`).getTime();
                let t = new Date(`2000-01-01T${b.to}`).getTime();
                if (t <= e) {
                  t += 86400000;
                }
                return (
                  <div className="note">
                    {'Spavao/la '}
                    {formatDuration(t - e)}
                    {t - e > 43200000 ? ' (provjeri vrijeme)' : ''}
                    {new Date(`2000-01-01T${b.to}`).getTime() <= e ? ' · probudio/la se sljedeći dan' : ''}
                  </div>
                );
              })()}
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
    </>
  );
}
