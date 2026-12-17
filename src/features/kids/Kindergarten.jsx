import * as React from 'react';
import { api } from '../../lib/api';
import { todayIso } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';
import { Icon } from '../../ui/kit';

export function Kindergarten({ kid }) {
  let { family } = useSession();
  let family_id = family.id;
  let { rows, setRows } = useTable('school_items', family_id);
  let a = rows.filter((t) => t.member_id === kid.id && t.kind === 'ponijeti' && !t.done);
  let [o, setO] = React.useState('');
  async function c(t) {
    t.preventDefault();
    if (!o.trim()) {
      return;
    }
    let r = await api.insert('school_items', {
      family_id,
      member_id: kid.id,
      kind: 'ponijeti',
      title: o.trim(),
      due_on: todayIso(),
    });
    setRows((e) => [...e, r]);
    setO('');
  }
  async function l(e) {
    setRows((t) =>
      t.map((t) => {
        if (t.id === e.id) {
          return {
            ...t,
            done: true,
          };
        }
        return t;
      }),
    );
    await api.update('school_items', e.id, {
      done: true,
    });
  }
  return (
    <section className="stack rise d2">
      <h2
        style={{
          fontSize: 18,
        }}
      >
        Šta ponijeti u vrtić
      </h2>
      <form className="addbar" onSubmit={c}>
        <label className="box">
          <span className="sr-only">Dodaj</span>
          <Icon name="plus" size={20} />
          <input value={o} onChange={(e) => setO(e.target.value)} placeholder="npr. papuče, rezervna odjeća" />
        </label>
        <button
          className="iconbtn violet"
          style={{
            width: 50,
            height: 50,
            borderRadius: 16,
          }}
          aria-label="Dodaj"
        >
          <Icon name="check" stroke={2.6} />
        </button>
      </form>
      {a.length > 0 && (
        <div className="card list">
          {a.map((e) => (
            <button key={e.id} className="item" onClick={() => l(e)}>
              <span className="box-check" />
              <span
                className="grow t"
                style={{
                  fontSize: 15,
                }}
              >
                {e.title}
              </span>
              <span className="s">dodirni kad spakuješ</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
