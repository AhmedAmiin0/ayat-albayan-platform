import { describe, expect, it } from 'vitest';
import { conflictSchema, messageBodySchema, saveOutcomeSchema } from './save-answer.schemas';

const CONFLICT = {
  code: 'conflict',
  key: 'fx_fresh_hours',
  current: null,
  version: 2,
  updatedAt: null,
  updatedByName: null,
};

describe('save result schemas', () => {
  it('a conflict needs the current value, even when it is null', () => {
    expect(conflictSchema.safeParse(CONFLICT).success).toBe(true);
    const { current: _current, ...withoutCurrent } = CONFLICT;
    expect(conflictSchema.safeParse(withoutCurrent).success).toBe(false);
  });

  it('a message is a non-blank string or a non-empty list', () => {
    expect(messageBodySchema.safeParse({ message: '  ' }).success).toBe(false);
    expect(messageBodySchema.safeParse({ message: [] }).success).toBe(false);
    expect(messageBodySchema.safeParse({ message: ['a'] }).success).toBe(true);
  });

  it('an outcome lists strings only', () => {
    expect(saveOutcomeSchema.safeParse({ saved: [1], moved: [] }).success).toBe(false);
  });
});
