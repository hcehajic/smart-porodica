import type { IconName } from '../../ui/Icon';
import type { DocumentKind } from '../../lib/types';

export const DOC_KINDS: Record<DocumentKind, { label: string; icon: IconName }> = {
  passport: { label: 'Pasoš', icon: 'globe' },
  'id-card': { label: 'Lična karta', icon: 'card' },
  'driving-licence': { label: 'Vozačka dozvola', icon: 'car' },
  'health-card': { label: 'Zdravstvena knjižica', icon: 'shield' },
  'car-registration': { label: 'Registracija auta', icon: 'car' },
  other: { label: 'Drugo', icon: 'doc' },
};
