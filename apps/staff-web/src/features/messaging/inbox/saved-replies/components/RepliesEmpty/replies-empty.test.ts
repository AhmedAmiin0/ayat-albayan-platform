import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import type { EmptyState } from './RepliesEmpty.types';
import { emptyText, showsHint } from './replies-empty';

const settled: EmptyState = {
  failed: false,
  loading: false,
  query: '',
  tab: 'mine',
  bySlash: false,
};
const picker = (over: Partial<EmptyState>): EmptyState => ({ ...settled, ...over });
const S = t.savedReplies;

describe('emptyText', () => {
  it('says a failed load first, then loading, then no match', () => {
    expect(emptyText(picker({ failed: true, loading: true }))).toBe(S.loadError);
    expect(emptyText(picker({ loading: true, query: 'x' }))).toBe(t.common.loading);
    expect(emptyText(picker({ query: 'x' }))).toBe(S.noMatch);
  });
  it('names the empty tab, and «/» counts as the shared list', () => {
    expect(emptyText(picker({}))).toBe(S.emptyMine);
    expect(emptyText(picker({ tab: 'shared' }))).toBe(S.emptyShared);
    expect(emptyText(picker({ bySlash: true }))).toBe(S.emptyShared);
  });
});

describe('showsHint', () => {
  it('shows only on a settled, button-opened list', () => {
    expect(showsHint(picker({}))).toBe(true);
    expect(showsHint(picker({ failed: true }))).toBe(false);
    expect(showsHint(picker({ loading: true }))).toBe(false);
    expect(showsHint(picker({ bySlash: true }))).toBe(false);
  });
});
