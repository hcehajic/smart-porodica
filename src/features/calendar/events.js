import { api, errorMessage, toast } from '../../lib/api';
import { toIsoDate } from '../../lib/format';
import { useSession, useTable } from '../../lib/session';

export function expandEvents(rows, t, n) {
  let r = [];
  for (let ev of rows) {
    let e = new Date(ev.starts_at);
    let a = (start) => {
      if (start >= t && start < n) {
        r.push({
          ev,
          start,
          key: `${ev.id}:${start.toISOString()}`,
        });
      }
    };
    if (ev.repeat === 'none') {
      a(e);
      continue;
    }
    let o = new Date(e);
    let s = 0;
    while (o < n && s++ < 1000) {
      a(o);
      o = new Date(o);
      if (ev.repeat === 'weekly') {
        o.setDate(o.getDate() + 7);
      } else if (ev.repeat === 'monthly') {
        o.setMonth(o.getMonth() + 1);
      } else {
        o.setFullYear(o.getFullYear() + 1);
      }
      if (o < t && ev.repeat === 'weekly') {
        let e = Math.floor((t.getTime() - o.getTime()) / 604800000);
        if (e > 0) {
          o.setDate(o.getDate() + e * 7);
        }
      }
    }
  }
  return r.sort((e, t) => e.start.getTime() - t.start.getTime());
}

export function useEventDone() {
  let { family, me } = useSession();
  let family_id = family.id;
  let { rows, setRows } = useTable('event_done', family_id);
  let doneOf = (e, t) => {
    let n = toIsoDate(t);
    return rows.find((t) => t.event_id === e.id && t.on_date === n);
  };
  async function toggle(e, r) {
    let o = doneOf(e, r);
    try {
      if (o) {
        setRows((e) => e.filter((e) => e.id !== o.id));
        await api.remove('event_done', o.id);
      } else {
        let a = await api.insert('event_done', {
          family_id,
          event_id: e.id,
          on_date: toIsoDate(r),
          done_by: me.id,
          done_at: new Date().toISOString(),
        });
        setRows((e) => {
          if (e.some((e) => e.id === a.id)) {
            return e;
          }
          return [...e, a];
        });
      }
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  return {
    doneOf,
    toggle,
  };
}
