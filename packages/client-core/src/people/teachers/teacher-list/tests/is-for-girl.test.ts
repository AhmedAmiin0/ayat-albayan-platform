import { describe, expect, it } from 'vitest';
import { askedOnceMore, isForGirl, isListEmpty } from '../teachers-for-all';

const ANYBODY = [{}];

describe('a child on file comes without its gender (R-OPEN)', () => {
  it('its empty list is compared with the list for anybody', () => {
    expect(askedOnceMore([{ id: 's-1' }], { data: [] })).toEqual(ANYBODY);
    expect(askedOnceMore([{ gender: 'male' }, { id: 's-1' }], { data: [] })).toEqual(ANYBODY);
  });

  it('asks nothing more for a known girl, a list with teachers, or before the answer', () => {
    expect(askedOnceMore([{ gender: 'female' }], { data: [] })).toEqual([]);
    expect(askedOnceMore([{ id: 's-1' }], { data: [{ gender: 'male' }] })).toEqual([]);
    expect(askedOnceMore([{ id: 's-1' }], { data: undefined })).toEqual([]);
    expect(askedOnceMore([{ id: 's-1' }], { data: [], asked: 'female' })).toEqual([]);
  });

  it('says that nobody is there only once the second answer tells why', () => {
    expect(isListEmpty([], [])).toBe(true);
    expect(isListEmpty([], undefined)).toBe(false);
    expect(isListEmpty([{ id: 't-1' }], [])).toBe(false);
    expect(isListEmpty(undefined, [])).toBe(false);
  });

  it('teachers for anybody but none for this child: only a girl is left without', () => {
    expect(isForGirl([{ id: 's-1' }], [{ id: 't-1' }])).toBe(true);
    expect(isForGirl([{ id: 's-1' }], [])).toBe(false);
    expect(isForGirl([{ id: 's-1' }])).toBe(false);
    expect(isForGirl([{ gender: 'male' }, { gender: 'female' }])).toBe(true);
  });
});
