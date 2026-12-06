import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { tabTitle } from '@/components/shell/nav/tab-title';

describe('tabTitle (docs/65 UX-9, T-UX-4)', () => {
  it('names the page before the academy, so each open tab says which page it is', () => {
    expect(tabTitle(t.nav.students)).toBe(`${t.nav.students} · ${t.app.name}`);
  });

  it('puts the unread count first while there is something unread', () => {
    expect(tabTitle(t.nav.inbox, 12)).toBe(`(12) ${t.nav.inbox} · ${t.app.name}`);
    expect(tabTitle(t.nav.inbox, 0)).toBe(`${t.nav.inbox} · ${t.app.name}`);
  });

  it('never repeats the academy name, and an empty page title is the academy alone', () => {
    expect(tabTitle(t.app.name)).toBe(t.app.name);
    expect(tabTitle('')).toBe(t.app.name);
    expect(tabTitle('', 3)).toBe(`(3) ${t.app.name}`);
  });
});
