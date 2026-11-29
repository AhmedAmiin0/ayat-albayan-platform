import { describe, expect, it } from 'vitest';
import { controlProps } from './control-props';

describe('controlProps', () => {
  it('gives a bare control only its id', () => {
    expect(controlProps('f')).toEqual({ id: 'f' });
  });

  it('points at the hint', () => {
    expect(controlProps('f', 'hint')).toEqual({ id: 'f', 'aria-describedby': 'f-hint' });
  });

  it('points at the hint and the error and marks the control invalid', () => {
    expect(controlProps('f', 'hint', 'bad')).toEqual({
      id: 'f',
      'aria-describedby': 'f-hint f-error',
      'aria-invalid': true,
    });
  });

  it('an error without a hint points at the error alone', () => {
    expect(controlProps('f', '', 'bad')).toEqual({
      id: 'f',
      'aria-describedby': 'f-error',
      'aria-invalid': true,
    });
  });
});
