import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { ageLabel, formatDate } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Icon, Sheet, TopBar } from '../../ui/kit';

export const BLOOD_TYPES = ['', '0+', '0−', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−'];

export const EMERGENCY_NUMBERS = [
  ['Hitna pomoć', '124'],
  ['Policija', '122'],
  ['Vatrogasci', '123'],
  ['Evropski broj za hitne slučajeve', '112'],
];

export function EmergencyPage() {
  let { family, members, me, adult } = useSession();
  let family_id = family.id;
  let { rows } = useTable('contacts', family_id);
  let [o, setO] = React.useState(me.id);
  let c = members.find((e) => e.id === o) ?? me;
  let [l, setL] = React.useState(null);
  let [d, setD] = React.useState(null);
  let p = adult || c.id === me.id;
  React.useEffect(() => {
    if (location.hash === '#kontakti') {
      setTimeout(
        () =>
          document.getElementById('kontakti')?.scrollIntoView({
            behavior: 'smooth',
          }),
        200,
      );
    }
  }, []);
  async function m(e) {
    e.preventDefault();
    if (l) {
      try {
        await api.update('members', c.id, {
          blood_type: l.blood_type || null,
          allergies: l.allergies.trim() || null,
          medical_note: l.medical_note.trim() || null,
          phone: l.phone.trim() || null,
        });
        setL(null);
      } catch (error) {
        toast('Nije sačuvano', errorMessage(error));
      }
    }
  }
  async function h(e) {
    e.preventDefault();
    if (!d) {
      return;
    }
    let t = {
      name: (d.name ?? '').trim(),
      phone: d.phone?.trim() || null,
      role: d.role?.trim() || null,
      is_emergency: !!d.is_emergency,
    };
    try {
      if (d.id) {
        await api.update('contacts', d.id, t);
      } else {
        await api.insert('contacts', {
          ...t,
          family_id,
        });
      }
      setD(null);
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  async function g() {
    if (d?.id && confirm('Obrisati kontakt?')) {
      await api.remove('contacts', d.id);
      setD(null);
    }
  }
  let v = members.filter((e) => e.phone && e.id !== c.id);
  let y = [...rows].sort((e, t) => Number(t.is_emergency) - Number(e.is_emergency) || e.name.localeCompare(t.name));
  return (
    <div className="screen">
      <TopBar title="Hitna kartica" />
      <div className="chips scroll rise d1">
        {members.map((e) => (
          <button
            key={e.id}
            className="chip"
            onClick={() => setO(e.id)}
            aria-pressed={o === e.id}
            style={
              o === e.id
                ? {
                    background: '#C8102E',
                    color: '#fff',
                  }
                : undefined
            }
          >
            {e.name}
          </button>
        ))}
      </div>
      <section
        key={c.id}
        className="pop"
        style={{
          background: '#C8102E',
          color: '#fff',
          borderRadius: 24,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          aria-hidden
          style={{
            position: 'absolute',
            right: -30,
            bottom: -40,
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: '#A80D26',
          }}
        />
        <div
          className="row"
          style={{
            position: 'relative',
          }}
        >
          <span
            className="beat"
            style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: '#fff',
              color: '#C8102E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 21s-8.5-4.8-8.5-11A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 3c0 6.2-8.5 11-8.5 11z" />
            </svg>
          </span>
          <div className="grow">
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: 22,
                fontWeight: 600,
              }}
            >
              {c.name}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#FFD9DF',
              }}
            >
              {c.birth_date
                ? `Rođen/a ${formatDate(c.birth_date)} · ${ageLabel(c.birth_date)}`
                : 'Datum rođenja nije upisan'}
            </div>
          </div>
          {p && (
            <button
              className="iconbtn"
              style={{
                background: 'rgba(255,255,255,.18)',
                color: '#fff',
              }}
              aria-label="Uredi"
              onClick={() =>
                setL({
                  blood_type: c.blood_type ?? '',
                  allergies: c.allergies ?? '',
                  medical_note: c.medical_note ?? '',
                  phone: c.phone ?? '',
                })
              }
            >
              <Icon name="edit" />
            </button>
          )}
        </div>
        <div
          className="grid2"
          style={{
            position: 'relative',
          }}
        >
          <div className="stat">
            <span
              style={{
                color: '#FFD9DF',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              KRVNA GRUPA
            </span>
            <b
              style={{
                fontSize: 26,
              }}
            >
              {c.blood_type || '—'}
            </b>
          </div>
          <div className="stat">
            <span
              style={{
                color: '#FFD9DF',
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              ALERGIJE
            </span>
            <div
              style={{
                fontWeight: 800,
                fontSize: 15,
                marginTop: 4,
              }}
            >
              {c.allergies || '—'}
            </div>
          </div>
        </div>
        {(c.medical_note || c.phone) && (
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              position: 'relative',
            }}
          >
            {c.medical_note}
            {c.medical_note && c.phone ? ' · ' : ''}
            {c.phone && (
              <>
                {'Tel: '}
                <a
                  href={`tel:${c.phone}`}
                  style={{
                    color: '#fff',
                  }}
                >
                  {c.phone}
                </a>
              </>
            )}
          </div>
        )}
      </section>
      <section className="stack rise d2">
        <h2
          style={{
            fontSize: 18,
          }}
        >
          Hitni brojevi
        </h2>
        <div className="card list">
          {EMERGENCY_NUMBERS.map(([e, t]) => (
            <a key={t} className="item" href={`tel:${t}`}>
              <div className="grow">
                <div
                  className="t"
                  style={{
                    fontSize: 14,
                  }}
                >
                  {e}
                </div>
                <div className="s">{t}</div>
              </div>
              <span
                className="iconbtn"
                style={{
                  width: 40,
                  height: 40,
                  background: '#C8102E',
                  color: '#fff',
                }}
              >
                <Icon name="phone" size={18} />
              </span>
            </a>
          ))}
          {v.map((e) => (
            <a key={e.id} className="item" href={`tel:${e.phone}`}>
              <div className="grow">
                <div
                  className="t"
                  style={{
                    fontSize: 14,
                  }}
                >
                  {e.name}
                </div>
                <div className="s">{e.phone}</div>
              </div>
              <span
                className="iconbtn"
                style={{
                  width: 40,
                  height: 40,
                  background: e.color,
                  color: '#fff',
                }}
              >
                <Icon name="phone" size={18} />
              </span>
            </a>
          ))}
        </div>
      </section>
      <section id="kontakti" className="stack rise d3">
        <div className="section-title">
          <h2>Važni kontakti</h2>
          <button
            className="linkbtn"
            onClick={() =>
              setD({
                name: '',
                phone: '',
                role: '',
                is_emergency: false,
              })
            }
          >
            + Dodaj
          </button>
        </div>
        {y.length === 0 ? (
          <div
            className="card muted"
            style={{
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            Dodaj baku, pedijatra, vodoinstalatera, vrtić… da su svima pri ruci.
          </div>
        ) : (
          <div className="card list">
            {y.map((e) => (
              <div key={e.id} className="item">
                <button
                  className="grow"
                  style={{
                    border: 0,
                    background: 'none',
                    padding: 0,
                    textAlign: 'left',
                  }}
                  onClick={() =>
                    setD({
                      ...e,
                    })
                  }
                >
                  <div
                    className="t"
                    style={{
                      fontSize: 14,
                    }}
                  >
                    {e.name}{' '}
                    {e.is_emergency && (
                      <span
                        className="pill bad"
                        style={{
                          marginLeft: 4,
                        }}
                      >
                        hitno
                      </span>
                    )}
                  </div>
                  <div className="s">{[e.role, e.phone].filter(Boolean).join(' · ')}</div>
                </button>
                {e.phone && (
                  <a
                    href={`tel:${e.phone}`}
                    className="iconbtn"
                    style={{
                      width: 40,
                      height: 40,
                      background: 'var(--ok-bg)',
                      color: 'var(--ok-fg)',
                    }}
                    aria-label={`Pozovi ${e.name}`}
                  >
                    <Icon name="phone" size={18} />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      <Sheet open={!!l} onClose={() => setL(null)} title={`Zdravstveni podaci · ${c.name}`}>
        {l && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={m}
          >
            <Field label="Krvna grupa">
              <select
                value={l.blood_type}
                onChange={(e) =>
                  setL({
                    ...l,
                    blood_type: e.target.value,
                  })
                }
              >
                {BLOOD_TYPES.map((e) => (
                  <option key={e} value={e}>
                    {e || 'Ne znam'}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Alergije">
              <input
                value={l.allergies}
                onChange={(e) =>
                  setL({
                    ...l,
                    allergies: e.target.value,
                  })
                }
                placeholder="npr. penicilin, kikiriki"
              />
            </Field>
            <Field label="Napomena">
              <textarea
                value={l.medical_note}
                onChange={(e) =>
                  setL({
                    ...l,
                    medical_note: e.target.value,
                  })
                }
                placeholder="npr. pedijatar, hronične bolesti, lijekovi koje redovno pije"
              />
            </Field>
            <Field label="Telefon">
              <input
                type="tel"
                value={l.phone}
                onChange={(e) =>
                  setL({
                    ...l,
                    phone: e.target.value,
                  })
                }
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
      <Sheet open={!!d} onClose={() => setD(null)} title={d?.id ? 'Kontakt' : 'Novi kontakt'}>
        {d && (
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
                value={d.name ?? ''}
                onChange={(e) =>
                  setD({
                    ...d,
                    name: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Telefon">
              <input
                type="tel"
                value={d.phone ?? ''}
                onChange={(e) =>
                  setD({
                    ...d,
                    phone: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Ko je to?">
              <input
                value={d.role ?? ''}
                onChange={(e) =>
                  setD({
                    ...d,
                    role: e.target.value,
                  })
                }
                placeholder="npr. nana, pedijatar, majstor"
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={!!d.is_emergency}
                onChange={(e) =>
                  setD({
                    ...d,
                    is_emergency: e.target.checked,
                  })
                }
              />
              {' Hitni kontakt (prikazuje se prvi)'}
            </label>
            <button className="btn primary big block">Sačuvaj</button>
            {d.id && (
              <button type="button" className="btn danger block" onClick={g}>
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
