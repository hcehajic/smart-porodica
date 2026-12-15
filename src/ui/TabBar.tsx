import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Icon, type IconName } from './Icon';
import { g3, type Tone } from './tone';

const TABS: { to: string; icon: IconName; label: string; tone: Tone }[] = [
  { to: '/', icon: 'home', label: 'Početna', tone: 'indigo' },
  { to: '/dokumenti', icon: 'doc', label: 'Dokumenti', tone: 'coral' },
  { to: '/kupovina', icon: 'cart', label: 'Kupovina', tone: 'mint' },
  { to: '/porodica', icon: 'users', label: 'Porodica', tone: 'grape' },
];

/** Plutajući donji meni; aktivni ekran je obojeno 3D dugme. */
export function TabBar() {
  return (
    <nav
      aria-label="Glavni meni"
      className="card-3d fixed inset-x-3.5 bottom-[calc(16px+env(safe-area-inset-bottom))] z-20 mx-auto flex h-[70px] max-w-[420px] items-center justify-around rounded-[26px] px-1.5"
    >
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'} aria-label={t.label} className="press no-underline">
          {({ isActive }) =>
            isActive ? (
              <motion.span
                layoutId="tab-active"
                transition={{ type: 'spring', stiffness: 600, damping: 42, mass: 0.6 }}
                className={`${g3(t.tone)} flex h-12 items-center gap-1.5 rounded-[18px] px-3.5 text-[13px] font-extrabold text-white`}
              >
                <Icon name={t.icon} size={20} />
                {t.label}
              </motion.span>
            ) : (
              <span className="flex h-12 w-13 items-center justify-center rounded-[18px] text-muted">
                <Icon name={t.icon} size={24} />
              </span>
            )
          }
        </NavLink>
      ))}
    </nav>
  );
}
