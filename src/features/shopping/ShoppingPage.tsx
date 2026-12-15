import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useFamily } from '../../lib/familyContext';
import type { ShoppingItem } from '../../lib/types';
import { Avatar, Card, LiveDot, PageTitle, SectionLabel, TypingDots } from '../../ui/bits';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3 } from '../../ui/tone';

export function ShoppingPage() {
  const { stores, items, addItem, mode } = useFamily();
  const [params, setParams] = useSearchParams();
  const storeId = params.get('trgovina') ?? stores[0].id;
  const store = stores.find((s) => s.id === storeId) ?? stores[0];
  const [draft, setDraft] = useState('');

  const mine = items.filter((i) => i.storeId === store.id);
  const open = mine.filter((i) => !i.done);
  const done = mine.filter((i) => i.done);

  return (
    <Screen tone="mint" heroHeight={200}>
      <div className="flex items-center justify-between">
        <PageTitle>Kupovina</PageTitle>
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold text-[#0E6B4B] shadow-[0_3px_0_#0E6B4B]">
          <LiveDot />
          Uživo
        </span>
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1.5" role="tablist" aria-label="Trgovine">
        {stores.map((s) => {
          const on = s.id === store.id;
          const left = items.filter((i) => i.storeId === s.id && !i.done).length;
          return (
            <button
              key={s.id}
              role="tab"
              aria-selected={on}
              onClick={() => setParams({ trgovina: s.id })}
              className={`press flex h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 px-3.5 text-sm font-extrabold ${
                on ? 'bg-white text-[#0E6B4B] shadow-[0_3px_0_#0E6B4B]' : 'bg-white/20 text-white'
              }`}
            >
              {s.name}
              <span className={`rounded-[10px] px-[7px] py-px text-xs ${on ? 'bg-sun text-[#4A3A00]' : 'bg-white/25'}`}>
                {left}
              </span>
            </button>
          );
        })}
      </div>

      <form
        className="mt-1 flex gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          const name = draft.trim();
          if (!name) return;
          addItem(store.id, name);
          setDraft('');
        }}
      >
        <label htmlFor="nova-stavka" className="sr-only">
          Nova stavka
        </label>
        <input
          id="nova-stavka"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Dodaj u ${store.name}…`}
          autoComplete="off"
          className="h-[50px] min-w-0 flex-1 rounded-2xl border-0 bg-white px-4 text-[15px] text-ink shadow-[0_4px_0_#E3DEF5,0_12px_24px_rgb(60_40_140/0.12)]"
        />
        <button
          type="submit"
          aria-label="Dodaj"
          className={`${g3('sun')} press flex size-[50px] items-center justify-center rounded-2xl border-0 text-[#4A3A00]`}
        >
          <Icon name="plus" size={24} stroke={2.6} />
        </button>
      </form>

      <Card className="!py-1">
        {open.length === 0 && <p className="py-3 text-sm text-muted">Spisak je prazan. Dodaj prvu stavku.</p>}
        <ul className="m-0 list-none p-0">
          <AnimatePresence initial={false}>
            {open.map((i) => (
              <Row key={i.id} item={i} />
            ))}
          </AnimatePresence>
        </ul>
        {done.length > 0 && (
          <>
            <SectionLabel className="pb-1 pt-3 text-ok-fg">Kupljeno</SectionLabel>
            <ul className="m-0 list-none p-0">
              <AnimatePresence initial={false}>
                {done.map((i) => (
                  <Row key={i.id} item={i} />
                ))}
              </AnimatePresence>
            </ul>
          </>
        )}
      </Card>

      {mode === 'local' && (
        <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <TypingDots />
          Supruga upravo dodaje stavke…
        </div>
      )}
    </Screen>
  );
}

function Row({ item }: { item: ShoppingItem }) {
  const { toggleItem, memberById } = useFamily();
  const by = memberById(item.addedBy);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.85, x: -10 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      className={item.done ? '' : 'border-b border-line last:border-b-0'}
    >
      <label className="flex cursor-pointer items-center gap-3 py-2.5">
        <input
          type="checkbox"
          checked={item.done}
          onChange={() => toggleItem(item.id)}
          className="m-0 size-[22px] accent-mint"
        />
        <span className="flex-1">
          <span className={`block text-[15px] ${item.done ? 'text-muted line-through' : 'font-bold'}`}>{item.name}</span>
          {!item.done && item.note && <span className="block text-xs text-muted">{item.note}</span>}
        </span>
        {!item.done && by && <Avatar name={by.name} tone={by.tone} size={28} />}
      </label>
    </motion.li>
  );
}
