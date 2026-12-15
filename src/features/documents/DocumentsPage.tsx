import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { daysUntil, SOON_DAYS } from '../../lib/dates';
import { useFamily } from '../../lib/familyContext';
import type { DocumentKind } from '../../lib/types';
import { Card, PageTitle, SectionLabel } from '../../ui/bits';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3 } from '../../ui/tone';
import { DocRow } from './DocRow';
import { DOC_KINDS } from './docMeta';

export function DocumentsPage() {
  const { members, documents, isAdmin } = useFamily();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<string>('all');
  const showForm = params.get('novi') === '1';

  const visible = documents
    .filter((d) => filter === 'all' || d.ownerId === filter)
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const soon = visible.filter((d) => daysUntil(d.expiresOn) <= SOON_DAYS);
  const valid = visible.filter((d) => daysUntil(d.expiresOn) > SOON_DAYS);

  const chips = [{ id: 'all', name: 'Svi' }, ...members];

  return (
    <Screen tone="coral" heroHeight={190}>
      <div className="flex items-center justify-between">
        <PageTitle>Dokumenti</PageTitle>
        {isAdmin && (<button
          aria-label="Dodaj dokument"
          onClick={() => setParams(showForm ? {} : { novi: '1' })}
          className="press flex size-[46px] items-center justify-center rounded-2xl border-0 bg-white text-coral-dark shadow-[0_4px_0_#A8381A]"
        >
          <motion.span animate={{ rotate: showForm ? 45 : 0 }} className="flex">
            <Icon name="plus" size={24} stroke={2.4} />
          </motion.span>
        </button>)}
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {chips.map((c) => {
          const on = filter === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              className={`press h-[38px] shrink-0 whitespace-nowrap rounded-full border-0 px-[15px] text-sm font-bold ${
                on ? 'bg-white text-coral-dark shadow-[0_3px_0_#C2441F]' : 'bg-white/20 text-white'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <AnimatePresence>{showForm && <NewDocumentForm onDone={() => setParams({})} />}</AnimatePresence>

      {soon.length > 0 && (
        <Card delay={0.05} className="!pb-1.5 !pt-3">
          <SectionLabel className="text-warn-fg">Ističe uskoro</SectionLabel>
          <div className="divide-y divide-line">
            {soon.map((d) => (
              <DocRow key={d.id} doc={d} />
            ))}
          </div>
        </Card>
      )}

      {valid.length > 0 && (
        <Card delay={0.12} className="!pb-1.5 !pt-3">
          <SectionLabel className="text-ok-fg">Važeći</SectionLabel>
          <div className="divide-y divide-line">
            {valid.map((d) => (
              <DocRow key={d.id} doc={d} />
            ))}
          </div>
        </Card>
      )}

      <div className={`${g3('sun')} flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-[13px] font-semibold text-[#4A3A00]`}>
        <Icon name="bell" stroke={2} />
        <span>Podsjetnik stiže 90, 30 i 7 dana prije isteka.</span>
      </div>
    </Screen>
  );
}

function NewDocumentForm({ onDone }: { onDone: () => void }) {
  const { members, addDocument } = useFamily();
  const [kind, setKind] = useState<DocumentKind>('passport');
  const [ownerId, setOwnerId] = useState(members[0].id);
  const [expiresOn, setExpiresOn] = useState('');

  const field = 'h-12 w-full rounded-2xl border-0 bg-ground px-3.5 text-[15px] text-ink font-[inherit]';

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="card-3d flex flex-col gap-3 overflow-hidden p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!expiresOn) return;
        addDocument({ kind, title: DOC_KINDS[kind].label, ownerId, expiresOn });
        onDone();
      }}
    >
      <h2 className="m-0 text-[17px] font-extrabold">Novi dokument</h2>
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
        Vrsta
        <select className={field} value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)}>
          {Object.entries(DOC_KINDS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
        Čiji je
        <select className={field} value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
          <option value="family">Porodica (zajedničko)</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
        Ističe
        <input type="date" required className={field} value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
      </label>
      <button type="submit" className={`${g3('coral')} press h-12 rounded-2xl border-0 text-[15px] font-extrabold text-white`}>
        Sačuvaj
      </button>
    </motion.form>
  );
}
