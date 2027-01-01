import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { studentListState } from './list-state';

describe('studentListState (UX-R2-21)', () => {
  it('says loading while the first read runs', () => {
    expect(studentListState({ data: undefined, isError: false })).toEqual({
      failed: false,
      emptyText: t.common.loading,
    });
  });

  it('fails with no empty line when the read failed and nothing is shown', () => {
    expect(studentListState({ data: undefined, isError: true })).toEqual({
      failed: true,
      emptyText: '',
    });
  });

  it('says loading over the empty answer of the list before', () => {
    const list = { data: { items: [] }, isError: false, isPlaceholderData: true };
    expect(studentListState(list).emptyText).toBe(t.common.loading);
  });

  it('keeps the rows and says not found when a refetch fails after data', () => {
    expect(studentListState({ data: { items: [] }, isError: true })).toEqual({
      failed: false,
      emptyText: t.common.notFound,
    });
  });

  it('an empty answer can have its own words; a failure and a first read keep theirs', () => {
    const nobody = t.genderRule.noneWaiting;
    const words = [
      { data: { items: [] }, isError: false },
      { data: undefined, isError: true },
      { data: undefined, isError: false },
    ].map((list) => studentListState(list, nobody).emptyText);
    expect(words).toEqual([nobody, '', t.common.loading]);
  });
});
