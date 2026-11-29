import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';
import { broughtPick, broughtSummary } from './brought-pick';

const B = t.assistants.brought;
const SAMI = { id: 'a1', name: 'مساعد تجريبي' };

describe('broughtPick', () => {
  it('shows the saved assistant until another is picked; nothing changed yet', () => {
    expect(broughtPick(SAMI, null, '')).toEqual({ value: 'a1', changed: false });
    expect(broughtPick(null, null, '')).toEqual({ value: '', changed: false });
  });

  it('a new pick, a cleared pick or a new day on a saved assistant can be saved', () => {
    expect(broughtPick(SAMI, 'a2', '')).toEqual({ value: 'a2', changed: true });
    expect(broughtPick(SAMI, '', '')).toEqual({ value: '', changed: true });
    expect(broughtPick(SAMI, null, '2026-10-01')).toEqual({ value: 'a1', changed: true });
  });

  it('a day alone without any assistant saved is no change', () => {
    expect(broughtPick(null, null, '2026-10-01')).toEqual({ value: '', changed: false });
  });
});

describe('broughtSummary', () => {
  it('the name and the date it was set', () => {
    expect(broughtSummary({ assistant: SAMI, brought_at: '2026-10-01T09:00:00Z' })).toEqual({
      name: 'مساعد تجريبي',
      since: B.since.replace('{date}', formatDate('2026-10-01T09:00:00Z')),
    });
  });

  it('no date shows only the name; no assistant says none', () => {
    expect(broughtSummary({ assistant: SAMI, brought_at: null }).since).toBeNull();
    expect(broughtSummary({ assistant: null, brought_at: null })).toEqual({
      name: B.none,
      since: null,
    });
  });
});
