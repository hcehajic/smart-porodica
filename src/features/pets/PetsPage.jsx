import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import {
  ageLabel,
  daysUntil,
  formatDate,
  formatDayMonth,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Empty, Field, Icon, Sheet, TopBar } from '../../ui/kit';

export const PET_EVENT_KINDS = [
  ['vakcina', 'Vakcina', 12],
  ['tretman', 'Zaštita od parazita', 1],
  ['veterinar', 'Veterinar', 0],
  ['sisanje', 'Šišanje / kupanje', 2],
  ['ostalo', 'Ostalo', 0],
];

export const SPECIES = ['pas', 'mačka', 'ptica', 'zec', 'hrčak', 'riba', 'ostalo'];

export const PET_COLORS = ['#B45309', '#0F7F6C', '#1F63C6', '#C2337A', '#5B3FD9'];

export function PetsPage() {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('pets', family_id);
  let { rows: rows_1, setRows } = useTable('pet_events', family_id);
  let [a, setA] = React.useState(null);
  let s = rows.find((e) => e.id === a) ?? rows[0];
  let [c, setC] = React.useState(null);
  let [u, setU] = React.useState(null);
  let f = s ? rows_1.filter((e) => e.pet_id === s.id) : [];
  let p = f.filter((e) => !e.done_on).sort((e, t) => e.due_on.localeCompare(t.due_on));
  let m = f
    .filter((e) => e.done_on)
    .sort((e, t) => (t.done_on ?? '').localeCompare(e.done_on ?? ''))
    .slice(0, 6);
  async function h(e) {
    e.preventDefault();
    if (!c) {
      return;
    }
    let n = {
      name: (c.name ?? '').trim(),
      species: c.species ?? 'pas',
      birth_date: c.birth_date || null,
      chip: c.chip?.trim() || null,
      vet: c.vet?.trim() || null,
      note: c.note?.trim() || null,
    };
    try {
      if (c.id) {
        await api.update('pets', c.id, n);
      } else {
        let e = await api.insert('pets', {
          ...n,
          family_id,
        });
        setA(e.id);
      }
      setC(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function g() {
    if (c?.id && confirm(`Obrisati ${c.name} i sve podsjetnike?`)) {
      await api.remove('pets', c.id);
      setC(null);
      setA(null);
    }
  }
  async function v(e) {
    e.preventDefault();
    if (!u || !s) {
      return;
    }
    let n = {
      kind: u.kind ?? 'ostalo',
      title: (u.title ?? '').trim() || PET_EVENT_KINDS.find((e) => e[0] === u.kind)?.[1] || 'Podsjetnik',
      due_on: u.due_on ?? todayIso(),
      note: u.note?.trim() || null,
    };
    try {
      if (u.id) {
        await api.update('pet_events', u.id, n);
      } else {
        await api.insert('pet_events', {
          ...n,
          family_id,
          pet_id: s.id,
        });
      }
      setU(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function y(e) {
    let done_on = todayIso();
    setRows((t) =>
      t.map((t) => {
        if (t.id === e.id) {
          return {
            ...t,
            done_on,
          };
        }
        return t;
      }),
    );
    await api.update('pet_events', e.id, {
      done_on,
    });
    let r = PET_EVENT_KINDS.find((t) => t[0] === e.kind)?.[2] ?? 0;
    if (r) {
      let i = parseIsoDate(done_on);
      i.setMonth(i.getMonth() + r);
      await api.insert('pet_events', {
        family_id,
        pet_id: e.pet_id,
        kind: e.kind,
        title: e.title,
        due_on: toIsoDate(i),
        note: e.note,
      });
      toast('Urađeno', `Sljedeći put: ${formatDate(toIsoDate(i))}`);
    } else {
      toast('Urađeno');
    }
  }
  return (
    <div className="screen">
      <TopBar
        title="Ljubimci"
        right={
          <button
            className="iconbtn coral"
            aria-label="Novi ljubimac"
            onClick={() =>
              setC({
                name: '',
                species: 'pas',
              })
            }
          >
            <Icon name="plus" stroke={2.6} />
          </button>
        }
      />
      {rows.length === 0 ? (
        <Empty
          icon="paw"
          text="Dodaj ljubimca i podsjetnici za vakcine, zaštitu od parazita i veterinara stižu na vrijeme."
        >
          <button
            className="btn primary"
            onClick={() =>
              setC({
                name: '',
                species: 'pas',
              })
            }
          >
            Dodaj ljubimca
          </button>
        </Empty>
      ) : (
        <>
          {rows.length > 1 && (
            <div className="chips scroll rise d1">
              {rows.map((e, t) => (
                <button
                  key={e.id}
                  className="chip"
                  onClick={() => setA(e.id)}
                  style={
                    e.id === s.id
                      ? {
                          background: PET_COLORS[t % PET_COLORS.length],
                          color: '#fff',
                        }
                      : undefined
                  }
                >
                  {e.name}
                </button>
              ))}
            </div>
          )}
          <section
            className="card row rise d1"
            style={{
              background: PET_COLORS[rows.indexOf(s) % PET_COLORS.length],
              color: '#fff',
              borderRadius: 24,
              padding: 16,
              gap: 14,
            }}
          >
            <span
              className="float"
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                background: 'rgba(255,255,255,.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="paw" size={30} fill />
            </span>
            <div className="grow">
              <div
                style={{
                  fontFamily: 'var(--display)',
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                {s.name}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  opacity: 0.92,
                }}
              >
                {s.species}
                {s.birth_date ? ` · ${ageLabel(s.birth_date)}` : ''}
                {s.chip ? ` · čip ${s.chip}` : ''}
              </div>
              {s.vet && (
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    opacity: 0.92,
                  }}
                >
                  {s.vet}
                </div>
              )}
            </div>
            <button
              className="iconbtn"
              style={{
                background: 'rgba(255,255,255,.2)',
                color: '#fff',
              }}
              aria-label="Uredi"
              onClick={() =>
                setC({
                  ...s,
                })
              }
            >
              <Icon name="edit" />
            </button>
          </section>
          <section className="stack rise d2">
            <div className="section-title">
              <h2>Uskoro</h2>
              <button
                className="linkbtn"
                onClick={() =>
                  setU({
                    kind: 'vakcina',
                    title: '',
                    due_on: todayIso(),
                  })
                }
              >
                + Podsjetnik
              </button>
            </div>
            {p.length === 0 ? (
              <div
                className="card muted"
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                Dodaj datum sljedeće vakcine ili zaštite od buha i krpelja.
              </div>
            ) : (
              <div className="stack">
                {p.map((e) => {
                  let t = daysUntil(e.due_on);
                  return (
                    <div
                      key={e.id}
                      className="card row slide"
                      style={{
                        padding: '10px 12px',
                      }}
                    >
                      <button
                        className="grow"
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          textAlign: 'left',
                        }}
                        onClick={() =>
                          setU({
                            ...e,
                          })
                        }
                      >
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 14,
                          }}
                        >
                          {e.title}
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: t < 0 ? 'var(--bad-fg)' : t <= 7 ? 'var(--warn-fg)' : 'var(--muted)',
                          }}
                        >
                          {formatDate(e.due_on)}
                          {' · '}
                          {t < 0 ? `kasni ${relativeDays(t).replace('prije ', '')}` : relativeDays(t)}
                          {e.note ? ` · ${e.note}` : ''}
                        </div>
                      </button>
                      <button className="btn primary sm" onClick={() => y(e)}>
                        Urađeno
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          {m.length > 0 && (
            <section className="stack rise d3">
              <h2
                style={{
                  fontSize: 18,
                }}
              >
                Historija
              </h2>
              <div className="card list">
                {m.map((e) => (
                  <div key={e.id} className="item">
                    <span className="box-check on">
                      <Icon name="check" size={16} stroke={3} />
                    </span>
                    <div className="grow">
                      <div
                        className="t"
                        style={{
                          fontSize: 14,
                        }}
                      >
                        {e.title}
                      </div>
                      <div className="s">{formatDayMonth(e.done_on)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <Sheet open={!!c} onClose={() => setC(null)} title={c?.id ? 'Ljubimac' : 'Novi ljubimac'}>
        {c && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={h}
          >
            <Field label="Ime">
              <input
                required
                autoFocus
                value={c.name ?? ''}
                onChange={(e) =>
                  setC({
                    ...c,
                    name: e.target.value,
                  })
                }
              />
            </Field>
            <div className="field">
              <span>Vrsta</span>
              <div className="chips">
                {SPECIES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`chip ${c.species === e ? 'on' : ''}`}
                    onClick={() =>
                      setC({
                        ...c,
                        species: e,
                      })
                    }
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Datum rođenja (otprilike)">
              <input
                type="date"
                value={c.birth_date ?? ''}
                onChange={(e) =>
                  setC({
                    ...c,
                    birth_date: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Broj čipa">
              <input
                value={c.chip ?? ''}
                onChange={(e) =>
                  setC({
                    ...c,
                    chip: e.target.value,
                  })
                }
                inputMode="numeric"
              />
            </Field>
            <Field label="Veterinar">
              <input
                value={c.vet ?? ''}
                onChange={(e) =>
                  setC({
                    ...c,
                    vet: e.target.value,
                  })
                }
                placeholder="ime i telefon"
              />
            </Field>
            <Field label="Napomena">
              <input
                value={c.note ?? ''}
                onChange={(e) =>
                  setC({
                    ...c,
                    note: e.target.value,
                  })
                }
                placeholder="npr. alergija na…"
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
            {c.id && (
              <button type="button" className="btn danger block" onClick={g}>
                <Icon name="trash" size={18} />
                {' Obriši'}
              </button>
            )}
          </form>
        )}
      </Sheet>
      <Sheet open={!!u} onClose={() => setU(null)} title={u?.id ? 'Podsjetnik' : 'Novi podsjetnik'}>
        {u && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={v}
          >
            <div className="chips">
              {PET_EVENT_KINDS.map(([e, t]) => (
                <button
                  key={e}
                  type="button"
                  className={`chip ${u.kind === e ? 'on' : ''}`}
                  onClick={() =>
                    setU({
                      ...u,
                      kind: e,
                    })
                  }
                >
                  {t}
                </button>
              ))}
            </div>
            <Field label="Naziv (nije obavezno)">
              <input
                value={u.title ?? ''}
                onChange={(e) =>
                  setU({
                    ...u,
                    title: e.target.value,
                  })
                }
                placeholder={PET_EVENT_KINDS.find((e) => e[0] === u.kind)?.[1]}
              />
            </Field>
            <Field label="Datum">
              <input
                type="date"
                required
                value={u.due_on ?? ''}
                onChange={(e) =>
                  setU({
                    ...u,
                    due_on: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Napomena">
              <input
                value={u.note ?? ''}
                onChange={(e) =>
                  setU({
                    ...u,
                    note: e.target.value,
                  })
                }
              />
            </Field>
            {(PET_EVENT_KINDS.find((e) => e[0] === u.kind)?.[2] ?? 0) > 0 && (
              <div className="note">
                {'Kad označiš „Urađeno”, sljedeći podsjetnik se sam doda za '}
                {PET_EVENT_KINDS.find((e) => e[0] === u.kind)[2]}
                {' mj.'}
              </div>
            )}
            <button className="btn primary big block">Sačuvaj</button>
            {u.id && (
              <button
                type="button"
                className="btn danger block"
                onClick={async () => {
                  if (confirm('Obrisati?')) {
                    await api.remove('pet_events', u.id);
                    setU(null);
                  }
                }}
              >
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
