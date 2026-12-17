import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { formatDate, todayIso } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Icon, Sheet } from '../../ui/kit';

export function Milestones({ kid }) {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('child_milestones', family_id);
  let i = rows.filter((t) => t.member_id === kid.id).sort((e, t) => t.happened_on.localeCompare(e.happened_on));
  let [a, setA] = React.useState(null);
  async function s(t) {
    t.preventDefault();
    if (a) {
      try {
        await api.insert('child_milestones', {
          family_id,
          member_id: kid.id,
          title: a.title.trim(),
          happened_on: a.d,
          note: a.note.trim() || null,
        });
        setA(null);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  return (
    <section className="stack rise d4">
      <div className="section-title">
        <h2>Prve stvari</h2>
        <button
          className="linkbtn"
          onClick={() =>
            setA({
              title: '',
              d: todayIso(),
              note: '',
            })
          }
        >
          + Dodaj
        </button>
      </div>
      {i.length === 0 ? (
        <div
          className="card muted"
          style={{
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          Prvi zubić, prvi koraci, prva riječ… sačuvaj uspomenu s datumom.
        </div>
      ) : (
        <div className="stack">
          {i.map((e) => (
            <div
              key={e.id}
              className="card coral row"
              style={{
                padding: '10px 12px',
              }}
            >
              <span
                className="icobox sm"
                style={{
                  background: 'var(--coral)',
                  color: 'var(--ink)',
                }}
              >
                <Icon name="star" size={18} />
              </span>
              <div className="grow">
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
                    color: 'var(--coral-ink)',
                  }}
                >
                  {formatDate(e.happened_on)}
                  {e.note ? ` · ${e.note}` : ''}
                </div>
              </div>
              <button
                className="iconbtn"
                style={{
                  width: 34,
                  height: 34,
                  background: 'transparent',
                  color: 'var(--coral-ink)',
                }}
                aria-label="Obriši"
                onClick={() => confirm('Obrisati?') && api.remove('child_milestones', e.id)}
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      <Sheet open={!!a} onClose={() => setA(null)} title="Nova uspomena">
        {a && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={s}
          >
            <Field label="Šta se desilo?">
              <input
                required
                autoFocus
                value={a.title}
                onChange={(e) =>
                  setA({
                    ...a,
                    title: e.target.value,
                  })
                }
                placeholder="npr. Prvi zubić"
                list="ms"
              />
            </Field>
            <datalist id="ms">
              {[
                'Prvi osmijeh',
                'Prvi zubić',
                'Prvi put sjeo',
                'Prvi koraci',
                'Prva riječ',
                'Prvi dan u vrtiću',
                'Prvi dan u školi',
              ].map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <Field label="Datum">
              <input
                type="date"
                value={a.d}
                onChange={(e) =>
                  setA({
                    ...a,
                    d: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Napomena">
              <input
                value={a.note}
                onChange={(e) =>
                  setA({
                    ...a,
                    note: e.target.value,
                  })
                }
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
          </form>
        )}
      </Sheet>
    </section>
  );
}
