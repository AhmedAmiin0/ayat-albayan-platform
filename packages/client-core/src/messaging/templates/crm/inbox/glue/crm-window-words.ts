import { counted } from '@ab/core';
import type { CrmWindowLeft, CrmWindowWords } from './crm-inbox-words.types';

/** The whole sentence while the 24 h reply window is open, hours and minutes in their count form. */
export const crmWindowOpenText = (words: CrmWindowWords, left: CrmWindowLeft): string =>
  words.open
    .replace('{hours}', counted(words.hours, left.hoursLeft))
    .replace('{minutes}', counted(words.minutes, left.minutesLeft));

const leftUnit = (words: CrmWindowWords, left: CrmWindowLeft): string =>
  left.hoursLeft > 0
    ? counted(words.hours, left.hoursLeft)
    : counted(words.minutes, left.minutesLeft);

/** The short chip: the hours left to reply, or the minutes in the last hour, in count form. */
export const crmWindowChipText = (words: CrmWindowWords, left: CrmWindowLeft): string =>
  words.chip.replace('{hours}', leftUnit(words, left));
