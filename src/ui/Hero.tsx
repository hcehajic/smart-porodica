import { heroColors } from './tone';

/** Obojena pozadina zaglavlja s dekorativnim oblicima koji lebde. */
export function Hero({ tone, height }: { tone: keyof typeof heroColors; height: number }) {
  const [base, dark] = heroColors[tone];
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 overflow-hidden rounded-b-[40px]"
      style={{ height, background: `linear-gradient(160deg, ${base} 0%, ${base} 45%, ${dark} 115%)` }}
    >
      <span className="anim-float absolute -right-15 -top-17 size-48 rounded-full bg-white/13" />
      <span
        className="anim-float absolute right-18 size-22 rounded-full border-[14px] border-white/16"
        style={{ top: height - 80, animationDelay: '-2s', animationDuration: '7s' }}
      />
      <span className="absolute left-50 top-7.5 size-4 rounded-full bg-white/55" />
      <span className="absolute -left-10 size-30 rounded-full bg-black/8" style={{ top: height - 60 }} />
    </div>
  );
}
