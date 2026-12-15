import { daysUntil, formatDate, remainingLabel, SOON_DAYS } from '../../lib/dates';
import { useFamily } from '../../lib/familyContext';
import type { FamilyDocument } from '../../lib/types';
import { Badge, IconTile } from '../../ui/bits';
import { DOC_KINDS } from './docMeta';

export function DocRow({ doc }: { doc: FamilyDocument }) {
  const { memberById } = useFamily();
  const days = daysUntil(doc.expiresOn);
  const soon = days <= SOON_DAYS;
  const owner = doc.ownerId === 'family' ? 'Porodica' : (memberById(doc.ownerId)?.name ?? '—');
  const tone = soon ? (days <= 30 ? 'coral' : 'sun') : (memberById(doc.ownerId)?.tone ?? 'mint');
  return (
    <div className="flex items-center gap-3 py-[11px]">
      <IconTile icon={DOC_KINDS[doc.kind].icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-bold">{doc.title}</div>
        <div className="text-[13px] text-muted">
          {owner} · {formatDate(doc.expiresOn)}
        </div>
      </div>
      <Badge warn={soon}>{remainingLabel(days)}</Badge>
    </div>
  );
}
