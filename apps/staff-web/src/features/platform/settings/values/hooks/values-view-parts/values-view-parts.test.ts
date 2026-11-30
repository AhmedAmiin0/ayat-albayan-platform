import { SETTING_DEFAULTS } from '@ab/settings';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  groupKeys,
  groupLabel,
  OWNER_PAGE,
} from '@/features/platform/settings/values/lib/value-groups-view';
import { allRows, groupRows } from '@/features/platform/settings/values/lib/value-rows';
import {
  captionOf,
  customState,
  filterCounts,
  firstDirtyGroupOf,
  groupCounts,
  ownerNoteOf,
  rowsOf,
} from './values-view-parts';

const query = { q: '', filter: undefined, settings: SETTING_DEFAULTS, google: undefined };
const failing = { isError: true, isPending: true };

describe('values view parts', () => {
  it('reports the custom list state only on the custom group, not on all results', () => {
    expect(customState({ group: 'custom', all: false }, failing)).toEqual({
      customFailed: true,
      customLoading: true,
    });
    expect(customState({ group: 'custom', all: true }, failing)).toEqual({
      customFailed: false,
      customLoading: false,
    });
    expect(customState({ group: 'accounts', all: false }, failing).customFailed).toBe(false);
  });

  it('captions all results or the group, and notes only an owned group', () => {
    expect(captionOf({ group: 'accounts', all: true })).toBe(t.settingsValues.all);
    expect(captionOf({ group: 'accounts', all: false })).toBe(groupLabel('accounts'));
    expect(ownerNoteOf({ group: 'google', all: false })).toBe(OWNER_PAGE.google.label);
    expect(ownerNoteOf({ group: 'google', all: true })).toBeUndefined();
    expect(ownerNoteOf({ group: 'accounts', all: false })).toBeUndefined();
  });

  it('reads one group, or every row for all results', () => {
    expect(rowsOf({ group: 'accounts', all: false }, [], query)).toEqual(groupRows('accounts', []));
    expect(rowsOf({ group: 'accounts', all: true }, [], query).length).toBeGreaterThan(
      groupRows('accounts', []).length,
    );
  });

  it('counts each group and each filter', () => {
    expect(groupCounts([]).accounts).toBe(groupRows('accounts', []).length);
    expect(filterCounts([], { ...query, q: 'zz' })).toEqual({
      modified: 0,
      public: allRows([], { ...query, filter: 'public' }).length,
    });
  });

  it('opens the first unsaved row’s group, else stays', () => {
    expect(firstDirtyGroupOf([], 'accounts')).toBe('accounts');
    const [key] = groupKeys('payouts');
    expect(key).toBeDefined();
    expect(firstDirtyGroupOf(key ? [key] : [], 'accounts')).toBe('payouts');
  });
});
