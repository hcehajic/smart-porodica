import { Link } from 'react-router-dom';
import { daysUntil, relativeDays } from '../../lib/format';
import { isIos, isStandalone } from '../../lib/push';
import { useSession, useTable } from '../../lib/session';
import { Icon } from '../../ui/kit';

export function MorePage() {
  let { family, adult } = useSession();
  let { rows } = useTable('bills', adult ? family.id : undefined);
  let { rows: rows_1 } = useTable('contacts', family.id);
  let { rows: rows_2 } = useTable('warranties', adult ? family.id : undefined);
  let { rows: rows_3 } = useTable('pet_events', family.id);
  let { rows: rows_4 } = useTable('trips', family.id);
  let { rows: rows_5 } = useTable('chore_done', family.id);
  let length = rows_2.filter(
    (e) => e.expires_on && daysUntil(e.expires_on) >= 0 && daysUntil(e.expires_on) <= 60,
  ).length;
  let length_1 = rows_3.filter((e) => !e.done_on && daysUntil(e.due_on) <= 7).length;
  let u = rows_4.filter((e) => daysUntil(e.ends_on) >= 0).sort((e, t) => e.starts_on.localeCompare(t.starts_on))[0];
  let length_2 = rows_5.filter((e) => !e.approved).length;
  let f = rows.filter((e) => !e.paid_on);
  let length_3 = f.filter((e) => daysUntil(e.due_on) <= 7).length;
  let m = [
    {
      to: '/djeca',
      icon: 'baby',
      bg: '#FFEBD6',
      fg: '#8A3A00',
      t: 'Djeca',
      s: 'profil svakog djeteta',
    },
    {
      to: '/zadaci',
      icon: 'star',
      bg: 'var(--ink)',
      fg: 'var(--sun)',
      t: 'Kućni zadaci',
      s: adult && length_2 ? `${length_2} čeka potvrdu` : 'bodovi i nagrade',
      sc: adult && length_2 ? 'var(--warn-fg)' : undefined,
    },
    adult && {
      to: '/racuni',
      icon: 'receipt',
      bg: 'var(--coral-soft)',
      fg: '#B23A12',
      t: 'Računi',
      s: f.length ? `${f.length} za platiti${length_3 ? `, ${length_3} uskoro` : ''}` : 'sve plaćeno',
      sc: length_3 ? 'var(--bad-fg)' : undefined,
    },
    adult && {
      to: '/garancije',
      icon: 'shield',
      bg: '#E3EEFF',
      fg: '#1A4F9C',
      t: 'Garancije',
      s: length ? `${length} ističe uskoro` : rows_2.length ? `${rows_2.length} sačuvano` : 'slikaj račun',
      sc: length ? 'var(--warn-fg)' : undefined,
    },
    {
      to: '/ljubimci',
      icon: 'paw',
      bg: 'var(--warn-bg)',
      fg: 'var(--warn-fg)',
      t: 'Ljubimci',
      s: length_1 ? `${length_1} podsjetnik uskoro` : 'vakcine, veterinar',
      sc: length_1 ? 'var(--warn-fg)' : undefined,
    },
    {
      to: '/putovanja',
      icon: 'mountain',
      bg: 'var(--violet-soft)',
      fg: 'var(--violet-ink)',
      t: 'Putovanja',
      s: u ? `${u.destination ?? u.title} · ${relativeDays(daysUntil(u.starts_on))}` : 'checklista, pasoši',
    },
    {
      to: '/hitno',
      icon: 'heart',
      bg: 'var(--bad-bg)',
      fg: 'var(--bad-fg)',
      t: 'Hitna kartica',
      s: 'krvna grupa, alergije',
    },
    {
      to: '/hitno#kontakti',
      icon: 'phone',
      bg: 'var(--ok-bg)',
      fg: 'var(--ok-fg)',
      t: 'Važni kontakti',
      s: rows_1.length ? `${rows_1.length} sačuvano` : 'pedijatar, majstori…',
    },
    {
      to: '/porodica?tab=clanovi',
      icon: 'family',
      bg: 'var(--violet-soft)',
      fg: 'var(--violet-ink)',
      t: 'Članovi',
      s: `kod ${family.invite_code}`,
    },
    {
      to: '/postavke',
      icon: 'gear',
      bg: '#FBE3F0',
      fg: '#8E1F57',
      t: 'Postavke',
      s: 'notifikacije, profil',
    },
  ].filter(Boolean);
  return (
    <div className="screen">
      <header className="topbar rise">
        <h1>Više</h1>
      </header>
      {!isStandalone() && (
        <Link
          to="/postavke#instalacija"
          className="card violet row rise"
          style={{
            textDecoration: 'none',
            borderRadius: 22,
          }}
        >
          <span
            className="icobox float"
            style={{
              background: 'var(--ink)',
              color: 'var(--sun)',
            }}
          >
            <Icon name="download" />
          </span>
          <div className="grow">
            <div
              style={{
                fontFamily: 'var(--display)',
                fontSize: 17,
                fontWeight: 600,
              }}
            >
              Instaliraj na telefon
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#EAF8F6',
              }}
            >
              {isIos() ? 'Safari → Podijeli → Dodaj na početni ekran' : 'Ikona na početnom ekranu i notifikacije'}
            </div>
          </div>
          <Icon name="next" />
        </Link>
      )}
      <div className="grid2">
        {m.map((e, t) => (
          <Link key={e.t} to={e.to} className={`tile rise d${Math.min(5, t + 1)}`}>
            <span
              className="icobox"
              style={{
                background: e.bg,
                color: e.fg,
              }}
            >
              <Icon name={e.icon} />
            </span>
            <span className="t">{e.t}</span>
            <span
              className="s"
              style={
                e.sc
                  ? {
                      color: e.sc,
                    }
                  : undefined
              }
            >
              {e.s}
            </span>
          </Link>
        ))}
      </div>
      <div
        className="label"
        style={{
          marginTop: 6,
        }}
      >
        Uskoro u aplikaciji
      </div>
      <div className="grid2">
        {[
          {
            icon: 'camera',
            t: 'Skeniranje',
            s: 'datum s dokumenta sam',
          },
          {
            icon: 'grid',
            t: 'Widget',
            s: 'na početnom ekranu',
          },
        ].map((e) => (
          <div key={e.t} className="tile soon">
            <span
              className="icobox"
              style={{
                background: 'var(--violet-mid)',
                color: 'var(--muted)',
              }}
            >
              <Icon name={e.icon} />
            </span>
            <span className="t">{e.t}</span>
            <span className="s">{e.s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
