import { PostgrestError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { pgError } from '@/common/db/errors';
import { must, orEmpty, readFailed } from './source-reads';

const failed = { data: null, error: { message: 'boom' } };

describe('must', () => {
  it('returns the row it found', () => {
    expect(must({ data: { n: 1 }, error: null }, 'lesson')).toEqual({ n: 1 });
  });

  it('throws on a failed read', () => {
    expect(() => must(failed, 'lesson')).toThrow('lesson read failed: boom');
  });

  it('throws when the row is missing', () => {
    expect(() => must({ data: null, error: null }, 'lesson')).toThrow('lesson not found');
  });
});

describe('orEmpty', () => {
  it('returns the row it found', () => {
    expect(orEmpty({ data: { n: 4 }, error: null }, { n: null }, 'slot')).toEqual({ n: 4 });
  });

  it('stands in the empty row for a missing one', () => {
    expect(orEmpty({ data: null, error: null }, { n: null }, 'slot')).toEqual({ n: null });
  });

  it('still throws on a failed read', () => {
    expect(() => orEmpty(failed, { n: null }, 'slot')).toThrow('slot read failed: boom');
  });
});

describe('readFailed', () => {
  const pg = (code: string) => new PostgrestError({ code, message: 'boom', details: '', hint: '' });

  it('names the failed read with the database text', () => {
    expect(pgError(pg('XX000'), readFailed('report read')).message).toBe('report read failed: boom');
  });

  it('leaves the shared answer for a known code', () => {
    expect(pgError(pg('23505'), readFailed('report read')).message).not.toContain('report read');
  });
});
