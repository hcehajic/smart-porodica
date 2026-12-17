import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage, toast } from '../../lib/api';
import { daysUntil, deadlineStatus, formatDate, relativeDays } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Empty, Field, Icon, MemberChips, Pill, Sheet } from '../../ui/kit';

export const DOC_KINDS = [
  ['licna', 'Lična karta'],
  ['pasos', 'Pasoš'],
  ['vozacka', 'Vozačka dozvola'],
  ['zdravstvena', 'Zdravstvena knjižica'],
  ['ostalo', 'Ostalo'],
];

export function DocumentsTab() {
  let { family, members, me, memberById } = useSession();
  let family_id = family.id;
  let [a, o] = useSearchParams();
  let { rows } = useTable('documents', family_id);
  let [c, setC] = React.useState('all');
  let [u, setU] = React.useState(null);
  let [f, setF] = React.useState(null);
  let [m, setM] = React.useState(false);
  let g = () => ({
    member_id: c === 'all' ? me.id : c,
    kind: 'licna',
    title: 'Lična karta',
    number: '',
    issued_on: '',
    expires_on: '',
    note: '',
    image_path: null,
  });
  React.useEffect(() => {
    if (a.get('novi') === 'dokument') {
      setU(g());
      a.delete('novi');
      o(a, {
        replace: true,
      });
    }
  }, [a]);
  let v = React.useMemo(() => {
    let e = {
      bad: 0,
      warn: 1,
      ok: 2,
      none: 3,
    };
    return rows
      .filter((e) => c === 'all' || e.member_id === c)
      .sort(
        (t, n) =>
          e[deadlineStatus(t.expires_on)] - e[deadlineStatus(n.expires_on)] ||
          (t.expires_on ?? '9').localeCompare(n.expires_on ?? '9'),
      );
  }, [rows, c]);
  let y = (e) => v.filter((t) => deadlineStatus(t.expires_on) === e).length;
  function b(e) {
    setF(null);
    setU({
      id: e.id,
      member_id: e.member_id,
      kind: e.kind,
      title: e.title,
      number: e.number ?? '',
      issued_on: e.issued_on ?? '',
      expires_on: e.expires_on ?? '',
      note: e.note ?? '',
      image_path: e.image_path,
    });
  }
  async function x(e) {
    e.preventDefault();
    if (u) {
      setM(true);
      try {
        let image_path = u.image_path;
        if (u.file) {
          if (u.file.size > 8388608) {
            throw Error('Slika je prevelika (najviše 8 MB).');
          }
          let t = await api.uploadDocImage(family_id, u.file);
          if (image_path) {
            await api.removeDocImage(image_path).catch(() => {});
          }
          image_path = t;
        }
        let t = {
          member_id: u.member_id,
          kind: u.kind,
          title: u.title.trim(),
          number: u.number.trim() || null,
          issued_on: u.issued_on || null,
          expires_on: u.expires_on || null,
          note: u.note.trim() || null,
          image_path,
        };
        if (u.id) {
          await api.update('documents', u.id, t);
        } else {
          await api.insert('documents', {
            ...t,
            family_id,
          });
        }
        setU(null);
      } catch (error) {
        toast('Nije sačuvano', errorMessage(error));
      } finally {
        setM(false);
      }
    }
  }
  async function S() {
    if (u?.id && confirm('Obrisati dokument?')) {
      if (u.image_path) {
        await api.removeDocImage(u.image_path).catch(() => {});
      }
      await api.remove('documents', u.id);
      setU(null);
    }
  }
  async function C() {
    if (u?.image_path) {
      try {
        setF(await api.docImageUrl(u.image_path));
      } catch (error) {
        toast('Slika nije dostupna', errorMessage(error));
      }
    }
  }
  return (
    <>
      <div
        className="chips scroll rise d1"
        role="group"
        aria-label="Član porodice"
        style={{
          gap: 8,
        }}
      >
        <button className="avatar-pick" onClick={() => setC('all')} aria-pressed={c === 'all'}>
          <span
            className="avatar"
            style={{
              background: 'var(--violet)',
              boxShadow: c === 'all' ? '0 0 0 3px var(--bg), 0 0 0 6px var(--violet)' : 'none',
            }}
          >
            S
          </span>
          Svi
        </button>
        {members.map((e) => (
          <button key={e.id} className="avatar-pick" onClick={() => setC(e.id)} aria-pressed={c === e.id}>
            <span
              className="avatar"
              style={{
                background: e.color,
                boxShadow: c === e.id ? `0 0 0 3px var(--bg), 0 0 0 6px ${e.color}` : 'none',
              }}
            >
              {e.name[0]}
            </span>
            {e.name}
          </button>
        ))}
      </div>
      <div className="grid3 rise d2">
        <div
          className="card ok-soft"
          style={{
            padding: '10px 12px',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {y('ok')}
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            važi
          </div>
        </div>
        <div
          className="card warn-soft"
          style={{
            padding: '10px 12px',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {y('warn')}
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            ističe uskoro
          </div>
        </div>
        <div
          className="card bad-soft"
          style={{
            padding: '10px 12px',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {y('bad')}
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            istekao
          </div>
        </div>
      </div>
      <button className="btn soft block" onClick={() => setU(g())}>
        <Icon name="plus" size={18} stroke={2.6} />
        {' Dodaj dokument'}
      </button>
      {v.length === 0 ? (
        <Empty
          icon="idcard"
          text="Još nema dokumenata. Dodaj ličnu kartu, pasoš ili vozačku i aplikacija će te podsjetiti prije isteka."
        />
      ) : (
        <div className="stack">
          {v.map((e) => {
            let t = deadlineStatus(e.expires_on);
            let n = e.expires_on ? daysUntil(e.expires_on) : 0;
            return (
              <button
                key={e.id}
                className={`card row slide ${t === 'bad' ? 'shake' : ''}`}
                style={{
                  border: 0,
                  textAlign: 'left',
                  padding: '10px 12px',
                }}
                onClick={() => b(e)}
              >
                <span
                  className={`icobox ${t === 'warn' ? 'pulse warn-soft' : t === 'bad' ? 'bad-soft' : t === 'ok' ? 'ok-soft' : ''}`}
                  style={
                    t === 'none'
                      ? {
                          background: 'var(--violet-soft)',
                          color: 'var(--violet-ink)',
                        }
                      : undefined
                  }
                >
                  <Icon name={e.kind === 'pasos' ? 'passport' : 'idcard'} />
                </span>
                <div className="grow">
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    {e.title}
                    {' · '}
                    {memberById(e.member_id)?.name}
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
                        ? `Istekao ${formatDate(e.expires_on)}`
                        : `Važi do ${formatDate(e.expires_on)}`
                      : 'Bez datuma isteka'}
                    {e.image_path ? ' · slika sačuvana' : ''}
                  </div>
                </div>
                <Pill status={t}>
                  {t === 'ok' ? 'važi' : t === 'none' ? '—' : t === 'bad' ? 'istekao' : relativeDays(n)}
                </Pill>
              </button>
            );
          })}
        </div>
      )}
      <div
        className="row muted"
        style={{
          fontSize: 12.5,
          fontWeight: 700,
          gap: 8,
          padding: '0 4px',
        }}
      >
        <Icon name="lock" size={18} />
        {' Slike dokumenata su privatne i vide ih samo odrasli članovi porodice.'}
      </div>
      <Sheet open={!!u} onClose={() => setU(null)} title={u?.id ? 'Dokument' : 'Novi dokument'}>
        {u && (
          <form
            className="stack"
            style={{
              gap: 12,
            }}
            onSubmit={x}
          >
            <div className="field">
              <span>Čiji je?</span>
              <MemberChips
                members={members}
                value={[u.member_id]}
                onChange={(e) =>
                  setU({
                    ...u,
                    member_id: e[0],
                  })
                }
              />
            </div>
            <Field label="Vrsta">
              <select
                value={u.kind}
                onChange={(e) => {
                  let value = e.target.value;
                  let n = DOC_KINDS.find((e) => e[0] === value)?.[1] ?? '';
                  let r = DOC_KINDS.some((e) => e[1] === u.title) || !u.title;
                  setU({
                    ...u,
                    kind: value,
                    title: r && value !== 'ostalo' ? n : u.title,
                  });
                }}
              >
                {DOC_KINDS.map(([e, t]) => (
                  <option key={e} value={e}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Naziv">
              <input
                required
                value={u.title}
                onChange={(e) =>
                  setU({
                    ...u,
                    title: e.target.value,
                  })
                }
              />
            </Field>
            <Field label="Broj dokumenta (nije obavezno)">
              <input
                value={u.number}
                onChange={(e) =>
                  setU({
                    ...u,
                    number: e.target.value,
                  })
                }
                autoComplete="off"
              />
            </Field>
            <div className="grid2">
              <Field label="Izdat">
                <input
                  type="date"
                  value={u.issued_on}
                  onChange={(e) =>
                    setU({
                      ...u,
                      issued_on: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Ističe">
                <input
                  type="date"
                  value={u.expires_on}
                  onChange={(e) =>
                    setU({
                      ...u,
                      expires_on: e.target.value,
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Napomena">
              <textarea
                value={u.note}
                onChange={(e) =>
                  setU({
                    ...u,
                    note: e.target.value,
                  })
                }
                placeholder="npr. obnavlja se u CIPS-u, ponijeti staru"
              />
            </Field>
            <div className="field">
              <span>Fotografija</span>
              <label
                className="btn soft block"
                style={{
                  position: 'relative',
                }}
              >
                <Icon name="camera" size={20} />{' '}
                {u.file ? u.file.name : u.image_path ? 'Zamijeni fotografiju' : 'Slikaj ili izaberi'}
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
                    setU({
                      ...u,
                      file: e.target.files?.[0] ?? null,
                    })
                  }
                />
              </label>
              {u.image_path && !f && (
                <button type="button" className="btn ghost block" onClick={C}>
                  <Icon name="lock" size={18} />
                  {' Prikaži sačuvanu fotografiju'}
                </button>
              )}
              {f && (
                <img
                  src={f}
                  alt="Fotografija dokumenta"
                  style={{
                    width: '100%',
                    borderRadius: 16,
                  }}
                />
              )}
            </div>
            <button className="btn primary big block" disabled={m}>
              {m ? 'Čuvam…' : 'Sačuvaj'}
            </button>
            {u.id && (
              <button type="button" className="btn danger block" onClick={S}>
                <Icon name="trash" size={18} />
                {' Obriši dokument'}
              </button>
            )}
          </form>
        )}
      </Sheet>
    </>
  );
}
