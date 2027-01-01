import { describe, expect, it } from 'vitest';
import { askedOnceMore, isLeftOut, isListEmpty } from '../teachers-for-all';

const ANYBODY = [{}];

describe('an empty list does not say whether the rule is on (R-OPEN)', () => {
  it('it is compared with the list for anybody', () => {
    expect(askedOnceMore({ data: [] })).toEqual(ANYBODY);
    expect(askedOnceMore({ data: [], asked: 'male' })).toEqual(ANYBODY);
  });

  it('asks nothing more over teachers, before the answer, or where a woman was wished for', () => {
    expect(askedOnceMore({ data: [{ gender: 'male' }] })).toEqual([]);
    expect(askedOnceMore({ data: undefined })).toEqual([]);
    expect(askedOnceMore({ data: [], asked: 'female' })).toEqual([]);
  });

  it('says that nobody is there only once the second answer tells why', () => {
    expect(isListEmpty([], [])).toBe(true);
    expect(isListEmpty([], undefined)).toBe(false);
    expect(isListEmpty([{ id: 't-1' }], [])).toBe(false);
    expect(isListEmpty(undefined, [])).toBe(false);
  });

  it('teachers for anybody but none for this child: the rule left them out', () => {
    expect(isLeftOut([{ id: 't-1' }])).toBe(true);
    expect([isLeftOut([]), isLeftOut()]).toEqual([false, false]);
  });
});
