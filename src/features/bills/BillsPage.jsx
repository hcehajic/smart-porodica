import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage, toast } from '../../lib/api';
import {
  MONTHS_GENITIVE,
  daysUntil,
  formatDate,
  formatMoney,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Empty, Field, Icon, Sheet, TopBar } from '../../ui/kit';

export const BILL_COLORS = [
  ['#FFF1CC', '#7A4F00'],
  ['#E3EEFF', '#1A4F9C'],
  ['#FFE3D9', '#B23A12'],
  ['#DDF1EF', '#0B6564'],
  ['#DFF5EA', '#0E6B47'],
];

export function BillsPage() {
  let { family, me, memberById } = useSession();
  let family_id = family.id;
  let [i, a] = useSearchParams();
  let { rows, setRows } = useTable('bills', family_id);
  let [c, setC] = React.useState(null);
  let [u, setU] = React.useState(false);
  React.useEffect(() => {
    if (i.get('novi')) {
      setC({
        name: '',
        amount: '',
        due_on: todayIso(),
        repeat_monthly: true,
        note: '',
      });
      i.delete('novi');
      a(i, {
        replace: true,
      });
    }
  }, [i]);
  let f = React.useMemo(() => rows.filter((e) => !e.paid_on).sort((e, t) => e.due_on.localeCompare(t.due_on)), [rows]);
  let p = React.useMemo(
    () =>
      rows
        .filter((e) => e.paid_on)
        .sort((e, t) => (t.paid_on ?? '').localeCompare(e.paid_on ?? ''))
        .slice(0, 12),
    [rows],
  );
  let date = new Date();
  let h = toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  let g = f.filter((e) => e.due_on <= h);
  let v = g.reduce((acc, item) => acc + Number(item.amount ?? 0), 0);
  async function y(e) {
    let paid_on = todayIso();
    setRows((r) =>
      r.map((r) => {
        if (r.id === e.id) {
          return {
            ...r,
            paid_on,
            paid_by: me.id,
          };
        }
        return r;
      }),
    );
    try {
      await api.update('bills', e.id, {
        paid_on,
        paid_by: me.id,
      });
      if (e.repeat_monthly) {
        let t = parseIsoDate(e.due_on);
        t.setMonth(t.getMonth() + 1);
        await api.insert('bills', {
          family_id,
          name: e.name,
          amount: e.amount,
          due_on: toIsoDate(t),
          repeat_monthly: true,
          note: e.note,
        });
      }
      toast('Plaćeno', e.repeat_monthly ? `Sljedeći račun za ${e.name} je dodan za idući mjesec.` : e.name);
    } catch (error) {
      toast('Greška', errorMessage(error));
    }
  }
  async function b(e) {
    await api.update('bills', e.id, {
      paid_on: null,
      paid_by: null,
    });
  }
  async function x(e) {
    e.preventDefault();
    if (!c) {
      return;
    }
    let t = {
      name: c.name.trim(),
      amount: c.amount ? Number(c.amount.replace(',', '.')) : null,
      due_on: c.due_on,
      repeat_monthly: c.repeat_monthly,
      note: c.note.trim() || null,
    };
    try {
      if (c.id) {
        await api.update('bills', c.id, t);
      } else {
        await api.insert('bills', {
          ...t,
          family_id,
        });
      }
      setC(null);
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  async function S() {
    if (c?.id && confirm('Obrisati račun?')) {
      await api.remove('bills', c.id);
      setC(null);
    }
  }
  let C = (e) =>
    setC({
      id: e.id,
      name: e.name,
      amount: e.amount == null ? '' : String(e.amount),
      due_on: e.due_on,
      repeat_monthly: e.repeat_monthly,
      note: e.note ?? '',
    });
  return (
    <div className="screen">
      <TopBar
        title="Računi"
        right={
          <button
            className="iconbtn coral"
            aria-label="Novi račun"
            onClick={() =>
              setC({
                name: '',
                amount: '',
                due_on: todayIso(),
                repeat_monthly: true,
                note: '',
              })
            }
          >
            <Icon name="plus" stroke={2.6} />
          </button>
        }
      />
      <section
        className="card dark row rise d1"
        style={{
          borderRadius: 22,
          padding: 16,
          gap: 14,
        }}
      >
        <span
          className="icobox float"
          style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'var(--sun)',
            color: 'var(--ink)',
            fontFamily: 'var(--display)',
            fontWeight: 700,
          }}
        >
          KM
        </span>
        <div>
          <div
            className="label"
            style={{
              color: '#CFE3E1',
            }}
          >
            {'Za platiti do kraja '}
            {MONTHS_GENITIVE[date.getMonth()]}
          </div>
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 28,
              fontWeight: 600,
            }}
          >
            {formatMoney(v)}
            {' KM'}
          </div>
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: '#CFE3E1',
            }}
          >
            {g.length} {g.length === 1 ? 'račun' : 'računa'}
            {' ovog mjeseca'}
            {f.length > g.length ? ` · još ${f.length - g.length} kasnije` : ''}
          </div>
        </div>
      </section>
      {rows.length === 0 && (
        <Empty
          icon="receipt"
          text="Dodaj struju, vodu, internet… Aplikacija podsjeti prije roka, a kad označiš plaćeno, sama doda račun za idući mjesec."
        />
      )}
      <div className="stack">
        {f.map((e, t) => {
          let n = daysUntil(e.due_on);
          let [r, i] = BILL_COLORS[t % BILL_COLORS.length];
          return (
            <div
              key={e.id}
              className="card row slide"
              style={{
                padding: '10px 12px',
              }}
            >
              <button
                onClick={() => C(e)}
                className="row grow"
                style={{
                  border: 0,
                  background: 'none',
                  padding: 0,
                  textAlign: 'left',
                  gap: 12,
                }}
              >
                <span
                  className="icobox"
                  style={{
                    background: r,
                    color: i,
                    fontFamily: 'var(--display)',
                    fontWeight: 700,
                    fontSize: 16,
                  }}
                >
                  {e.name[0]}
                </span>
                <div className="grow">
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    {e.name}
                    {e.amount == null ? '' : ` · ${formatMoney(e.amount)} KM`}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: n < 0 ? 'var(--bad-fg)' : n <= 5 ? 'var(--warn-fg)' : 'var(--muted)',
                    }}
                  >
                    {'Rok '}
                    {formatDate(e.due_on)}
                    {' · '}
                    {n < 0 ? `kasni ${relativeDays(n).replace('prije ', '')}` : relativeDays(n)}
                  </div>
                </div>
              </button>
              <button className="btn primary sm" onClick={() => y(e)}>
                Plaćeno
              </button>
            </div>
          );
        })}
      </div>
      {p.length > 0 && (
        <>
          <button className="linkbtn" onClick={() => setU(!u)}>
            {u ? 'Sakrij plaćene' : `Prikaži plaćene (${p.length})`}
          </button>
          {u && (
            <div className="card list">
              {p.map((e) => (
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
                      {e.name}
                      {e.amount == null ? '' : ` · ${formatMoney(e.amount)} KM`}
                    </div>
                    <div className="s">
                      {'Plaćeno '}
                      {formatDate(e.paid_on)}
                      {e.paid_by ? ` · ${memberById(e.paid_by)?.name ?? ''}` : ''}
                    </div>
                  </div>
                  <button className="linkbtn" onClick={() => b(e)}>
                    Poništi
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <Sheet open={!!c} onClose={() => setC(null)} title={c?.id ? 'Račun' : 'Novi račun'}>
        {c && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={x}
          >
            <Field label="Naziv">
              <input
                required
                value={c.name}
                onChange={(e) =>
                  setC({
                    ...c,
                    name: e.target.value,
                  })
                }
                placeholder="npr. Struja"
                list="bill-names"
              />
            </Field>
            <datalist id="bill-names">
              {[
                'Struja',
                'Voda',
                'Grijanje',
                'Internet i TV',
                'Mobitel',
                'Komunalije',
                'Odvoz smeća',
                'Vrtić',
                'Kredit',
                'Kirija',
              ].map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <div className="grid2">
              <Field label="Iznos (KM)">
                <input
                  inputMode="decimal"
                  value={c.amount}
                  onChange={(e) =>
                    setC({
                      ...c,
                      amount: e.target.value,
                    })
                  }
                  placeholder="ako znaš"
                />
              </Field>
              <Field label="Rok plaćanja">
                <input
                  type="date"
                  required
                  value={c.due_on}
                  onChange={(e) =>
                    setC({
                      ...c,
                      due_on: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={c.repeat_monthly}
                onChange={(e) =>
                  setC({
                    ...c,
                    repeat_monthly: e.target.checked,
                  })
                }
              />
              {' Ponavlja se svakog mjeseca'}
            </label>
            <Field label="Napomena">
              <input
                value={c.note}
                onChange={(e) =>
                  setC({
                    ...c,
                    note: e.target.value,
                  })
                }
                placeholder="npr. plaća se preko m-bankinga"
              />
            </Field>
            <button className="btn primary big block">Sačuvaj</button>
            {c.id && (
              <button type="button" className="btn danger block" onClick={S}>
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
