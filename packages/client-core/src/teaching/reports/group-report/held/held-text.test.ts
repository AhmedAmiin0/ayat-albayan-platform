import { describe, expect, it } from 'vitest';
import { heldText, newerCopy, sameBody } from './held-text';
import { reportDraftSchema } from '@ab/shared';

const calm = { newer: 'none', final: false, tried: false, changed: false, unsent: false } as const;

describe('heldText: whether the server lacks what the form holds', () => {
  it.each([
    ['nothing typed', {}, false],
    ['typed, its save still to come', { changed: true }, false],
    ['typed and not saved', { changed: true, unsent: true }, true],
    ['a save failed, then the text went back to the saved one', { unsent: true }, false],
    ['refused for good', { final: true }, true],
    ['refused, yet the server has the very same text', { final: true, newer: 'same' }, false],
    ['another device sent it while nobody typed here', { newer: 'other' }, false],
    ['another device sent it while somebody typed here', { newer: 'other', changed: true }, true],
    [
      'a send without an answer, then another text on the server',
      { newer: 'other', tried: true },
      true,
    ],
    ['a send without an answer and nothing read since', { tried: true }, false],
  ] as const)('%s', (_why, over, held) => {
    expect(heldText({ ...calm, ...over })).toBe(held);
  });
});

describe('newerCopy: what the last read says of the open form', () => {
  const at = (version: number) => ({ version });
  it('none while the form is as new, then the same text or another', () => {
    expect(newerCopy(at(1), at(1), () => false)).toBe('none');
    expect(newerCopy(at(2), at(1), () => false)).toBe('none');
    expect(newerCopy(at(1), at(2), () => true)).toBe('same');
    expect(newerCopy(at(1), at(2), () => false)).toBe('other');
  });
});

describe('sameBody', () => {
  it('compares what the server would keep, not the spaces around it', () => {
    expect(sameBody(reportDraftSchema, { notes: ' a ' }, { notes: 'a' })).toBe(true);
    expect(sameBody(reportDraftSchema, { notes: 'a' }, { notes: 'b' })).toBe(false);
  });

  it('a body the schema refuses is compared as it stands', () => {
    const bad = { attendance: 'nowhere' };
    expect(sameBody(reportDraftSchema, bad, { ...bad })).toBe(true);
    expect(sameBody(reportDraftSchema, bad, { attendance: 'elsewhere' })).toBe(false);
  });
});
