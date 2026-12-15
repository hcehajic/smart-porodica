import { useEffect, useState } from 'react';
import { useFamily } from '../../lib/familyContext';
import { auth } from '../../lib/firebase';
import { enablePush, pushState, type PushState } from '../../lib/push';
import type { Role } from '../../lib/types';
import { Avatar, Badge, Card, IconTile, PageTitle } from '../../ui/bits';
import { Icon, type IconName } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3, type Tone } from '../../ui/tone';
import { inputCls } from '../onboarding/LoginPage';
import { StoresSheet } from '../shopping/StoresSheet';

const ROLE: Record<Role, string> = { admin: 'Admin', member: 'Član', child: 'Dijete' };

const PUSH_LABEL: Record<PushState, string> = {
  unsupported: 'Nisu podržane',
  'needs-install': 'Prvo instaliraj',
  default: 'Uključi',
  granted: 'Uključene',
  denied: 'Blokirane',
};

export function FamilyPage() {
  const { members, isAdmin, familyName, mode, stores, createInvite, addChild, me, leaveFamily } = useFamily();
  const [code, setCode] = useState<string | null>(mode === 'local' ? 'K7P42Q' : null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [childName, setChildName] = useState('');
  const [showChildForm, setShowChildForm] = useState(false);
  const [push, setPush] = useState<PushState>('unsupported');
  const [storesOpen, setStoresOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaveError, setLeaveError] = useState('');
  const admins = members.filter((m) => m.role === 'admin').length;

  useEffect(() => {
    void pushState().then(setPush);
  }, []);

  async function makeCode() {
    setBusy(true);
    try {
      setCode(await createInvite());
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!code) return;
    const text = `Pridruži se porodici "${familyName}" u aplikaciji Smart porodica. Kod: ${code}`;
    if (navigator.share) {
      await navigator.share({ title: 'Smart porodica', text, url: location.origin }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(`${text}\n${location.origin}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function onPush() {
    if (push === 'default' && auth?.currentUser) setPush(await enablePush(auth.currentUser.uid).catch(() => 'default' as const));
  }

  return (
    <Screen tone="grape" heroHeight={200}>
      <div>
        <PageTitle>{familyName}</PageTitle>
        <div className="mt-0.5 text-sm font-semibold text-[#EFE4FF]">
          {members.length} člana · {admins} admina
        </div>
      </div>

      <Card delay={0.05} className="mt-3 !py-1.5">
        <div className="divide-y divide-line">
          {members.map((m) => (
            <MemberRow key={m.id} memberId={m.id} />
          ))}
        </div>
        {isAdmin &&
          (showChildForm ? (
            <form
              className="flex gap-2 py-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!childName.trim()) return;
                addChild(childName.trim());
                setChildName('');
                setShowChildForm(false);
              }}
            >
              <label htmlFor="dijete" className="sr-only">
                Ime djeteta
              </label>
              <input id="dijete" className={inputCls} value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Ime djeteta" autoFocus />
              <button className={`${g3('grape')} press h-12 shrink-0 rounded-2xl border-0 px-4 font-extrabold text-white`}>Dodaj</button>
            </form>
          ) : (
            <button
              onClick={() => setShowChildForm(true)}
              className="flex w-full items-center gap-2 border-0 border-t border-line bg-transparent py-3 text-sm font-bold text-grape"
            >
              <Icon name="plus" size={18} stroke={2.4} />
              Dodaj člana bez telefona (dijete)
            </button>
          ))}
      </Card>

      {isAdmin && (
        <section className={`${g3('indigo')} relative flex flex-col gap-2.5 overflow-hidden rounded-3xl p-[18px] text-white`}>
          <span aria-hidden="true" className="anim-float absolute -right-7 -top-10 size-30 rounded-full bg-white/12" />
          <div className="text-[17px] font-extrabold">Pozovi člana porodice</div>
          <div className="text-sm text-[#E6E3FF]">Pošalji kod. Važi 48 sati i može se iskoristiti jednom.</div>
          {code ? (
            <div className="anim-pop flex items-center gap-2.5">
              <span className="flex-1 rounded-[14px] border-2 border-dashed border-white/40 bg-white/16 p-2.5 text-center text-[22px] font-extrabold tracking-[0.16em]">
                {code.slice(0, 3)} · {code.slice(3)}
              </span>
              <button
                onClick={share}
                className="press flex h-12 items-center gap-1.5 rounded-[14px] border-0 bg-white px-4 text-sm font-extrabold text-indigo-dark shadow-[0_4px_0_#261E86]"
              >
                <Icon name="share" size={18} stroke={2.2} />
                {copied ? 'Kopirano' : 'Pošalji'}
              </button>
            </div>
          ) : (
            <button
              disabled={busy}
              onClick={makeCode}
              className="press h-12 rounded-[14px] border-0 bg-white text-[15px] font-extrabold text-indigo-dark shadow-[0_4px_0_#261E86]"
            >
              Napravi kod
            </button>
          )}
        </section>
      )}

      <Card delay={0.15} className="!py-1">
        <div className="divide-y divide-line">
          <SettingRow icon="bell" tone="coral" label="Obavijesti" value={PUSH_LABEL[push]} onClick={onPush} />
          <SettingRow icon="store" tone="mint" label="Naše radnje" value={String(stores.length)} onClick={() => setStoresOpen(true)} />
          <SettingRow icon="shield" tone="sky" label="Ko šta vidi" value="Svi sve" />
        </div>
      </Card>

      {push === 'needs-install' && (
        <p className="m-0 rounded-2xl bg-white px-4 py-3 text-[13px] text-muted">
          Na iPhoneu obavijesti rade tek kad aplikaciju dodaš na početni ekran: u Safariju dodirni <b>Podijeli</b>, pa{' '}
          <b>Dodaj na početni ekran</b>, i otvori je odatle.
        </p>
      )}
      {push === 'denied' && (
        <p className="m-0 rounded-2xl bg-white px-4 py-3 text-[13px] text-muted">
          Obavijesti su blokirane u postavkama telefona. Uključi ih za Smart porodicu u Postavke → Obavijesti.
        </p>
      )}

      {storesOpen && <StoresSheet onClose={() => setStoresOpen(false)} />}

      {mode === 'firebase' && (
        <div className="flex flex-col items-center gap-1">
          {confirmLeave ? (
            <div className="anim-pop flex w-full items-center gap-2 rounded-2xl bg-white p-3">
              <span className="flex-1 text-sm font-semibold">Sigurno želiš napustiti porodicu?</span>
              <button onClick={() => setConfirmLeave(false)} className="h-10 border-0 bg-transparent px-2 text-sm font-bold text-muted">
                Ne
              </button>
              <button
                onClick={async () => {
                  const otherAdmins = members.filter((m) => m.role === 'admin' && m.id !== me.id);
                  const otherAccounts = members.filter((m) => m.hasAccount && m.id !== me.id);
                  if (me.role === 'admin' && otherAdmins.length === 0 && otherAccounts.length > 0) {
                    setLeaveError('Ti si jedini admin. Prvo postavi nekog drugog za admina.');
                    setConfirmLeave(false);
                    return;
                  }
                  await leaveFamily();
                }}
                className="h-10 rounded-xl border-0 bg-coral px-3 text-sm font-extrabold text-white"
              >
                Napusti
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setLeaveError('');
                setConfirmLeave(true);
              }}
              className="border-0 bg-transparent py-2 text-sm font-bold text-warn-fg"
            >
              Napusti porodicu
            </button>
          )}
          {leaveError && (
            <p role="alert" className="m-0 rounded-xl bg-warn-bg px-3 py-2 text-sm font-semibold text-warn-fg">
              {leaveError}
            </p>
          )}
          <button onClick={() => void auth?.signOut()} className="border-0 bg-transparent py-2 text-sm font-bold text-muted">
            Odjavi se
          </button>
        </div>
      )}
    </Screen>
  );
}

function SettingRow({
  icon,
  tone,
  label,
  value,
  onClick,
}: {
  icon: IconName;
  tone: Tone;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 border-0 bg-transparent py-2 text-left text-ink">
      <IconTile icon={icon} tone={tone} size={38} />
      <span className="flex-1 text-[15px] font-bold">{label}</span>
      <span className="text-[13px] text-muted">{value}</span>
      <span className="flex text-muted">
        <Icon name="chev" size={18} />
      </span>
    </button>
  );
}

/** Red člana; admin na dodir otvara radnje (admin da/ne, ukloni iz porodice). */
function MemberRow({ memberId }: { memberId: string }) {
  const { members, documents, me, isAdmin, setRole, removeMember } = useFamily();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const m = members.find((x) => x.id === memberId);
  if (!m) return null;
  const docs = documents.filter((d) => d.ownerId === m.id).length;
  const sub = m.hasAccount ? `${m.id === me.id ? 'Ti · ' : ''}${docs} dokumenta` : 'Profil bez telefona';
  const canManage = isAdmin && m.id !== me.id;

  return (
    <div className="py-2">
      <div className="flex items-center gap-3">
        <Avatar name={m.name} tone={m.tone} size={44} />
        <div className="flex-1">
          <div className="text-[15px] font-bold">{m.name}</div>
          <div className="text-[13px] text-muted">{sub}</div>
        </div>
        {m.role === 'admin' ? <Badge>{ROLE[m.role]}</Badge> : <span className="text-xs font-bold text-muted">{ROLE[m.role]}</span>}
        {canManage && (
          <button
            aria-label={`Uredi člana ${m.name}`}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setConfirm(false);
            }}
            className="flex size-10 items-center justify-center rounded-xl border-0 bg-ground text-ink"
          >
            <Icon name={open ? 'close' : 'edit'} size={18} />
          </button>
        )}
      </div>
      {open && canManage && (
        <div className="anim-pop mt-2 flex flex-wrap gap-2 pl-14">
          {m.hasAccount && (
            <button
              onClick={() => {
                setRole(m.id, m.role === 'admin' ? 'member' : 'admin');
                setOpen(false);
              }}
              className="h-10 rounded-xl border-0 bg-ok-bg px-3 text-[13px] font-extrabold text-ok-fg"
            >
              {m.role === 'admin' ? 'Ukloni admina' : 'Postavi za admina'}
            </button>
          )}
          {confirm ? (
            <button
              onClick={() => void removeMember(m.id)}
              className="h-10 rounded-xl border-0 bg-coral px-3 text-[13px] font-extrabold text-white"
            >
              Da, ukloni {m.name}
            </button>
          ) : (
            <button
              onClick={() => setConfirm(true)}
              className="h-10 rounded-xl border-0 bg-warn-bg px-3 text-[13px] font-extrabold text-warn-fg"
            >
              Ukloni iz porodice
            </button>
          )}
        </div>
      )}
    </div>
  );
}
