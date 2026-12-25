import type { HrPartState, HrSettingsView } from '@ab/shared';
import { hrPartBuilt, type HrPart } from '@ab/settings';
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

/** A part to come does nothing, whatever its switch was left at. */
const TO_COME = { works: false, on: false, locked: true, words: W.words, note: W.notBuilt };

function builtState(row: HrPartState, settings: HrSettingsView) {
  const missing = missingPart(row, settings);
  const waiting = row.on && !row.live;
  const locked = !row.on && missing !== null;
  const words: SwitchWords = { ...W.words, on: waiting ? W.words.waiting : W.words.on };
  const notes: readonly (readonly [boolean, string])[] = [
    [waiting, says(W.waits, missing)],
    [locked, says(W.needs, missing)],
  ];
  const note = notes.find(([applies]) => applies)?.[1] ?? null;
  return { works: row.live, on: row.on, locked, words, note };
}

/** Its switch as it stands: whether it may be pressed, its word, and what it still waits for. */
export const partState = (row: HrPartState, settings: HrSettingsView) =>
  hrPartBuilt(row.part) ? builtState(row, settings) : TO_COME;
