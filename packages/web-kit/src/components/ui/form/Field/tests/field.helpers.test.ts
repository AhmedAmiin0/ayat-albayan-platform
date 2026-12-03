import { describe, expect, it } from 'vitest';
import { controlOf, describedByOf } from '@ab/web-kit/components/ui/form/Field/field.helpers';

describe('describedByOf', () => {
  it('joins the ids that are present, in order', () => {
    expect(describedByOf(['a-hint', undefined, 'a-error'])).toBe('a-hint a-error');
    expect(describedByOf([false, undefined])).toBe('');
  });
});

describe('controlOf', () => {
  it('wires only the id on a plain, valid, optional field', () => {
    expect(controlOf({ id: 'x', describedBy: '' })).toEqual({ id: 'x' });
  });

  it('adds describedby, invalid and required when they apply', () => {
    expect(controlOf({ id: 'x', describedBy: 'x-error', error: 'bad', required: true })).toEqual({
      id: 'x',
      'aria-describedby': 'x-error',
      'aria-invalid': true,
      'aria-required': true,
    });
  });
});
