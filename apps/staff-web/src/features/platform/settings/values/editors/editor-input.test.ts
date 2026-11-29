import { describe, expect, it } from 'vitest';
import { editorAria, numberSwitch, phonePreview, typedAmount } from './editor-input';

const ids = { label: 'l', editor: 'e', bounds: 'b', error: 'x' };
const count = { type: 'int', nullable: true } as const;
const list = { type: 'int_list' } as const;

describe('editor input helpers', () => {
  it('links the error line and flags the box only when there is an error', () => {
    const ok = editorAria({ settingKey: 'fx_fresh_hours', ids, error: undefined });
    const bad = editorAria({ settingKey: 'fx_fresh_hours', ids, error: 'bad', extra: 'p' });
    expect(ok['aria-invalid']).toBeUndefined();
    expect(bad['aria-invalid']).toBe(true);
    expect(bad['aria-describedby']).toMatch(/p x$/);
  });

  it('previews a phone only in its E.164 form, never for plain text', () => {
    expect(phonePreview('anything', false)).toBeNull();
    expect(phonePreview('not a phone', true)).toBeNull();
  });

  it('an OFF-able count is on only with its switch', () => {
    expect(numberSwitch(count, { fieldOn: false }, 'field')).toEqual({ nullable: true, on: false });
    expect(numberSwitch(count, { fieldOn: true }, 'field').on).toBe(true);
    expect(numberSwitch(list, {}, 'field')).toEqual({ nullable: false, on: true });
  });

  it('reads the typed count of an int, none for an empty box or a list', () => {
    expect(typedAmount(count, { field: ' 3 ' }, 'field')).toBe(3);
    expect(typedAmount(count, { field: '' }, 'field')).toBeUndefined();
    expect(typedAmount(list, { field: '3' }, 'field')).toBeUndefined();
  });
});
