import { useState } from 'react';
import { useFamily } from '../../lib/store';
import type { Role } from '../../lib/types';
import { Avatar, Badge, Card, IconTile, PageTitle } from '../../ui/bits';
import { Icon, type IconName } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { g3, type Tone } from '../../ui/tone';

const ROLE: Record<Role, string> = { admin: 'Admin', member: 'Član', child: 'Dijete' };

export function FamilyPage() {
  const { members, documents, me } = useFamily();
  const [copied, setCopied] = useState(false);
  const code = 'K7P42Q';
  const admins = members.filter((m) => m.role === 'admin').length;

  async function share() {
    const text = `Pridruži se našoj porodici u aplikaciji Smart porodica. Kod: ${code}`;
    if (navigator.share) {
      await navigator.share({ title: 'Smart porodica', text, url: location.origin }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <Screen tone="grape" heroHeight={200}>
      <div>
        <PageTitle>Porodica</PageTitle>
        <div className="mt-0.5 text-sm font-semibold text-[#EFE4FF]">
          {members.length} člana · {admins} admina
        </div>
      </div>

      <Card delay={0.05} className="mt-3 !py-1.5">
        <div className="divide-y divide-line">
          {members.map((m) => {
            const docs = documents.filter((d) => d.ownerId === m.id).length;
            const sub = m.hasAccount ? `${m.id === me.id ? 'Ti · ' : ''}${docs} dokumenta` : 'Profil bez telefona';
            return (
              <div key={m.id} className="flex items-center gap-3 py-2">
                <Avatar name={m.name} tone={m.tone} size={44} />
                <div className="flex-1">
                  <div className="text-[15px] font-bold">{m.name}</div>
                  <div className="text-[13px] text-muted">{sub}</div>
                </div>
                {m.role === 'admin' ? <Badge>{ROLE[m.role]}</Badge> : <span className="text-xs font-bold text-muted">{ROLE[m.role]}</span>}
              </div>
            );
          })}
        </div>
      </Card>

      <section className={`${g3('indigo')} relative flex flex-col gap-2.5 overflow-hidden rounded-3xl p-[18px] text-white`}>
        <span aria-hidden="true" className="anim-float absolute -right-7 -top-10 size-30 rounded-full bg-white/12" />
        <div className="text-[17px] font-extrabold">Pozovi člana porodice</div>
        <div className="text-sm text-[#E6E3FF]">Pošalji kod ili link. Važi 48 sati.</div>
        <div className="flex items-center gap-2.5">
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
      </section>

      <Card delay={0.15} className="!py-1">
        <div className="divide-y divide-line">
          <SettingRow icon="bell" tone="coral" label="Obavijesti" value="Uskoro" />
          <SettingRow icon="store" tone="mint" label="Naše trgovine" value="4" />
          <SettingRow icon="shield" tone="sky" label="Ko šta vidi" value="Svi sve" />
        </div>
      </Card>
    </Screen>
  );
}

function SettingRow({ icon, tone, label, value }: { icon: IconName; tone: Tone; label: string; value: string }) {
  return (
    <button className="flex w-full items-center gap-3 border-0 bg-transparent py-2 text-left text-ink">
      <IconTile icon={icon} tone={tone} size={38} />
      <span className="flex-1 text-[15px] font-bold">{label}</span>
      <span className="text-[13px] text-muted">{value}</span>
      <span className="flex text-muted">
        <Icon name="chev" size={18} />
      </span>
    </button>
  );
}
