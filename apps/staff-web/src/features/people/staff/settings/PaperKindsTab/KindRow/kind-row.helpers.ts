import { counted } from '@ab/core';
import { paperKindKeySchema, type PaperKindKey, type StaffPaperKind } from '@ab/shared';
import { t, type IconName } from '@ab/web-kit';

const K = t.hr.paperKinds;
const YEAR = 12;

const ICONS: Readonly<Record<PaperKindKey, IconName>> = {
  contract: 'template',
  identity: 'badge',
  ijazah: 'star',
  health_certificate: 'check',
  residence: 'globe',
};

/** One the academy added itself has no key and gets the plain paper. */
export const kindIcon = (kind: StaffPaperKind): IconName =>
  ICONS[paperKindKeySchema.catch('contract').parse(kind.key)];

const dayText = (days: number): string => (days === 0 ? K.lastDay : counted(K.days, days));

export const remindTexts = (kind: StaffPaperKind): string[] => kind.remind_days.map(dayText);

const spanText = (months: number): string =>
  months % YEAR === 0 ? counted(K.keepYears, months / YEAR) : counted(K.keepMonths, months);

/** How long the paper stays after the work ended; none set = never deleted. */
export function keepText({ keep_months }: StaffPaperKind): string {
  const fixed = new Map([
    [null, K.keepNone],
    [0, K.keepZero],
  ]);
  return fixed.get(keep_months) ?? spanText(keep_months ?? 0);
}
