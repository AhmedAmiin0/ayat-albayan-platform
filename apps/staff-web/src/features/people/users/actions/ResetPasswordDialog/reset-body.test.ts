import { describe, expect, it } from 'vitest';
import { resetBody } from './reset-body';

describe('resetBody', () => {
  it('sends the typed password only when one is set', () => {
    expect(resetBody('set', 'secret-1')).toEqual({ credential: 'set', password: 'secret-1' });
    expect(resetBody('generate', 'ignored')).toEqual({ credential: 'generate' });
  });
});
