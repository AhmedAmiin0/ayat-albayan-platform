import { describe, expect, it } from 'vitest';
import {
  showingText,
  viewTotal,
} from '@/features/messaging/contacts/list/ContactsPage/contacts-page.helpers';

describe('the pager line', () => {
  it('a whole view: «عرض 26–30 من 30», the total from the view counts', () => {
    expect(showingText({ page: 1, shown: 5, total: 30 })).toBe('عرض 26–30 من 30');
  });

  it('a search or a filter: the view total would not be the rows found, so none is shown', () => {
    expect(showingText({ page: 0, shown: 3, total: null })).toBe('عرض 1–3');
  });

  it('nothing found: no line beside the empty table', () => {
    expect(showingText({ page: 0, shown: 0, total: 40 })).toBe('');
    expect(showingText({ page: 0, shown: 0, total: null })).toBe('');
  });
});

describe('viewTotal', () => {
  const COUNTS = { all: 40, leads: 30, guardians: 9, unowned: 12 };

  it('the view count when only the view is chosen', () => {
    expect(viewTotal({ view: 'leads' }, COUNTS)).toBe(30);
  });

  it('none once a search, tag, channel, stage, owner or field narrows it', () => {
    expect(viewTotal({ view: 'all', q: 'سلمى' }, COUNTS)).toBeNull();
    expect(viewTotal({ view: 'all', channel: 'instagram' }, COUNTS)).toBeNull();
    expect(viewTotal({ view: 'all', q: undefined }, COUNTS)).toBe(40);
  });

  it('none before the counts arrive', () => {
    expect(viewTotal({ view: 'all' }, undefined)).toBeNull();
  });
});
