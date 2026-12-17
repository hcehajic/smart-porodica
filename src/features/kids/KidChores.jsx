import { Link } from 'react-router-dom';
import { useSession, useTable } from '../../lib/session';

export function KidChores({ kid }) {
  let { family } = useSession();
  let family_id = family.id;
  let { rows } = useTable('chore_done', family_id);
  let { rows: rows_1 } = useTable('chore_rewards', family_id);
  let a =
    rows.filter((t) => t.member_id === kid.id && t.approved).reduce((acc, item) => acc + item.points, 0) -
    rows_1.filter((t) => t.member_id === kid.id && t.claimed_on).reduce((acc, item) => acc + item.points, 0);
  let o = rows_1.find((t) => t.member_id === kid.id && !t.claimed_on);
  let s = o ? Math.min(100, (a / o.points) * 100) : 0;
  return (
    <Link
      to={`/zadaci?dijete=${kid.id}`}
      className="card dark rise d3"
      style={{
        textDecoration: 'none',
        borderRadius: 22,
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        className="row"
        style={{
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--display)',
            fontSize: 17,
            fontWeight: 600,
          }}
        >
          Kućni zadaci
        </div>
        <div
          style={{
            fontFamily: 'var(--display)',
            fontSize: 22,
            fontWeight: 600,
            color: 'var(--sun)',
          }}
        >
          {a}
          {o ? ` / ${o.points}` : ''}
          {' bodova'}
        </div>
      </div>
      {o && (
        <div
          className="bar"
          style={{
            background: '#2A5554',
          }}
        >
          <div
            style={{
              width: `${s}%`,
              background: 'var(--sun)',
            }}
          />
        </div>
      )}
      <div
        style={{
          fontSize: 12.5,
          fontWeight: 700,
          color: '#CFE3E1',
        }}
      >
        {o
          ? a >= o.points
            ? `Nagrada otključana: ${o.title}!`
            : `Još ${o.points - a} do nagrade: ${o.title}`
          : 'Dodaj zadatke i nagradu'}
        {' →'}
      </div>
    </Link>
  );
}
