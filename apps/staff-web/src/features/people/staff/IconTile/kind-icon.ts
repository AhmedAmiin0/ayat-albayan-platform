import { paperKindKeySchema, type PaperKindKey, type PaperKindRef } from '@ab/shared';
import type { IconName } from '@ab/web-kit';

/** Never an icon that StatePill or PapersChip uses: there the shape says how a paper stands. */
const ICONS: Readonly<Record<PaperKindKey, IconName>> = {
  contract: 'template',
  identity: 'badge',
  ijazah: 'star',
  health_certificate: 'template',
  residence: 'globe',
};

/** One the academy added itself has no key and gets the plain paper. */
export const kindIcon = ({ key }: Pick<PaperKindRef, 'key'>): IconName =>
  ICONS[paperKindKeySchema.catch('contract').parse(key)];
