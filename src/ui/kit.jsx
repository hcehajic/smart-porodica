import * as React from 'react';
import { Link, NavLink } from 'react-router-dom';

export const ICON_PATHS = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8h14l-1 12H6z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  family: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14c2.8 0 5 2.2 5 5" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="2" />
      <rect x="14" y="4" width="6" height="6" rx="2" />
      <rect x="4" y="14" width="6" height="6" rx="2" />
      <rect x="14" y="14" width="6" height="6" rx="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12l5 5 9-10" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  send: <path d="M4 12l16-8-6 16-3-7z" />,
  bell: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
      <path d="M10 21h4" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  passport: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M9 17h6" />
    </>
  ),
  idcard: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M6 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14 10h4M14 13h3" />
    </>
  ),
  car: (
    <>
      <path d="M4 16V12l2-5h12l2 5v4z" />
      <path d="M4 12h16" />
      <circle cx="8" cy="16" r="2" />
      <circle cx="16" cy="16" r="2" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20s-8-4.5-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 10-8 10z" />
      <path d="M12 9v5M9.5 11.5h5" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  star: <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />,
  mountain: (
    <>
      <path d="M3 20l3-8 5 3 4-9 6 14z" />
    </>
  ),
  paw: (
    <>
      <circle cx="6.5" cy="10" r="1.6" />
      <circle cx="10" cy="6" r="1.6" />
      <circle cx="14" cy="6" r="1.6" />
      <circle cx="17.5" cy="10" r="1.6" />
      <path d="M12 12c-3 0-5.5 3.2-5.5 5.4 0 1.6 1.6 2.6 3.2 2 1-.4 1.6-.5 2.3-.5s1.3.1 2.3.5c1.6.6 3.2-.4 3.2-2 0-2.2-2.5-5.4-5.5-5.4z" />
    </>
  ),
  baby: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="M10 9h.01M14 9h.01M10.5 11.5c.9.6 2.1.6 3 0M7 20c1-2.5 3-3.5 5-3.5s4 1 5 3.5" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7 10l5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),
  wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />,
  logout: (
    <>
      <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M17 6l3 3M15 8l2 2" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M4 14h16M12 10v10M12 10c-2-4-6-3-5 0M12 10c2-4 6-3 5 0" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5h.01" />
    </>
  ),
};

export function Icon({ name, size = 22, stroke = 2, fill = false, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {ICON_PATHS[name] ?? ICON_PATHS.info}
    </svg>
  );
}

export function NestLogo({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 13c2 5 16 5 18 0" />
      <path d="M5 16c3 2 11 2 14 0" />
      <circle cx="9" cy="10" r="2.2" />
      <circle cx="15" cy="10" r="2.2" />
    </svg>
  );
}

export function Avatar({ m, size = 32 }) {
  if (m) {
    return (
      <span
        className="avatar"
        style={{
          width: size,
          height: size,
          background: m.color,
          fontSize: Math.max(11, size * 0.4),
        }}
        title={m.name}
      >
        {m.name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: '#0E7C7B',
        fontSize: size * 0.4,
      }}
    >
      S
    </span>
  );
}

export function Pill({ status, children }) {
  return <span className={`pill ${status}`}>{children}</span>;
}

