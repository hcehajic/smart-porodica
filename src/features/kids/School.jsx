import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { daysUntil, formatDayMonth, formatNumber, relativeDays, todayIso } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Icon, Sheet } from '../../ui/kit';

export const SCHOOL_KINDS = {
  kontrolni: 'Kontrolni',
  zadaca: 'Zadaća',
  ponijeti: 'Ponijeti',
  roditeljski: 'Roditeljski',
  ocjena: 'Ocjena',
  ostalo: 'Ostalo',
};

export const SCHOOL_DAYS = ['', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak'];

export function School({ kid }) {
  let { family } = useSession();
  let family_id = family.id;
  let { rows, setRows } = useTable('school_items', family_id);
  let { rows: rows_1 } = useTable('school_timetable', family_id);
  let [o, setO] = React.useState(null);
  let [c, setC] = React.useState(null);
  let u = rows.filter((t) => t.member_id === kid.id);
  let d = u
    .filter((e) => e.kind !== 'ocjena' && !e.done)
    .sort((e, t) => (e.due_on ?? '9').localeCompare(t.due_on ?? '9'));
  let f = u
    .filter((e) => e.kind === 'ocjena' && e.grade)
    .sort((e, t) => (t.due_on ?? '').localeCompare(e.due_on ?? ''));
  let p = f.length ? f.reduce((acc, item) => acc + (item.grade ?? 0), 0) / f.length : 0;
  let m = ((new Date().getDay() + 6) % 7) + 1;
  let h = m > 5 ? 1 : m;
  let g = rows_1.find((t) => t.member_id === kid.id && t.weekday === h);
  let v = [...new Set(rows_1.filter((t) => t.member_id === kid.id).flatMap((e) => e.subjects))];
  let y = [
    ['#FFEBD6', '#8A3A00'],
    ['#E3EEFF', '#1A4F9C'],
    ['var(--ok-bg)', 'var(--ok-fg)'],
    ['#FBE3F0', '#8E1F57'],
    ['var(--violet-soft)', 'var(--violet-ink)'],
  ];
  async function b(e) {
    setRows((t) =>
      t.map((t) => {
        if (t.id === e.id) {
          return {
            ...t,
            done: !t.done,
          };
        }
        return t;
      }),
    );
    await api.update('school_items', e.id, {
      done: !e.done,
    });
  }
  async function x(t) {
    t.preventDefault();
    if (o) {
      try {
        await api.insert('school_items', {
          family_id,
          member_id: kid.id,
          kind: o.kind,
          title: o.title.trim() || SCHOOL_KINDS[o.kind],
          subject: o.subject.trim() || null,
          due_on: o.due_on || null,
          grade: o.kind === 'ocjena' ? Number(o.grade) : null,
          done: o.kind === 'ocjena',
        });
        setO(null);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  async function S(t) {
    t.preventDefault();
    if (c) {
      try {
        for (let t = 1; t <= 5; t++) {
          let subjects = c[t]
            .split(',')
            .map((e) => e.trim())
            .filter(Boolean);
          let i = rows_1.find((n) => n.member_id === kid.id && n.weekday === t);
          if (i) {
            await api.update('school_timetable', i.id, {
              subjects,
            });
          } else if (subjects.length) {
            await api.insert('school_timetable', {
              family_id,
              member_id: kid.id,
              weekday: t,
              subjects,
            });
          }
        }
        setC(null);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  return (
    <>
      <section className="card stack rise d2">
        <div
          className="row"
          style={{
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              fontWeight: 800,
              fontSize: 15,
            }}
          >
            {m > 5 ? 'Ponedjeljak u školi' : 'Danas u školi'}
          </div>
          <button
            className="linkbtn"
            onClick={() =>
              setC([
                '',
                ...[1, 2, 3, 4, 5].map(
                  (t) => rows_1.find((n) => n.member_id === kid.id && n.weekday === t)?.subjects.join(', ') ?? '',
                ),
              ])
            }
          >
            {g ? 'Raspored' : '+ Upiši raspored'}
          </button>
        </div>
        {g?.subjects.length ? (
          <div className="chips">
            {g.subjects.map((e, t) => {
              let [n, r] = y[v.indexOf(e) % y.length] ?? y[t % 5];
              return (
                <span
                  key={t}
                  className="pill"
                  style={{
                    background: n,
                    color: r,
                    fontSize: 12.5,
                    padding: '6px 10px',
                  }}
                >
                  {e}
                </span>
              );
            })}
          </div>
        ) : (
          <div
            className="muted"
            style={{
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            Upiši raspored časova jednom i uvijek ćeš znati šta je danas.
          </div>
        )}
      </section>
      <section className="stack rise d3">
        <div className="section-title">
          <h2>Uskoro</h2>
          <button
            className="linkbtn"
            onClick={() =>
              setO({
                kind: 'kontrolni',
                title: '',
                subject: '',
                due_on: todayIso(),
                grade: '5',
              })
            }
          >
            + Dodaj
          </button>
        </div>
        {d.length === 0 ? (
          <div
            className="card muted"
            style={{
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            Nema ničeg na vidiku. Dodaj kontrolni, zadaću ili roditeljski sastanak.
          </div>
        ) : (
          <div className="card list">
            {d.map((e) => {
              let t = e.due_on ? daysUntil(e.due_on) : null;
              return (
                <div key={e.id} className="item">
                  <button
                    onClick={() => b(e)}
                    className="box-check"
                    style={{
                      background: 'none',
                    }}
                    aria-label="Urađeno"
                  />
                  <div className="grow">
                    <div
                      className="t"
                      style={{
                        fontSize: 14,
                      }}
                    >
                      {e.title}
                      {e.subject && !e.title.includes(e.subject) ? ` · ${e.subject}` : ''}
                    </div>
                    <div className="s">
                      {SCHOOL_KINDS[e.kind]}
                      {e.due_on ? ` · ${formatDayMonth(e.due_on)}` : ''}
                    </div>
                  </div>
                  {t !== null && (
                    <span className={`pill ${t < 0 ? 'bad' : t <= 2 ? 'warn' : 'none'}`}>{relativeDays(t)}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <section className="stack rise d4">
        <div className="section-title">
          <h2>Ocjene{f.length ? ` · prosjek ${formatNumber(p, 2)}` : ''}</h2>
          <button
            className="linkbtn"
            onClick={() =>
              setO({
                kind: 'ocjena',
                title: '',
                subject: '',
                due_on: todayIso(),
                grade: '5',
              })
            }
          >
            + Ocjena
          </button>
        </div>
        {f.length > 0 && (
          <div className="card list">
            {f.slice(0, 8).map((e) => (
              <div key={e.id} className="item">
                <span
                  className="icobox sm"
                  style={{
                    background:
                      (e.grade ?? 0) >= 4 ? 'var(--ok-bg)' : (e.grade ?? 0) === 3 ? 'var(--warn-bg)' : 'var(--bad-bg)',
                    color:
                      (e.grade ?? 0) >= 4 ? 'var(--ok-fg)' : (e.grade ?? 0) === 3 ? 'var(--warn-fg)' : 'var(--bad-fg)',
                    fontFamily: 'var(--display)',
                    fontWeight: 700,
                    fontSize: 18,
                  }}
                >
                  {e.grade}
                </span>
                <div className="grow">
                  <div
                    className="t"
                    style={{
                      fontSize: 14,
                    }}
                  >
                    {e.subject ?? e.title}
                  </div>
                  <div className="s">
                    {e.title}
                    {e.due_on ? ` · ${formatDayMonth(e.due_on)}` : ''}
                  </div>
                </div>
                <button
                  className="iconbtn"
                  style={{
                    width: 34,
                    height: 34,
                    background: 'transparent',
                    color: 'var(--muted)',
                  }}
                  aria-label="Obriši"
                  onClick={() => confirm('Obrisati ocjenu?') && api.remove('school_items', e.id)}
                >
                  <Icon name="x" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      <Sheet open={!!o} onClose={() => setO(null)} title={o?.kind === 'ocjena' ? 'Nova ocjena' : 'Dodaj u školu'}>
        {o && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={x}
          >
            {o.kind !== 'ocjena' && (
              <div className="chips">
                {['kontrolni', 'zadaca', 'ponijeti', 'roditeljski', 'ostalo'].map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`chip ${o.kind === e ? 'on' : ''}`}
                    onClick={() =>
                      setO({
                        ...o,
                        kind: e,
                      })
                    }
                  >
                    {SCHOOL_KINDS[e]}
                  </button>
                ))}
              </div>
            )}
            <Field label="Predmet">
              <input
                value={o.subject}
                onChange={(e) =>
                  setO({
                    ...o,
                    subject: e.target.value,
                  })
                }
                list="subj"
                placeholder="npr. Matematika"
              />
            </Field>
            <datalist id="subj">
              {v.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <Field label={o.kind === 'ocjena' ? 'Za šta (nije obavezno)' : 'Šta tačno'}>
              <input
                value={o.title}
                onChange={(e) =>
                  setO({
                    ...o,
                    title: e.target.value,
                  })
                }
                placeholder={o.kind === 'ocjena' ? 'npr. diktat, usmeno' : 'npr. sabiranje do 100'}
              />
            </Field>
            {o.kind === 'ocjena' && (
              <div className="field">
                <span>Ocjena</span>
                <div className="chips">
                  {['1', '2', '3', '4', '5'].map((e) => (
                    <button
                      key={e}
                      type="button"
                      className={`chip ${o.grade === e ? 'on' : ''}`}
                      style={{
                        minWidth: 48,
                        justifyContent: 'center',
                      }}
                      onClick={() =>
                        setO({
                          ...o,
                          grade: e,
                        })
                      }
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Field label="Datum">
              <input
                type="date"
                value={o.due_on}
                onChange={(e) =>
                  setO({
                    ...o,
                    due_on: e.target.value,
                  })
                }
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!c} onClose={() => setC(null)} title="Raspored časova">
        {c && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={S}
          >
            <div className="note">Predmete odvoji zarezom, redom kako idu.</div>
            {[1, 2, 3, 4, 5].map((e) => (
              <Field key={e} label={SCHOOL_DAYS[e]}>
                <input
                  value={c[e]}
                  onChange={(t) => {
                    let n = [...c];
                    n[e] = t.target.value;
                    setC(n);
                  }}
                  placeholder="Bosanski, Matematika, Tjelesni"
                />
              </Field>
            ))}
            <button className="btn primary big block">Sačuvaj raspored</button>
          </form>
        )}
      </Sheet>
    </>
  );
}
