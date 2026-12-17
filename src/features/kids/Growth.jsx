import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import { formatDate, formatDayMonth, formatNumber, todayIso } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Field, Sheet } from '../../ui/kit';

export function Growth({ kid }) {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('child_growth', family_id);
  let [i, setI] = React.useState(null);
  let o = rows.filter((t) => t.member_id === kid.id).sort((e, t) => e.measured_on.localeCompare(t.measured_on));
  let s = o[o.length - 1];
  let c = o[o.length - 2];
  async function l(t) {
    t.preventDefault();
    if (i) {
      try {
        await api.insert('child_growth', {
          family_id,
          member_id: kid.id,
          measured_on: i.d,
          weight_kg: i.w ? Number(i.w.replace(',', '.')) : null,
          height_cm: i.h ? Number(i.h.replace(',', '.')) : null,
        });
        setI(null);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  let u = o.filter((e) => e.weight_kg != null).map((e) => Number(e.weight_kg));
  let d = React.useMemo(() => {
    if (u.length < 2) {
      return '';
    }
    let e = Math.min(...u);
    let t = Math.max(...u);
    return u
      .map(
        (n, r) =>
          `${r ? 'L' : 'M'}${(4 + (r / (u.length - 1)) * 102).toFixed(1)} ${(44 - ((n - e) / (t - e || 1)) * 36).toFixed(1)}`,
      )
      .join(' ');
  }, [u.join(',')]);
  return (
    <>
      <section
        className="card row rise d4"
        style={{
          gap: 12,
        }}
      >
        <div className="grow">
          <div className="label">Rast</div>
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {s
              ? `${s.weight_kg == null ? '' : `${formatNumber(Number(s.weight_kg), 1)} kg`}${s.weight_kg != null && s.height_cm != null ? ' · ' : ''}${s.height_cm == null ? '' : `${formatNumber(Number(s.height_cm), 0)} cm`}`
              : '—'}
          </div>
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: 'var(--ok-fg)',
            }}
          >
            {s && c && s.weight_kg != null && c.weight_kg != null
              ? `${Number(s.weight_kg) >= Number(c.weight_kg) ? '+' : ''}${formatNumber((Number(s.weight_kg) - Number(c.weight_kg)) * 1000)} g od ${formatDayMonth(c.measured_on)}`
              : s
                ? `izmjereno ${formatDate(s.measured_on)}`
                : 'Upiši prvo mjerenje'}
          </div>
          <button
            className="linkbtn"
            onClick={() =>
              setI({
                w: '',
                h: '',
                d: todayIso(),
              })
            }
          >
            + Novo mjerenje
          </button>
        </div>
        {d && (
          <svg width="110" height="50" viewBox="0 0 110 50" aria-hidden="true">
            <path
              d={d}
              fill="none"
              stroke="var(--violet)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </section>
      <Sheet open={!!i} onClose={() => setI(null)} title="Novo mjerenje">
        {i && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={l}
          >
            <div className="grid2">
              <Field label="Težina (kg)">
                <input
                  inputMode="decimal"
                  value={i.w}
                  onChange={(e) =>
                    setI({
                      ...i,
                      w: e.target.value,
                    })
                  }
                  placeholder="10,2"
                />
              </Field>
              <Field label="Visina (cm)">
                <input
                  inputMode="decimal"
                  value={i.h}
                  onChange={(e) =>
                    setI({
                      ...i,
                      h: e.target.value,
                    })
                  }
                  placeholder="76"
                />
              </Field>
            </div>
            <Field label="Datum">
              <input
                type="date"
                value={i.d}
                onChange={(e) =>
                  setI({
                    ...i,
                    d: e.target.value,
                  })
                }
              />
            </Field>
            <button className="btn primary big block" disabled={!i.w && !i.h}>
              Sačuvaj
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}
