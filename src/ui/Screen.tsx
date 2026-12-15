import type { ReactNode } from 'react';
import { motion } from 'motion/react';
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
    <motion.main
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.22 }}
      className="relative mx-auto min-h-full max-w-[480px]"
    >
      <Hero tone={tone} height={heroHeight} />
      <div className={`relative flex flex-col gap-4 px-5 ${withTabs ? 'pb-32' : 'pb-10'} pt-[calc(24px+env(safe-area-inset-top))]`}>{children}</div>
    </motion.main>
  );
}
