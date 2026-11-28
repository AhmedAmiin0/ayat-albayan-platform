import { describe, expect, it } from 'vitest';
import { initialCreateForm } from './create-form';
import { keptLink } from './kept-link';

const linked = { kind: 'student' as const, id: 's1', name: 'طالب', code: 'AB-0001' };

describe('keptLink', () => {
  it('keeps the picked record while the role still links its kind', () => {
    expect(keptLink(initialCreateForm({ role: 'student', linked }), 'student')).toEqual(linked);
  });

  it('drops the record when the role changes to another kind or none is picked', () => {
    expect(keptLink(initialCreateForm({ role: 'student', linked }), 'teacher')).toBeNull();
    expect(keptLink(initialCreateForm(), 'student')).toBeNull();
  });
});
