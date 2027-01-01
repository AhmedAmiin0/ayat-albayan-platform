import type { PlaceWords } from '..';

export const WORDS: PlaceWords = {
  total: { one: '1', two: '2', few: '{n} few', other: '{n} many' },
  later: ', later',
  packageLeft: 'left {left} of {total}',
  packageShort: 'short {left} of {total}',
  packageNone: 'none',
  told: 'told',
  notTold: 'not told',
  removeNotTold: 'tell them',
  clashAt: 'busy at {when}',
  error: { student_clash: 'busy', last_student: 'last' },
};
