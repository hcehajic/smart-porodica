import type { ReactNode } from 'react';
import { Hero } from './Hero';
import type { heroColors } from './tone';

/** Okvir jednog ekrana: obojeno zaglavlje, sadržaj, mjesto za donji meni. */
export function Screen({
  tone,
  heroHeight,
  withTabs = true,
  children,
}: {
  tone: keyof typeof heroColors;
  heroHeight: number;
  withTabs?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="relative mx-auto min-h-full max-w-[480px]">
      <Hero tone={tone} height={heroHeight} />
      <div className={`anim-screen relative flex flex-col gap-4 px-5 ${withTabs ? 'pb-32' : 'pb-10'} pt-[calc(24px+env(safe-area-inset-top))]`}>{children}</div>
    </main>
  );
}
