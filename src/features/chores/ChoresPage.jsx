import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { isKid } from '../kids/kidModules';
import { api, errorMessage, toast } from '../../lib/api';
import { addDays, startOfDay, toIsoDate, todayIso } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Avatar, Empty, Field, Icon, Sheet, TopBar } from '../../ui/kit';

export const REPEAT_LABELS = {
  daily: 'svaki dan',
  weekly: 'jednom sedmično',
  once: 'jednom',
};

export function ChoresPage() {
  let { family, members, me, adult } = useSession();
  let family_id = family.id;
  let [a] = useSearchParams();
  let o = members.filter((e) => isKid(e) && isAtLeastThree(e.birth_date));
  let [s, setS] = React.useState(a.get('dijete'));
  let l = o.find((e) => e.id === s) ?? o.find((e) => e.id === me.id) ?? o[0];
  let { rows } = useTable('chores', family_id);
  let { rows: rows_1, setRows } = useTable('chore_done', family_id);
  let { rows: rows_2 } = useTable('chore_rewards', family_id);
  let [m, setM] = React.useState(null);
  let [g, setG] = React.useState(null);
  if (!l) {
    return (
      <div className="screen">
        <TopBar title="Kućni zadaci" />
        <Empty
          icon="star"
          text="Kućni zadaci su za djecu od 3 godine naviše. Dodaj dijete s datumom rođenja u Porodica → Članovi."
        />
      </div>
    );
  }
  let y = todayIso();
  let b = toIsoDate(addDays(startOfDay(new Date()), -((new Date().getDay() + 6) % 7)));
  let x = rows.filter((e) => e.member_id === l.id && e.active);
  let S = rows_1.filter((e) => e.member_id === l.id);
  let C =
    S.filter((e) => e.approved).reduce((acc, item) => acc + item.points, 0) -
    rows_2.filter((e) => e.member_id === l.id && e.claimed_on).reduce((acc, item) => acc + item.points, 0);
  let w = rows_2.find((e) => e.member_id === l.id && !e.claimed_on);
  let T = S.filter((e) => !e.approved);
  let ee = l.id === me.id;
  function E(e) {
    return S.find(
      (t) => t.chore_id === e.id && (e.repeat === 'once' || (e.repeat === 'daily' ? t.done_on === y : t.done_on >= b)),
    );
  }
  async function te(e) {
    try {
      let n = await api.insert('chore_done', {
        family_id,
        chore_id: e.id,
        member_id: l.id,
        done_on: y,
        points: e.points,
        approved: adult,
      });
      setRows((e) => {
        if (e.some((e) => e.id === n.id)) {
          return e;
        }
        return [...e, n];
      });
      if (adult) {
        toast(`+${e.points} bodova`, `${l.name}: ${e.title}`);
      } else {
        toast('Super!', 'Roditelj će potvrditi pa dobijaš bodove.');
        let to = members.filter((e) => (e.role === 'admin' || e.role === 'member') && e.user_id).map((e) => e.id);
        api.notify({
          family_id,
          to,
          title: `${l.name} je uradio/la zadatak`,
          body: `${e.title} (+${e.points}). Potvrdi u Kućnim zadacima.`,
          url: `/zadaci?dijete=${l.id}`,
        });
      }
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function D(e) {
    setRows((t) => t.filter((t) => t.id !== e));
    await api.remove('chore_done', e).catch(() => {});
  }
  async function ne(e, t) {
    if (t) {
      setRows((t) =>
        t.map((t) => {
          if (t.id === e) {
            return {
              ...t,
              approved: true,
            };
          }
          return t;
        }),
      );
      await api.update('chore_done', e, {
        approved: true,
      });
      if (l.user_id) {
        api.notify({
          family_id,
          to: [l.id],
          title: 'Bodovi su tvoji!',
          body: 'Roditelj je potvrdio urađen zadatak.',
          url: '/zadaci',
        });
      }
    } else {
      await D(e);
    }
  }
  async function re(e) {
    e.preventDefault();
    if (!m) {
      return;
    }
    let t = {
      title: (m.title ?? '').trim(),
      points: m.points ?? 5,
      repeat: m.repeat ?? 'daily',
    };
    try {
      if (m.id) {
        await api.update('chores', m.id, t);
      } else {
        await api.insert('chores', {
          ...t,
          family_id,
          member_id: l.id,
          active: true,
        });
      }
      setM(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function ie() {
    if (m?.id && confirm('Obrisati zadatak? Već osvojeni bodovi ostaju.')) {
      await api.update('chores', m.id, {
        active: false,
      });
      setM(null);
    }
  }
  async function ae(e) {
    e.preventDefault();
    if (!g) {
      return;
    }
    let t = {
      title: (g.title ?? '').trim(),
      points: Number(g.points) || 50,
    };
    try {
      if (g.id) {
        await api.update('chore_rewards', g.id, t);
      } else {
        await api.insert('chore_rewards', {
          ...t,
          family_id,
          member_id: l.id,
        });
      }
      setG(null);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function oe() {
    if (w && confirm(`${l.name} dobija nagradu „${w.title}”? Potrošit će se ${w.points} bodova.`)) {
      await api.update('chore_rewards', w.id, {
        claimed_on: y,
      });
      toast('Nagrada preuzeta!', 'Postavi sljedeću nagradu.');
      if (l.user_id) {
        api.notify({
          family_id,
          to: [l.id],
          title: 'Bravo!',
          body: `Zaslužio/la si: ${w.title}`,
          url: '/zadaci',
        });
      }
    }
  }
  let se = w ? Math.min(100, (C / w.points) * 100) : 0;
  return (
    <div className="screen">
      <TopBar title="Kućni zadaci" to={adult ? '/djeca' : '/vise'} />
      {o.length > 1 && (
        <div className="chips scroll rise d1">
          {o.map((e) => (
            <button
              key={e.id}
              className="chip"
              onClick={() => setS(e.id)}
              style={
                e.id === l.id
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
                  background: e.id === l.id ? '#fff' : e.color,
                }}
              />{' '}
              {e.name}
            </button>
          ))}
        </div>
      )}
      <section
        className="card dark rise d1"
        style={{
          borderRadius: 22,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div className="row">
          <Avatar m={l} size={44} />
          <div className="grow">
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {l.name}
            </div>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: '#CFE3E1',
              }}
            >
              {w ? `Cilj: ${w.title}` : 'Još nema nagrade'}
            </div>
          </div>
          <div
            style={{
              textAlign: 'right',
            }}
          >
            <div
              key={C}
              className={C > 0 ? 'pop' : ''}
              style={{
                fontFamily: 'var(--display)',
                fontSize: 28,
                fontWeight: 700,
                color: 'var(--sun)',
                lineHeight: 1,
              }}
            >
              {C}
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: '#CFE3E1',
              }}
            >
              BODOVA
            </div>
          </div>
        </div>
        {w && (
          <>
            <div
              className="bar"
              style={{
                background: '#2A5554',
              }}
            >
              <div
                style={{
                  width: `${se}%`,
                  background: 'var(--sun)',
                }}
              />
            </div>
            <div
              className="row"
              style={{
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#CFE3E1',
                }}
              >
                {C >= w.points ? 'Nagrada je otključana!' : `Još ${w.points - C} bodova`}
              </span>
              {adult && C >= w.points && (
                <button className="btn coral sm pulse" onClick={oe}>
                  Daj nagradu
                </button>
              )}
              {adult && C < w.points && (
                <button
                  className="linkbtn"
                  style={{
                    color: 'var(--sun)',
                  }}
                  onClick={() =>
                    setG({
                      ...w,
                    })
                  }
                >
                  Uredi
                </button>
              )}
            </div>
          </>
        )}
        {adult && !w && (
          <button
            className="btn coral sm"
            onClick={() =>
              setG({
                title: '',
                points: 100,
              })
            }
          >
            + Postavi nagradu
          </button>
        )}
      </section>
      {adult && T.length > 0 && (
        <section className="stack rise d2">
          <h2
            style={{
              fontSize: 18,
            }}
          >
            Čeka tvoju potvrdu
          </h2>
          <div className="card list">
            {T.map((e) => {
              let t = rows.find((t) => t.id === e.chore_id);
              return (
                <div key={e.id} className="item">
                  <div className="grow">
                    <div
                      className="t"
                      style={{
                        fontSize: 14,
                      }}
                    >
                      {t?.title ?? 'Zadatak'}
                    </div>
                    <div className="s">
                      +{e.points}
                      {' · '}
                      {e.done_on === y ? 'danas' : e.done_on}
                    </div>
                  </div>
                  <button className="btn ok sm" onClick={() => ne(e.id, true)}>
                    Potvrdi
                  </button>
                  <button
                    className="iconbtn"
                    style={{
                      width: 36,
                      height: 36,
                      background: 'transparent',
                      color: 'var(--muted)',
                    }}
                    aria-label="Odbij"
                    onClick={() => ne(e.id, false)}
                  >
                    <Icon name="x" size={18} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section className="stack rise d3">
        <div className="section-title">
          <h2>Zadaci</h2>
          {adult && (
            <button
              className="linkbtn"
              onClick={() =>
                setM({
                  title: '',
                  points: 10,
                  repeat: 'daily',
                })
              }
            >
              + Dodaj
            </button>
          )}
        </div>
        {x.length === 0 ? (
          <div
            className="card muted"
            style={{
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            {adult
              ? `Dodaj zadatke za ${l.name}: pospremanje sobe, zadaća, hranjenje ljubimca…`
              : 'Roditelji još nisu dodali zadatke.'}
          </div>
        ) : (
          <div className="stack">
            {x.map((e) => {
              let t = E(e);
              return (
                <div
                  key={e.id}
                  className="card row slide"
                  style={{
                    padding: '10px 12px',
                    background: t ? (t.approved ? 'var(--ok-bg)' : 'var(--warn-bg)') : '#fff',
                    transition: 'background .3s',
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
                      adult &&
                      setM({
                        ...e,
                      })
                    }
                    disabled={!adult}
                  >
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
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: t ? (t.approved ? 'var(--ok-fg)' : 'var(--warn-fg)') : 'var(--muted)',
                      }}
                    >
                      {t
                        ? t.approved
                          ? 'Urađeno ✓'
                          : 'Čeka potvrdu roditelja'
                        : `+${e.points} bodova · ${REPEAT_LABELS[e.repeat]}`}
                    </div>
                  </button>
                  {!t && (adult || ee) && (
                    <button className="btn primary sm" onClick={() => te(e)}>
                      Urađeno
                    </button>
                  )}
                  {t && (adult || (ee && !t.approved)) && (
                    <button
                      className="iconbtn pop"
                      style={{
                        width: 36,
                        height: 36,
                        background: 'rgba(255,255,255,.6)',
                      }}
                      aria-label="Poništi"
                      onClick={() => D(t.id)}
                    >
                      <Icon name="x" size={16} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <Sheet open={!!m} onClose={() => setM(null)} title={m?.id ? 'Uredi zadatak' : `Novi zadatak za ${l.name}`}>
        {m && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={re}
          >
            <Field label="Zadatak">
              <input
                required
                autoFocus
                value={m.title ?? ''}
                onChange={(e) =>
                  setM({
                    ...m,
                    title: e.target.value,
                  })
                }
                list="chs"
                placeholder="npr. Pospremi sobu"
              />
            </Field>
            <datalist id="chs">
              {[
                'Pospremi sobu',
                'Namjesti krevet',
                'Uradi zadaću',
                'Nahrani ljubimca',
                'Postavi sto',
                'Iznesi smeće',
                'Operi zube bez podsjećanja',
                'Spremi igračke',
              ].map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <div className="field">
              <span>Bodovi</span>
              <div className="chips">
                {[5, 10, 15, 20, 30].map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`chip ${m.points === e ? 'on' : ''}`}
                    onClick={() =>
                      setM({
                        ...m,
                        points: e,
                      })
                    }
                  >
                    +{e}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span>Koliko često</span>
              <div className="chips">
                {['daily', 'weekly', 'once'].map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`chip ${m.repeat === e ? 'on' : ''}`}
                    onClick={() =>
                      setM({
                        ...m,
                        repeat: e,
                      })
                    }
                  >
                    {REPEAT_LABELS[e]}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn primary big block">Sačuvaj</button>
            {m.id && (
              <button type="button" className="btn danger block" onClick={ie}>
                <Icon name="trash" size={18} />
                {' Ukloni zadatak'}
              </button>
            )}
          </form>
        )}
      </Sheet>
      <Sheet open={!!g} onClose={() => setG(null)} title="Nagrada">
        {g && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={ae}
          >
            <Field label="Šta dobija">
              <input
                required
                autoFocus
                value={g.title ?? ''}
                onChange={(e) =>
                  setG({
                    ...g,
                    title: e.target.value,
                  })
                }
                placeholder="npr. Kino u nedjelju"
              />
            </Field>
            <div className="field">
              <span>Za koliko bodova</span>
              <div className="chips">
                {[50, 100, 150, 200, 300].map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`chip ${g.points === e ? 'on' : ''}`}
                    onClick={() =>
                      setG({
                        ...g,
                        points: e,
                      })
                    }
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
    </div>
  );
}

export function isAtLeastThree(birth_date) {
  if (!birth_date) {
    return true;
  }
  let t = new Date(birth_date);
  return (Date.now() - t.getTime()) / 31557600000 >= 3;
}
