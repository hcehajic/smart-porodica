import * as React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BabyCare } from './BabyCare';
import { Growth } from './Growth';
import { KidChores } from './KidChores';
import { Kindergarten } from './Kindergarten';
import { Milestones } from './Milestones';
import { School } from './School';
import { KID_MODULES, defaultKidModules, isKid, kidModules, kidModulesLabel } from './kidModules';
import { api, errorMessage, toast } from '../../lib/api';
import { ageLabel, formatDate } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Avatar, Empty, Icon, Sheet, TopBar } from '../../ui/kit';

export function KidsPage() {
  let { members, adult } = useSession();
  let n = members.filter(isKid);
  if (n.length === 1) {
    return <Navigate to={`/djeca/${n[0].id}`} replace />;
  }
  return (
    <div className="screen">
      <TopBar title="Djeca" />
      {n.length === 0 ? (
        <Empty icon="baby" text="U porodici još nema djece. Dodaj dijete s datumom rođenja i dobiće svoj profil.">
          {adult && (
            <Link to="/porodica?tab=clanovi&novo=dijete" className="btn primary">
              Dodaj dijete
            </Link>
          )}
        </Empty>
      ) : (
        <div className="card list rise d1">
          {n.map((e) => (
            <Link key={e.id} to={`/djeca/${e.id}`} className="item">
              <Avatar m={e} size={46} />
              <div className="grow">
                <div className="t">{e.name}</div>
                <div className="s">
                  {ageLabel(e.birth_date) || 'bez datuma rođenja'}
                  {' · '}
                  {kidModulesLabel(e)}
                </div>
              </div>
              <Icon name="next" size={18} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function KidPage() {
  let { id } = useParams();
  let { members, adult } = useSession();
  let r = members.filter(isKid);
  let i = members.find((t) => t.id === id);
  let [a, setA] = React.useState(false);
  if (!i) {
    return <Navigate to="/djeca" replace />;
  }
  let s = kidModules(i);
  let c = (e) => s.includes(e);
  return (
    <div className="screen">
      <TopBar
        title={i.name}
        to={r.length > 1 ? '/djeca' : '/porodica?tab=clanovi'}
        right={
          adult ? (
            <Link to={`/porodica?tab=clanovi&uredi=${i.id}`} className="iconbtn" aria-label="Uredi podatke">
              <Icon name="edit" />
            </Link>
          ) : undefined
        }
      />
      {r.length > 1 && (
        <div className="chips rise d1">
          {r.map((e) => (
            <Link key={e.id} to={`/djeca/${e.id}`} replace className={`chip ${e.id === i.id ? 'on' : ''}`}>
              {e.name}
            </Link>
          ))}
        </div>
      )}
      <section
        className="card row rise d1"
        style={{
          gap: 14,
          background: i.color,
          color: '#fff',
        }}
      >
        <Avatar m={i} size={56} />
        <div className="grow">
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {i.name}
          </div>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              opacity: 0.92,
            }}
          >
            {i.birth_date ? `${ageLabel(i.birth_date)} · rođen/a ${formatDate(i.birth_date)}` : 'Upiši datum rođenja'}
          </div>
        </div>
        {adult && (
          <button
            className="btn sm"
            style={{
              background: 'rgba(255,255,255,.22)',
              color: '#fff',
            }}
            onClick={() => setA(true)}
          >
            Šta pratim
          </button>
        )}
      </section>
      {c('njega') && <BabyCare kid={i} />}
      {c('vrtic') && <Kindergarten kid={i} />}
      {c('skola') && <School kid={i} />}
      {c('zadaci') && <KidChores kid={i} />}
      {c('rast') && (
        <>
          <Growth kid={i} />
          <Milestones kid={i} />
        </>
      )}
      {s.length === 0 && (
        <div className="note">
          {'Za '}
          {i.name}
          {' trenutno ništa ne pratiš. Dodirni „Šta pratim” i uključi šta ti treba.'}
        </div>
      )}
      <Sheet open={a} onClose={() => setA(false)} title={`Šta pratim za ${i.name}`}>
        <KidModulesEditor kid={i} onDone={() => setA(false)} />
      </Sheet>
    </div>
  );
}

export function KidModulesEditor({ kid, onDone }) {
  let [n, setN] = React.useState(kidModules(kid));
  let i = defaultKidModules(kid);
  async function a(child_modules) {
    try {
      await api.update('members', kid.id, {
        child_modules,
      });
      onDone();
    } catch (error) {
      toast('Nije sačuvano', errorMessage(error));
    }
  }
  return (
    <div
      className="stack"
      style={{
        gap: 10,
      }}
    >
      <div
        className="muted"
        style={{
          fontSize: 13.5,
          fontWeight: 700,
        }}
      >
        Uključi sve što ti treba, bez obzira na godine. Npr. beba od godinu dana može imati i njegu i vrtić.
      </div>
      {KID_MODULES.map((e) => {
        let t = n.includes(e.k);
        return (
          <button
            key={e.k}
            type="button"
            className="card row"
            onClick={() =>
              setN((n) => {
                if (t) {
                  return n.filter((t) => t !== e.k);
                }
                return [...n, e.k];
              })
            }
            style={{
              border: t ? `2px solid ${e.fg}` : '2px solid var(--line)',
              background: t ? e.bg : '#fff',
              padding: 12,
              gap: 12,
              textAlign: 'left',
            }}
          >
            <span
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: t ? e.fg : 'var(--line)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {t && <Icon name="check" size={16} stroke={3} />}
            </span>
            <span className="grow">
              <span
                style={{
                  display: 'block',
                  fontWeight: 800,
                }}
              >
                {e.label}
              </span>
              <span
                style={{
                  display: 'block',
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--muted)',
                }}
              >
                {e.sub}
              </span>
            </span>
          </button>
        );
      })}
      <button
        className="btn primary big block"
        onClick={() =>
          a(n.slice().sort((e, t) => KID_MODULES.findIndex((t) => t.k === e) - KID_MODULES.findIndex((e) => e.k === t)))
        }
      >
        Sačuvaj
      </button>
      <button className="linkbtn" onClick={() => a(null)}>
        Vrati na prijedlog prema uzrastu ({i.map((e) => KID_MODULES.find((t) => t.k === e).short).join(', ')})
      </button>
    </div>
  );
}
