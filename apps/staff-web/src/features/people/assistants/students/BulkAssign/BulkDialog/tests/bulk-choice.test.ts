import { describe, expect, it } from 'vitest';
import {
  REMOVE_CHOICE,
  bulkPayload,
  choiceKind,
} from '@/features/people/assistants/students/BulkAssign/BulkDialog/bulk-choice';

describe('bulk assign choice', () => {
  it('nothing is picked at first, so apply stays off', () => {
    expect(choiceKind('')).toBe('none');
  });

  it('the explicit remove option asks first; an assistant applies at once', () => {
    expect(choiceKind(REMOVE_CHOICE)).toBe('remove');
    expect(choiceKind('a1')).toBe('assign');
  });

  it('a removal sends null and drops the date', () => {
    expect(bulkPayload({ ids: ['s1', 's2'], choice: REMOVE_CHOICE, day: '2026-09-01' })).toEqual({
      studentIds: ['s1', 's2'],
      assistantId: null,
    });
  });

  it('an assignment keeps the picked assistant and an optional date', () => {
    expect(bulkPayload({ ids: ['s1'], choice: 'a1', day: '' })).toEqual({
      studentIds: ['s1'],
      assistantId: 'a1',
    });
    const body = bulkPayload({ ids: ['s1'], choice: 'a1', day: '2026-09-20' });
    expect(body.broughtAt?.startsWith('2026-09-20')).toBe(true);
  });
});
