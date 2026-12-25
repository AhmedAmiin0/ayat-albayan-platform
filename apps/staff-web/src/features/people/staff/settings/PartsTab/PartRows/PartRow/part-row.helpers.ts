import type { HrPartState, HrSettingsView } from '@ab/shared';
import type { HrPart } from '@ab/settings';
import { t, type IconName, type SwitchWords } from '@ab/web-kit';
import type { HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';

const W = t.hr.settingsPage;
const NAMES = t.hr.parts;

export const LINK =
  'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-lapis hover:underline';

export const PART_ICON: Readonly<Record<HrPart, IconName>> = {
  staff_file: 'template',
  leave_requests: 'calendar',
  pay_run: 'wallet',
  leave_lessons: 'clock',
  adjustments: 'receipt',
};

/** The tab «its settings» opens; a part whose own page is not built yet has none. */
export const PART_TAB: Readonly<Partial<Record<HrPart, HrTab>>> = { staff_file: 'papers' };

/** The part this one is built on, while that one is switched off. */
const missingPart = (row: HrPartState, settings: HrSettingsView): HrPart | null =>
  settings.parts.find(({ part, on }) => part === row.needs && !on)?.part ?? null;

const says = (sentence: string, part: HrPart | null) =>
  sentence.replace('{part}', NAMES[part ?? 'module'].name);

/** Its switch as it stands: whether it may be pressed, its word, and what it still waits for. */
export function partState(row: HrPartState, settings: HrSettingsView) {
  const missing = missingPart(row, settings);
  const waiting = row.on && !row.live;
  const locked = !row.on && missing !== null;
  const words: SwitchWords = { ...W.words, on: waiting ? W.words.waiting : W.words.on };
  const notes: readonly (readonly [boolean, string])[] = [
    [waiting, says(W.waits, missing)],
    [locked, says(W.needs, missing)],
  ];
  return { locked, words, note: notes.find(([applies]) => applies)?.[1] ?? null };
}
