import * as React from 'react';
import { api, errorMessage, toast } from '../../lib/api';
import {
  daysUntil,
  deadlineStatus,
  formatDate,
  formatMoney,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Empty, Field, Icon, Pill, Sheet, TopBar } from '../../ui/kit';

export function WarrantiesPage() {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('warranties', family_id);
  let [r, setR] = React.useState(null);
  let [a, setA] = React.useState(null);
  let [s, setS] = React.useState(false);
  let l = React.useMemo(() => {
    let e = {
      warn: 0,
      ok: 1,
      none: 2,
      bad: 3,
    };
    return [...rows].sort(
      (t, n) =>
        e[deadlineStatus(t.expires_on, 60)] - e[deadlineStatus(n.expires_on, 60)] ||
        (t.expires_on ?? '9').localeCompare(n.expires_on ?? '9'),
    );
  }, [rows]);
  let u = () => ({
    name: '',
    store: '',
    purchased_on: todayIso(),
    years: '2',
    expires_on: '',
    price: '',
    note: '',
    receipt_path: null,
  });
  function d(e) {
    setA(null);
    setR({
      id: e.id,
      name: e.name,
      store: e.store ?? '',
      purchased_on: e.purchased_on ?? '',
      years: '',
      expires_on: e.expires_on ?? '',
      price: e.price == null ? '' : String(e.price),
      note: e.note ?? '',
      receipt_path: e.receipt_path,
    });
  }
  function f(e) {
    if (e.expires_on) {
      return e.expires_on;
    }
    if (e.purchased_on && e.years) {
      let t = parseIsoDate(e.purchased_on);
      t.setFullYear(t.getFullYear() + Number(e.years));
      return toIsoDate(t);
    }
    return null;
  }
  async function p(e) {
    e.preventDefault();
    if (r) {
      setS(true);
      try {
        let receipt_path = r.receipt_path;
        if (r.file) {
          if (r.file.size > 8388608) {
            throw Error('Slika je prevelika (najviše 8 MB).');
          }
          let n = await api.uploadDocImage(family_id, r.file);
          if (receipt_path) {
            await api.removeDocImage(receipt_path).catch(() => {});
          }
          receipt_path = n;
        }
        let n = {
          name: r.name.trim(),
          store: r.store.trim() || null,
          purchased_on: r.purchased_on || null,
          expires_on: f(r),
          price: r.price ? Number(r.price.replace(',', '.')) : null,
          note: r.note.trim() || null,
          receipt_path,
        };
        if (r.id) {
          await api.update('warranties', r.id, n);
        } else {
          await api.insert('warranties', {
            ...n,
            family_id,
          });
        }
        setR(null);
      } catch (error) {
        toast('Nije sačuvano', errorMessage(error));
      } finally {
        setS(false);
      }
    }
  }
  async function m() {
    if (r?.id && confirm('Obrisati garanciju?')) {
      if (r.receipt_path) {
        await api.removeDocImage(r.receipt_path).catch(() => {});
      }
      await api.remove('warranties', r.id);
      setR(null);
    }
  }
  return (
    <div className="screen">
      <TopBar
        title="Garancije"
        right={
          <button
            className="iconbtn coral"
            aria-label="Nova garancija"
            onClick={() => {
              setA(null);
              setR(u());
            }}
          >
            <Icon name="plus" stroke={2.6} />
          </button>
        }
      />
      <button
        className="card row rise d1"
        style={{
          border: '2px dashed #8FCFCB',
          textAlign: 'left',
        }}
        onClick={() => {
          setA(null);
          setR(u());
        }}
      >
        <span
          className="icobox"
          style={{
            background: 'var(--violet)',
            color: '#fff',
          }}
        >
          <Icon name="camera" />
        </span>
        <span className="grow">
          <span
            style={{
              display: 'block',
              fontWeight: 800,
            }}
          >
            Slikaj račun
          </span>
          <span
            style={{
              display: 'block',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--muted)',
            }}
          >
            Podsjetit ću te 30 dana i dan prije isteka garancije
          </span>
        </span>
      </button>
      {l.length === 0 ? (
        <Empty
          icon="shield"
          text="Još nema garancija. Dodaj veš-mašinu, telefon, laptop… i slikaj račun da ga ne tražiš kad zatreba."
        />
      ) : (
        <div className="stack">
          {l.map((e) => {
            let t = deadlineStatus(e.expires_on, 60);
            let n = e.purchased_on && e.expires_on ? daysUntil(e.expires_on) - daysUntil(e.purchased_on) : 0;
            let r = e.purchased_on ? -daysUntil(e.purchased_on) : 0;
            let i = n > 0 ? Math.min(100, Math.max(0, (r / n) * 100)) : 100;
            return (
              <button
                key={e.id}
                className="card stack slide"
                style={{
                  border: 0,
                  textAlign: 'left',
                  gap: 8,
                }}
                onClick={() => d(e)}
              >
                <div
                  className="row"
                  style={{
                    gap: 10,
                  }}
                >
                  <div className="grow">
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: 15,
                      }}
                    >
                      {e.name}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: 'var(--muted)',
                      }}
                    >
                      {e.expires_on
                        ? t === 'bad'
                          ? `Istekla ${formatDate(e.expires_on)}`
                          : `Do ${formatDate(e.expires_on)}`
                        : 'Bez datuma isteka'}
                      {e.store ? ` · ${e.store}` : ''}
                      {e.receipt_path ? ' · račun sačuvan' : ''}
                    </div>
                  </div>
                  <Pill status={t}>
                    {t === 'ok'
                      ? 'važi'
                      : t === 'bad'
                        ? 'istekla'
                        : t === 'none'
                          ? '—'
                          : relativeDays(daysUntil(e.expires_on))}
                  </Pill>
                </div>
                {e.expires_on && e.purchased_on && (
                  <div
                    className="bar"
                    style={{
                      height: 6,
                    }}
                  >
                    <div
                      style={{
                        width: `${i}%`,
                        background: t === 'bad' ? '#B5D6D3' : t === 'warn' ? 'var(--warn)' : 'var(--ok)',
                      }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
      <Sheet open={!!r} onClose={() => setR(null)} title={r?.id ? 'Garancija' : 'Nova garancija'}>
        {r && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={p}
          >
            <Field label="Uređaj / proizvod">
              <input
                required
                value={r.name}
                onChange={(e) =>
                  setR({
                    ...r,
                    name: e.target.value,
                  })
                }
                placeholder="npr. Veš-mašina Bosch"
              />
            </Field>
            <div className="grid2">
              <Field label="Prodavnica">
                <input
                  value={r.store}
                  onChange={(e) =>
                    setR({
                      ...r,
                      store: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Cijena (KM)">
                <input
                  inputMode="decimal"
                  value={r.price}
                  onChange={(e) =>
                    setR({
                      ...r,
                      price: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Datum kupovine">
              <input
                type="date"
                value={r.purchased_on}
                onChange={(e) =>
                  setR({
                    ...r,
                    purchased_on: e.target.value,
                  })
                }
              />
            </Field>
            {!r.id && (
              <div className="field">
                <span>Garancija traje</span>
                <div className="chips">
                  {['1', '2', '3', '5'].map((e) => (
                    <button
                      key={e}
                      type="button"
                      className={`chip ${r.years === e && !r.expires_on ? 'on' : ''}`}
                      onClick={() =>
                        setR({
                          ...r,
                          years: e,
                          expires_on: '',
                        })
                      }
                    >
                      {e} {e === '1' || e === '5' ? 'godina' : 'godine'}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Field label={r.id ? 'Ističe' : 'ili tačan datum isteka'}>
              <input
                type="date"
                value={r.expires_on}
                onChange={(e) =>
                  setR({
                    ...r,
                    expires_on: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Napomena">
              <input
                value={r.note}
                onChange={(e) =>
                  setR({
                    ...r,
                    note: e.target.value,
                  })
                }
                placeholder="npr. servis: 033 000 000"
              />
            </Field>
            <div className="field">
              <span>Račun / garantni list</span>
              <label
                className="btn soft block"
                style={{
                  position: 'relative',
                }}
              >
                <Icon name="camera" size={20} />{' '}
                {r.file ? r.file.name : r.receipt_path ? 'Zamijeni sliku' : 'Slikaj ili izaberi'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0,
                  }}
                  onChange={(e) =>
                    setR({
                      ...r,
                      file: e.target.files?.[0] ?? null,
                    })
                  }
                />
              </label>
              {r.receipt_path && !a && (
                <button
                  type="button"
                  className="btn ghost block"
                  onClick={async () => {
                    try {
                      setA(await api.docImageUrl(r.receipt_path));
                    } catch (error) {
                      toast('Slika nije dostupna', errorMessage(error));
                    }
                  }}
                >
                  Prikaži sačuvani račun
                </button>
              )}
              {a && (
                <img
                  src={a}
                  alt="Račun"
                  style={{
                    width: '100%',
                    borderRadius: 16,
                  }}
                />
              )}
            </div>
            {r.price && Number(r.price.replace(',', '.')) > 0 && (
              <div
                className="muted"
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {'Vrijednost: '}
                {formatMoney(Number(r.price.replace(',', '.')))}
                {' KM'}
              </div>
            )}
            <button className="btn primary big block" disabled={s}>
              {s ? 'Čuvam…' : 'Sačuvaj'}
            </button>
            {r.id && (
              <button type="button" className="btn danger block" onClick={m}>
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
