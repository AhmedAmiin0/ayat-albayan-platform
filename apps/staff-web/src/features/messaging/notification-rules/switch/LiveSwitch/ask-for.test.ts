import { describe, expect, it } from 'vitest';
import { askFor } from './ask-for';

describe('askFor', () => {
  it('asks for the typed confirmation before an essential rule goes off', () => {
    expect(askFor({ audience: 'guardian', essential: true }, false)).toBe('essential-off');
    expect(askFor({ audience: 'staff', essential: true }, false)).toBe('essential-off');
  });

  it('says whom a family rule reaches before it goes on', () => {
    expect(askFor({ audience: 'guardian', essential: false }, true)).toBe('family-on');
    expect(askFor({ audience: 'lead', essential: true }, true)).toBe('family-on');
  });

  it('asks plainly before a family rule goes off', () => {
    expect(askFor({ audience: 'lead', essential: false }, false)).toBe('family-off');
  });

  it('asks nothing for a staff rule that is not essential', () => {
    expect(askFor({ audience: 'staff', essential: false }, true)).toBeNull();
    expect(askFor({ audience: 'staff', essential: true }, true)).toBeNull();
  });
});
