import type { PlaceWords } from '..';

export const WORDS: PlaceWords = {
  total: { one: '1', two: '2', few: '{n} few', other: '{n} many' },
  later: ', later',
  onRuleOnly: 'rule only',
  packageLeft: 'left {left}, booked {booked}',
  packageShort: 'short {left}, booked {booked}',
  packageNone: 'none',
  packageEarly: 'starts {date}',
  ownerStays: '{name} stays, {name}',
  sharedLimits: 'limits',
  filesSeen: 'files',
  told: 'told',
  notTold: 'not told',
  removeNotTold: 'tell them',
  clashAt: 'busy at {when}',
  clashRest: 'busy at {when}, this one only',
  aloneAt: 'alone at {when}',
  error: { student_clash: 'busy', last_student: 'last' },
};
