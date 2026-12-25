import { paperKindKeySchema, type PaperKindKey, type PaperKindRef } from '@ab/shared';
import type { IconName } from '@ab/web-kit';

const ICONS: Readonly<Record<PaperKindKey, IconName>> = {
  contract: 'template',
  identity: 'badge',
  ijazah: 'star',
  health_certificate: 'check',
  residence: 'globe',
};

/** One the academy added itself has no key and gets the plain paper. */
export const kindIcon = ({ key }: Pick<PaperKindRef, 'key'>): IconName =>
  ICONS[paperKindKeySchema.catch('contract').parse(key)];
