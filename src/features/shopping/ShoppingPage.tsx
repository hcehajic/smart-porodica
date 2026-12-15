import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFamily } from '../../lib/familyContext';
import type { ShoppingItem } from '../../lib/types';
import { Avatar, Card, LiveDot, PageTitle, SectionLabel, TypingDots } from '../../ui/bits';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3 } from '../../ui/tone';
import { StoresSheet } from './StoresSheet';

export function ShoppingPage() {
  const { stores, items, addItem, mode } = useFamily();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const [sheet, setSheet] = useState(false);
  const store = stores.find((s) => s.id === params.get('trgovina')) ?? stores[0];

  const mine = store ? items.filter((i) => i.storeId === store.id) : [];
  const open = mine.filter((i) => !i.done).sort((a, b) => b.addedAt - a.addedAt);
  const done = mine.filter((i) => i.done);

  return (
    <Screen tone="mint" heroHeight={200}>
      <div className="flex items-center justify-between">
        <PageTitle>Kupovina</PageTitle>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[13px] font-extrabold text-white">
            <LiveDot />
            Uživo
          </span>
          <button
            aria-label="Uredi radnje"
            onClick={() => setSheet(true)}
            className="press flex size-[46px] items-center justify-center rounded-2xl border-0 bg-white text-[#0E6B4B] shadow-[0_4px_0_#065A3F]"
          >
            <Icon name="store" size={22} stroke={2.2} />
          </button>
        </div>
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1.5 [scrollbar-width:none]" role="tablist" aria-label="Radnje">
        {stores.map((s) => {
          const on = s.id === store?.id;
          const left = items.filter((i) => i.storeId === s.id && !i.done).length;
          return (
            <button
              key={s.id}
              role="tab"
              aria-selected={on}
              onClick={() => setParams({ trgovina: s.id }, { replace: true })}
              className={`press flex h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-0 px-3.5 text-sm font-extrabold transition-colors duration-150 ${
                on ? 'bg-white text-[#0E6B4B] shadow-[0_3px_0_#0E6B4B]' : 'bg-white/20 text-white'
              }`}
            >
              {s.name}
              <span className={`rounded-[10px] px-[7px] py-px text-xs ${on ? 'bg-sun text-[#4A3A00]' : 'bg-white/25'}`}>{left}</span>
            </button>
          );
        })}
        <button
          onClick={() => setSheet(true)}
          className="press flex h-[42px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-dashed border-white/60 bg-transparent px-3.5 text-sm font-extrabold text-white"
        >
          <Icon name="plus" size={18} stroke={2.6} />
          Radnja
        </button>
      </div>

      {store ? (
        <>
          <form
            className="mt-1 flex gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              const name = draft.trim();
              if (!name) return;
              addItem(store.id, name);
              navigator.vibrate?.(8);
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
              enterKeyHint="done"
              className="h-[50px] min-w-0 flex-1 rounded-2xl border-0 bg-white px-4 text-[15px] text-ink shadow-[0_4px_0_#E3DEF5,0_10px_18px_rgb(60_40_140/0.1)]"
            />
            <button
              type="submit"
              aria-label="Dodaj"
              className={`${g3('sun')} press flex size-[50px] items-center justify-center rounded-2xl border-0 text-[#4A3A00]`}
            >
              <Icon name="plus" size={24} stroke={2.6} />
            </button>
          </form>

          <Card className="!py-1" key={store.id}>
            {open.length === 0 && <p className="py-3 text-sm text-muted">Spisak je prazan. Dodaj prvu stavku.</p>}
            <ul className="m-0 list-none p-0">
              {open.map((i) => (
                <Row key={i.id} item={i} />
              ))}
            </ul>
            {done.length > 0 && (
              <>
                <SectionLabel className="pb-1 pt-3 text-ok-fg">Kupljeno</SectionLabel>
                <ul className="m-0 list-none p-0">
                  {done.map((i) => (
                    <Row key={i.id} item={i} />
                  ))}
                </ul>
              </>
            )}
          </Card>
        </>
      ) : (
        <Card>
          <p className="m-0 mb-3 text-sm text-muted">Nemaš nijednu radnju. Dodaj radnje u kojima kupujete.</p>
          <button
            onClick={() => setSheet(true)}
            className={`${g3('mint')} press h-12 w-full rounded-2xl border-0 text-[15px] font-extrabold text-white`}
          >
            Dodaj radnju
          </button>
        </Card>
      )}

      {mode === 'local' && store && (
        <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <TypingDots />
          Supruga upravo dodaje stavke…
        </div>
      )}

      {sheet && (
        <StoresSheet
          onClose={() => setSheet(false)}
          onCreated={(id) => {
            setParams({ trgovina: id }, { replace: true });
            setSheet(false);
          }}
        />
      )}
    </Screen>
  );
}

function Row({ item }: { item: ShoppingItem }) {
  const { toggleItem, memberById } = useFamily();
  const by = memberById(item.addedBy);
  return (
    <li className={`anim-pop ${item.done ? '' : 'border-b border-line last:border-b-0'}`}>
      <label className="flex min-h-[52px] items-center gap-3 py-2">
        <input
          type="checkbox"
          checked={item.done}
          onChange={() => {
            navigator.vibrate?.(8);
            toggleItem(item.id);
          }}
          className="m-0 size-[22px] shrink-0 accent-mint"
        />
        <span className="flex-1">
          <span className={`block text-[15px] ${item.done ? 'text-muted line-through' : 'font-bold'}`}>{item.name}</span>
          {!item.done && item.note && <span className="block text-xs text-muted">{item.note}</span>}
        </span>
        {!item.done && by && <Avatar name={by.name} tone={by.tone} size={28} />}
      </label>
    </li>
  );
}
