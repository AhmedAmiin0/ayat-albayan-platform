import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { tabTitle, useTabTitle } from '@/components/shell/nav/tab-title';

beforeEach(() => {
  document.title = t.app.name;
});

describe('useTabTitle', () => {
  it('writes the page title and follows a new page and a new count', () => {
    const { rerender } = renderHook(({ page, unread }) => useTabTitle(page, unread), {
      initialProps: { page: t.nav.students, unread: 0 },
    });
    expect(document.title).toBe(tabTitle(t.nav.students));
    rerender({ page: t.nav.inbox, unread: 4 });
    expect(document.title).toBe(tabTitle(t.nav.inbox, 4));
  });

  it('restores the academy name on unmount', () => {
    const { unmount } = renderHook(() => useTabTitle(t.nav.teachers));
    unmount();
    expect(document.title).toBe(t.app.name);
  });
});
