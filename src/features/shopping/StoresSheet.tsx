import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFamily } from '../../lib/familyContext';
import { Icon } from '../../ui/Icon';
import { g3, type Tone } from '../../ui/tone';

const TONES: { tone: Tone; label: string }[] = [
  { tone: 'sun', label: 'Žuta' },
  { tone: 'sky', label: 'Plava' },
  { tone: 'mint', label: 'Zelena' },
  { tone: 'coral', label: 'Narandžasta' },
  { tone: 'grape', label: 'Ljubičasta' },
  { tone: 'indigo', label: 'Tamnoplava' },
];

const field =
  'h-12 min-w-0 flex-1 rounded-2xl border-0 bg-ground px-3.5 text-[15px] text-ink font-[inherit] outline-offset-2 focus:outline-2 focus:outline-mint';

/** Donji panel: dodaj svoju radnju, preimenuj, promijeni boju ili obriši. */
export function StoresSheet({ onClose, onCreated }: { onClose: () => void; onCreated?: (id: string) => void }) {
  const { stores, items, addStore, updateStore, deleteStore } = useFamily();
  const [name, setName] = useState('');
  const [tone, setTone] = useState<Tone>(TONES.find((t) => !stores.some((s) => s.tone === t.tone))?.tone ?? 'sun');
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <button aria-label="Zatvori" onClick={onClose} className="anim-backdrop absolute inset-0 border-0 bg-ink/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Naše radnje"
        className="anim-sheet relative flex max-h-[85vh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3"
      >
        <span aria-hidden="true" className="mx-auto h-1.5 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-xl font-extrabold">Naše radnje</h2>
          <button aria-label="Zatvori" onClick={onClose} className="flex size-10 items-center justify-center rounded-full border-0 bg-ground text-muted">
            <Icon name="close" size={20} />
          </button>
        </div>

        <form
          className="flex flex-col gap-3 rounded-3xl bg-ground/60 p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const n = name.trim();
            if (!n) return;
            const id = await addStore(n, tone);
            navigator.vibrate?.(10);
            setName('');
            onCreated?.(id);
          }}
        >
          <div className="flex gap-2">
            <label htmlFor="nova-radnja" className="sr-only">
              Naziv radnje
            </label>
            <input
              id="nova-radnja"
              className={`${field} bg-white`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nova radnja, npr. Amko, pijaca…"
              autoComplete="off"
            />
            <button
              type="submit"
              aria-label="Dodaj radnju"
              className={`${g3(tone)} press flex size-12 shrink-0 items-center justify-center rounded-2xl border-0 text-white`}
            >
              <Icon name="plus" size={24} stroke={2.6} />
            </button>
          </div>
          <ToneSwatches value={tone} onChange={setTone} />
        </form>

        {stores.length === 0 && <p className="m-0 text-sm text-muted">Još nema radnji. Dodaj prvu iznad.</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {stores.map((s) => {
            const count = items.filter((i) => i.storeId === s.id && !i.done).length;
            const isEditing = editing === s.id;
            return (
              <li key={s.id} className="anim-pop flex flex-col gap-2 rounded-2xl border-2 border-line p-2.5">
                <div className="flex items-center gap-3">
                  <span className={`${g3(s.tone)} size-9 shrink-0 rounded-xl`} aria-hidden="true" />
                  {isEditing ? (
                    <input
                      aria-label="Naziv radnje"
                      className={field}
                      defaultValue={s.name}
                      autoFocus
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== s.name) updateStore(s.id, { name: v });
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                    />
                  ) : (
                    <span className="flex-1">
                      <span className="block text-[15px] font-bold">{s.name}</span>
                      <span className="block text-xs text-muted">{count} na spisku</span>
                    </span>
                  )}
                  <button
                    aria-label={isEditing ? 'Gotovo' : `Uredi ${s.name}`}
                    onClick={() => {
                      setEditing(isEditing ? null : s.id);
                      setConfirmDelete(null);
                    }}
                    className="flex size-10 items-center justify-center rounded-xl border-0 bg-ground text-ink"
                  >
                    <Icon name={isEditing ? 'check' : 'edit'} size={18} />
                  </button>
                  {confirmDelete === s.id ? (
                    <button
                      onClick={() => {
                        deleteStore(s.id);
                        setConfirmDelete(null);
                        navigator.vibrate?.([10, 40, 10]);
                      }}
                      className="h-10 rounded-xl border-0 bg-coral px-3 text-[13px] font-extrabold text-white"
                    >
                      Obriši{count ? ` i ${count}` : ''}
                    </button>
                  ) : (
                    <button
                      aria-label={`Obriši ${s.name}`}
                      onClick={() => setConfirmDelete(s.id)}
                      className="flex size-10 items-center justify-center rounded-xl border-0 bg-warn-bg text-warn-fg"
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  )}
                </div>
                {isEditing && <ToneSwatches value={s.tone} onChange={(t) => updateStore(s.id, { tone: t })} />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

function ToneSwatches({ value, onChange }: { value: Tone; onChange: (t: Tone) => void }) {
  return (
    <div role="radiogroup" aria-label="Boja" className="flex gap-2">
      {TONES.map((t) => (
        <button
          key={t.tone}
          type="button"
          role="radio"
          aria-checked={value === t.tone}
          aria-label={t.label}
          onClick={() => onChange(t.tone)}
          className={`${g3(t.tone)} size-9 rounded-full border-0 transition-transform duration-150 ${
            value === t.tone ? 'scale-110 outline-3 outline-offset-2 outline-ink' : ''
          }`}
        />
      ))}
    </div>
  );
}
