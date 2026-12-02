import { describe, expect, it } from 'vitest';
import { studentLabelSchema } from '../student-views.schemas';

describe('studentLabelSchema', () => {
  it('keeps the id, code and name of a student ref and drops its status', () => {
    const row = { id: 's1', code: 'AB-0001', name: 'Salma', status: 'active' };
    expect(studentLabelSchema.parse(row)).toEqual({ id: 's1', code: 'AB-0001', name: 'Salma' });
  });

  it('accepts a student without a code', () => {
    expect(studentLabelSchema.parse({ id: 's2', code: null, name: 'Omar' }).code).toBeNull();
  });

  it('rejects a label without a name', () => {
    expect(studentLabelSchema.safeParse({ id: 's3', code: null }).success).toBe(false);
  });
});
