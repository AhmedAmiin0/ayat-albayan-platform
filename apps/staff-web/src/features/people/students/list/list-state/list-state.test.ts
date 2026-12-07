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

  it('keeps the rows and says not found when a refetch fails after data', () => {
    expect(studentListState({ data: { items: [] }, isError: true })).toEqual({
      failed: false,
      emptyText: t.common.notFound,
    });
  });
});
