import * as React from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage, toast } from '../../lib/api';
import { daysUntil, deadlineStatus, formatNumber, relativeDays } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Empty, Field, Icon, Pill, Sheet } from '../../ui/kit';

export function VehiclesTab() {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('vehicles', family_id);
  let { rows: rows_1 } = useTable('vehicle_deadlines', family_id);
  let [i, setI] = React.useState(null);
  async function o(e) {
    e.preventDefault();
    if (i) {
      try {
        let e = Number(i.km) || 0;
        await api.insert('vehicles', {
          family_id,
          name: i.name.trim(),
          plate: i.plate.trim().toUpperCase() || null,
          km: e,
          service_interval_km: Number(i.interval) || 15000,
          last_service_km: Number(i.last) || e,
        });
        setI(null);
      } catch (error) {
        toast('Nije sačuvano', errorMessage(error));
      }
    }
  }
  return (
    <>
      {rows.length === 0 && (
        <Empty icon="car" text="Dodaj porodično vozilo i pratite registraciju, osiguranje i servise." />
      )}
      <div className="stack">
        {rows.map((e, t) => {
          let n = rows_1.filter((t) => t.vehicle_id === e.id).sort((e, t) => e.due_on.localeCompare(t.due_on))[0];
          let status = n ? deadlineStatus(n.due_on) : 'none';
          let a = e.service_interval_km - (e.km - e.last_service_km);
          return (
            <Link
              key={e.id}
              to={`/vozilo/${e.id}`}
              className={`card violet rise d${t + 1}`}
              style={{
                textDecoration: 'none',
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
                style={{
                  position: 'absolute',
                  right: -30,
                  top: -30,
                  width: 110,
                  height: 110,
                  borderRadius: '50%',
                  background: '#13918F',
                }}
              />
              <div
                className="row"
                style={{
                  position: 'relative',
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
                    {e.name}
                  </div>
                  {e.plate && (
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
                      {e.plate}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    textAlign: 'right',
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#EAF8F6',
                    }}
                  >
                    Kilometraža
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--display)',
                      fontSize: 20,
                      fontWeight: 600,
                    }}
                  >
                    {formatNumber(e.km)}
                    {' km'}
                  </div>
                </div>
              </div>
              <div
                className="row wrap"
                style={{
                  gap: 6,
                  position: 'relative',
                }}
              >
                {n && (
                  <Pill status={status}>
                    {n.title}
                    {': '}
                    {relativeDays(daysUntil(n.due_on))}
                  </Pill>
                )}
                <span className={`pill ${a <= 0 ? 'bad' : a <= 1000 ? 'warn' : 'ok'}`}>
                  {a <= 0 ? 'servis kasni' : `servis za ${formatNumber(a)} km`}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      <button
        className="btn soft block"
        onClick={() =>
          setI({
            name: '',
            plate: '',
            km: '',
            interval: '15000',
            last: '',
          })
        }
      >
        <Icon name="plus" size={18} stroke={2.6} />
        {' Dodaj vozilo'}
      </button>
      <Sheet open={!!i} onClose={() => setI(null)} title="Novo vozilo">
        {i && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={o}
          >
            <Field label="Naziv">
              <input
                required
                value={i.name}
                onChange={(e) =>
                  setI({
                    ...i,
                    name: e.target.value,
                  })
                }
                placeholder="npr. VW Golf 7"
              />
            </Field>
            <Field label="Registarske tablice">
              <input
                value={i.plate}
                onChange={(e) =>
                  setI({
                    ...i,
                    plate: e.target.value,
                  })
                }
                placeholder="A12-K-345"
              />
            </Field>
            <Field label="Trenutna kilometraža">
              <input
                inputMode="numeric"
                value={i.km}
                onChange={(e) =>
                  setI({
                    ...i,
                    km: e.target.value.replace(/\D/g, ''),
                  })
                }
                placeholder="148320"
              />
            </Field>
            <div className="grid2">
              <Field label="Servis svakih (km)">
                <input
                  inputMode="numeric"
                  value={i.interval}
                  onChange={(e) =>
                    setI({
                      ...i,
                      interval: e.target.value.replace(/\D/g, ''),
                    })
                  }
                />
              </Field>
              <Field label="Zadnji servis na (km)">
                <input
                  inputMode="numeric"
                  value={i.last}
                  onChange={(e) =>
                    setI({
                      ...i,
                      last: e.target.value.replace(/\D/g, ''),
                    })
                  }
                  placeholder="kao trenutna"
                />
              </Field>
            </div>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
    </>
  );
}
