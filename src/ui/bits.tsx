import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Icon, type IconName } from './Icon';
import { g3, type Tone } from './tone';

/** Bijela kartica s 3D rubom; ulijeće s malim zakašnjenjem. */
export function Card({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22, delay }}
      className={`card-3d p-4 ${className}`}
    >
      {children}
    </motion.section>
  );
}

export function Avatar({ name, tone, size = 38, ring = false }: { name: string; tone: Tone; size?: number; ring?: boolean }) {
  return (
    <span
      className={`${g3(tone)} inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        outline: ring ? '3px solid #fff' : undefined,
      }}
      aria-label={name}
    >
      {name.charAt(0)}
    </span>
  );
}

export function Badge({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${
        warn ? 'anim-pulse bg-warn-bg text-warn-fg' : 'bg-ok-bg text-ok-fg'
      }`}
    >
      {children}
    </span>
  );
}

export function IconTile({ icon, tone, size = 44 }: { icon: IconName; tone: Tone; size?: number }) {
  return (
    <span
      className={`${g3(tone)} flex shrink-0 items-center justify-center rounded-[14px] text-white`}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} stroke={2} />
    </span>
  );
}

export function SectionLabel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`text-xs font-extrabold uppercase tracking-[0.08em] ${className}`}>{children}</div>;
}

export function LiveDot() {
  return <span className="anim-ping inline-block size-2 shrink-0 rounded-full bg-mint" />;
}

export function TypingDots() {
  return (
    <span className="inline-flex gap-[3px]" aria-hidden="true">
      {[0, 0.15, 0.3].map((d) => (
        <span key={d} className="anim-typing size-1.5 rounded-full bg-coral" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="m-0 text-[28px] font-extrabold tracking-tight text-white">{children}</h1>;
}
