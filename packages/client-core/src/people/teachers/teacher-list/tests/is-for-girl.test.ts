import { describe, expect, it } from 'vitest';
import { askedOnceMore, isForGirl, isListEmpty } from '../teachers-for-all';

const ANYBODY = [{}];

describe('a child on file comes without its gender (R-OPEN)', () => {
  it('its empty list is compared with the list for anybody', () => {
    expect(askedOnceMore([{ id: 's-1' }], [])).toEqual(ANYBODY);
    expect(askedOnceMore([{ gender: 'male' }, { id: 's-1' }], [])).toEqual(ANYBODY);
  });

  it('asks nothing more for a known girl, a list with teachers, or before the answer', () => {
    expect(askedOnceMore([{ gender: 'female' }], [])).toEqual([]);
    expect(askedOnceMore([{ id: 's-1' }], [{ id: 't-1' }])).toEqual([]);
    expect(askedOnceMore([{ id: 's-1' }], undefined)).toEqual([]);
  });

  it('says that nobody is there only once the second answer tells why', () => {
    expect(isListEmpty([], { isPending: false })).toBe(true);
    expect(isListEmpty([], { isPending: true })).toBe(false);
    expect(isListEmpty([{ id: 't-1' }], { isPending: false })).toBe(false);
    expect(isListEmpty(undefined, { isPending: false })).toBe(false);
  });

  it('teachers for anybody but none for this child: only a girl is left without', () => {
    expect(isForGirl([{ id: 's-1' }], [{ id: 't-1' }])).toBe(true);
    expect(isForGirl([{ id: 's-1' }], [])).toBe(false);
    expect(isForGirl([{ id: 's-1' }])).toBe(false);
    expect(isForGirl([{ gender: 'male' }, { gender: 'female' }])).toBe(true);
  });
});
