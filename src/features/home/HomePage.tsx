import { Link } from 'react-router-dom';
import { daysUntil, SOON_DAYS } from '../../lib/dates';
import { useFamily } from '../../lib/familyContext';
import { Avatar, Card, LiveDot } from '../../ui/bits';
import { Icon, type IconName } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3, type Tone } from '../../ui/tone';
import { DocRow } from '../documents/DocRow';

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Dobro jutro';
  if (h < 18) return 'Dobar dan';
  return 'Dobro veče';
}

export function HomePage() {
  const { me, members, documents, stores, items, memberById, familyName } = useFamily();
  const soon = documents
    .filter((d) => daysUntil(d.expiresOn) <= SOON_DAYS)
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))
    .slice(0, 3);
  const openCount = (storeId: string) => items.filter((i) => i.storeId === storeId && !i.done).length;
  const topStores = [...stores].sort((a, b) => openCount(b.id) - openCount(a.id)).slice(0, 2);
  const latest = [...items].sort((a, b) => b.addedAt - a.addedAt)[0];
  const latestBy = latest && memberById(latest.addedBy);
  const latestStore = latest && stores.find((s) => s.id === latest.storeId);

  return (
    <Screen tone="indigo" heroHeight={230}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm font-semibold text-[#E6E3FF]">
            {greeting()}, {me.name}
          </div>
          <h1 className="m-0 mt-0.5 text-[28px] font-extrabold tracking-tight text-white">{familyName}</h1>
        </div>
        <button
          aria-label="Obavijesti"
          className="press relative flex size-[46px] items-center justify-center rounded-2xl border-0 bg-white text-ink shadow-[0_4px_0_#3227A8]"
        >
          <span className="anim-wiggle">
            <Icon name="bell" />
          </span>
          <span className="absolute right-2.5 top-2 size-2.5 rounded-full border-2 border-white bg-coral" />
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="flex">
          {members.map((m, i) => (
            <span key={m.id} style={{ marginLeft: i ? -8 : 0 }}>
              <Avatar name={m.name} tone={m.tone} ring />
            </span>
          ))}
        </span>
        <span className="text-[13px] font-semibold text-white">{members.length} člana porodice</span>
      </div>

      <Card delay={0.05} className="mt-1.5">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-[17px] font-extrabold">Uskoro ističe</h2>
          <Link to="/dokumenti" className="text-sm font-bold text-indigo no-underline">
            Sve
          </Link>
        </div>
        {soon.length === 0 ? (
          <p className="text-sm text-muted">Ništa ne ističe u naredna 3 mjeseca.</p>
        ) : (
          <div className="divide-y divide-line">
            {soon.map((d) => (
              <DocRow key={d.id} doc={d} />
            ))}
          </div>
        )}
      </Card>

      <Card delay={0.12}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 text-[17px] font-extrabold">Kupovina</h2>
          <Link to="/kupovina" className="text-sm font-bold text-indigo no-underline">
            Otvori
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {topStores.map((s) => (
            <Link
              key={s.id}
              to={`/kupovina?trgovina=${s.id}`}
              className={`${g3(s.tone)} press flex flex-col rounded-[18px] px-3.5 py-3 text-ink no-underline`}
            >
              <span className="text-base font-extrabold">{s.name}</span>
              <span className="text-[13px] font-semibold">{openCount(s.id)} stavki</span>
            </Link>
          ))}
        </div>
        {latest && latestStore && (
          <div className="mt-3.5 flex items-center gap-2 text-[13px] text-muted">
            <LiveDot />
            {latestBy?.name} je dodao/la „{latest.name}“ u {latestStore?.name}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <QuickAction to="/dokumenti?novi=1" icon="doc" label="Dokument" tone="coral" />
        <QuickAction to="/kupovina" icon="cart" label="Stavka" tone="mint" />
        <QuickAction to="/porodica" icon="users" label="Pozovi" tone="grape" />
      </div>
    </Screen>
  );
}

function QuickAction({ to, icon, label, tone }: { to: string; icon: IconName; label: string; tone: Tone }) {
  return (
    <Link
      to={to}
      className={`${g3(tone)} press flex flex-col items-center gap-1.5 rounded-[20px] px-1.5 pb-3 pt-3.5 text-[13px] font-bold text-white no-underline`}
    >
      <Icon name={icon} size={24} stroke={2} />
      {label}
    </Link>
  );
}
