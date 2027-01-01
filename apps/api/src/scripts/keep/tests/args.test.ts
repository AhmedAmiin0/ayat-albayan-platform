import { describe, expect, it } from 'vitest';
import { parseKeepArgs, reasonOf } from '@/scripts/keep/index';

const refusalOf = (argv: string[]): string => {
  try {
    return parseKeepArgs(argv);
  } catch (e) {
    return reasonOf(e);
  }
};

describe('parseKeepArgs', () => {
  it('takes record or compare, alone', () => {
    expect([parseKeepArgs(['record']), parseKeepArgs(['compare'])]).toEqual(['record', 'compare']);
  });

  it.each([[[]], [['Record']], [['record', 'compare']], [['record', '--all']]])(
    'refuses %j and says what it takes',
    (argv) => {
      expect(refusalOf(argv)).toBe('say one of: record, compare');
    },
  );
});