export function BottomNav() {
  return (
    <nav className="nav" aria-label="Glavni meni">
      {[
        {
          to: '/',
          icon: 'sun',
          label: 'Danas',
          end: true,
        },
        {
          to: '/kalendar',
          icon: 'calendar',
          label: 'Kalendar',
        },
        {
          to: '/kupovina',
          icon: 'bag',
          label: 'Kupovina',
        },
        {
          to: '/porodica',
          icon: 'family',
          label: 'Porodica',
        },
        {
          to: '/vise',
          icon: 'grid',
          label: 'Više',
        },
      ].map((e) => (
        <NavLink
          key={e.to}
          to={e.to}
          end={e.end}
          className={({ isActive }) => {
            if (isActive) {
              return 'active';
            }
            return '';
          }}
        >
          <Icon name={e.icon} />
          {e.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Sheet({ open, onClose, title, children }) {
  React.useEffect(() => {
    if (!open) {
      return;
    }
    let n = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', n);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', n);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (open) {
    return (
      <>
        <div className="sheet-bg" onClick={onClose} />
        <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
          <div className="grab" />
          <div className="row">
            <h2 className="grow">{title}</h2>
            <button className="iconbtn" onClick={onClose} aria-label="Zatvori">
              <Icon name="x" />
            </button>
          </div>
          {children}
        </div>
      </>
    );
  }
  return null;
}

export function Toaster() {
  let [e, setE] = React.useState(null);
  React.useEffect(() => {
    let e;
    let n = (n) => {
      let n_detail = n.detail;
      setE({
        ...n_detail,
        k: Date.now(),
      });
      clearTimeout(e);
      e = window.setTimeout(() => setE(null), 3800);
    };
    window.addEventListener('gnijezdo-toast', n);
    return () => window.removeEventListener('gnijezdo-toast', n);
  }, []);
  if (e) {
    return (
      <div key={e.k} className="toast" role="status" onClick={() => setE(null)}>
        <span
          className="icobox sm"
          style={{
            background: 'var(--coral)',
            color: 'var(--ink)',
          }}
        >
          <Icon name="bell" size={18} />
        </span>
        <div>
          <div
            style={{
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            {e.title}
          </div>
          {e.body && <div className="b">{e.body}</div>}
        </div>
      </div>
    );
  }
  return null;
}

export function Empty({ icon, text, children }) {
  return (
    <div className="empty">
      <span className="big">
        <Icon name={icon} size={30} />
      </span>
      <div>{text}</div>
      {children}
    </div>
  );
}

export function TopBar({ title, to = '/vise', right }) {
  return (
    <header className="topbar rise">
      <div className="left">
        <Link to={to} className="iconbtn" aria-label="Nazad">
          <Icon name="back" stroke={2.4} />
        </Link>
        <h1
          style={{
            fontSize: 25,
          }}
        >
          {title}
        </h1>
      </div>
      {right}
    </header>
  );
}

export function Field({ label: label_1, children }) {
  return (
    <label className="field">
      <span>{label_1}</span>
      {children}
    </label>
  );
}

export function Spinner() {
  return (
    <div className="center-fill">
      <div className="spinner" />
    </div>
  );
}

export function MemberChips({ members, value, onChange, multi = false }) {
  return (
    <div className="chips">
      {members.map((e) => {
        let i = value.includes(e.id);
        return (
          <button
            key={e.id}
            type="button"
            className="chip"
            aria-pressed={i}
            style={
              i
                ? {
                    background: e.color,
                    color: '#fff',
                  }
                : undefined
            }
            onClick={() => onChange(multi ? (i ? value.filter((t) => t !== e.id) : [...value, e.id]) : [e.id])}
          >
            <span
              className="dot"
              style={{
                background: i ? '#fff' : e.color,
              }}
            />
            {e.name}
          </button>
        );
      })}
    </div>
  );
}

export const MEMBER_COLORS = ['#1F63C6', '#C2337A', '#B45309', '#0F7F6C', '#5B3FD9', '#B42318', '#4D7C0F', '#0E7490'];

export function ColorPicker({ value, onChange }) {
  return (
    <div className="chips" role="radiogroup" aria-label="Boja">
      {MEMBER_COLORS.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={n}
          onClick={() => onChange(n)}
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: 0,
            background: n,
            boxShadow: value === n ? `0 0 0 3px var(--bg), 0 0 0 5px ${n}` : 'none',
          }}
        />
      ))}
    </div>
  );
}

export function CheckCircle({ done, onClick, color = 'var(--ok-fg)' }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-pressed={done}
      aria-label={done ? 'Označi kao nezavršeno' : 'Označi kao završeno'}
      className={done ? 'pop' : undefined}
      style={{
        width: 34,
        height: 34,
        flexShrink: 0,
        borderRadius: '50%',
        border: done ? 0 : '2.5px solid #B8D3D0',
        background: done ? color : '#fff',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        transition: 'background .2s',
      }}
    >
      {done && <Icon name="check" size={18} stroke={3} />}
    </button>
  );
}
