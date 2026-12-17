import { describe, expect, it } from 'vitest';
import { mergeEntries } from '@/modules/teaching/student-channels/media-tabs/media-merge';
import { at, messageAt, resourceAt } from './media.builder';

describe('one saved media page from the chat and the lesson resources', () => {
  it('newest first across both sources, cut at the page size, the cursor at the last kept', () => {
    const page = mergeEntries({
      messages: [messageAt('m3', 30), messageAt('m1', 10)],
      resources: [resourceAt('r2', 20), resourceAt('r0', 5)],
      limit: 3,
    });
    expect(page.entries.map((e) => e.row.id)).toEqual(['m3', 'r2', 'm1']);
    expect(page.nextBefore).toEqual({ at: messageAt('m1', 10).created_at, id: 'm1' });
  });

  it('everything fits: no next page', () => {
    const page = mergeEntries({ messages: [messageAt('m1', 10)], resources: [], limit: 3 });
    expect([page.entries.length, page.nextBefore]).toEqual([1, null]);
  });

  it('compares to the microsecond, not the millisecond', () => {
    const a = { ...messageAt('a', 1), created_at: '2026-12-16T10:00:00.000100+00:00' };
    const b = { ...messageAt('b', 1), created_at: '2026-12-16T10:00:00.000900+00:00' };
    const page = mergeEntries({ messages: [a], resources: [], limit: 5 });
    const both = mergeEntries({ messages: [a, b], resources: [], limit: 1 });
    expect(page.entries).toHaveLength(1);
    expect([both.entries[0]?.row.id, both.nextBefore]).toEqual(['b', { at: b.created_at, id: 'b' }]);
  });

  it('rows of one instant are ordered by id, the cursor carries the id of the edge', () => {
    const page = mergeEntries({
      messages: [messageAt('m2', 10), messageAt('m1', 10)],
      resources: [resourceAt('r9', 10)],
      limit: 2,
    });
    expect(page.entries.map((e) => e.row.id)).toEqual(['r9', 'm2']);
    expect(page.nextBefore).toEqual({ at: at(10), id: 'm2' });
  });

  it('empty sources: an empty last page', () => {
    expect(mergeEntries({ messages: [], resources: [], limit: 30 })).toEqual({
      entries: [],
      nextBefore: null,
    });
  });
});
