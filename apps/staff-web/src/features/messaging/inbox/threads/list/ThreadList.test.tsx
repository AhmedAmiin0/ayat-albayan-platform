import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadList } from './ThreadList';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

// 23:59 local, a message from 23:00: «11:00 PM» until midnight, then the date (the compiled list).
const LATE = new Date(2026, 9, 19, 23, 59);
const AT = new Date(2026, 9, 19, 23, 0).toISOString();
const rows = [thread({ last_message_at: AT }), thread({ phone_e164: '+966501234568', last_message_at: AT })];

describe('ThreadList times at midnight (compiled)', () => {
  beforeEach(() => vi.useFakeTimers({ now: LATE, toFake: ['Date', 'setInterval', 'clearInterval'] }));
  afterEach(() => vi.useRealTimers());

  it('today\'s clock turns into the date after midnight, without a remount', () => {
    renderWithClient(<ThreadList search={{ page: 1 }} threads={rows} onFilter={vi.fn()} />);
    const times = () => [...document.querySelectorAll('li time')].map((el) => el.textContent);
    expect(times()).toEqual(['11:00 م', '11:00 م']);
    act(() => {
      vi.advanceTimersByTime(2 * 60_000);
    });
    expect(times().every((text) => text !== '11:00 م' && text.includes('19'))).toBe(true);
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('one timer for the whole list, not one per row', () => {
    renderWithClient(<ThreadList search={{ page: 1 }} threads={rows} onFilter={vi.fn()} />);
    expect(vi.getTimerCount()).toBe(1);
  });
});

const REF = `t_${'f'.repeat(43)}`;
const FAMILY = { phone_e164: REF, display_name: null, guardian_id: 'g-1', lead_id: null };

function renderList(mode: 'teacher' | 'admin') {
  renderWithClient(
    <InboxModeContext.Provider value={mode}>
      <ThreadList search={{ page: 1 }} threads={[thread(FAMILY)]} onFilter={vi.fn()} />
    </InboxModeContext.Provider>,
  );
}

describe('the chat list for a teacher (docs/71 Part 2: the ref is never shown)', () => {
  it('an unnamed family chat reads «ولي أمر», never its ref', () => {
    renderList('teacher');
    expect(screen.getByRole('link').textContent).toContain(t.inbox.kind.guardian);
    expect(document.body.textContent).not.toContain(REF);
  });

  it('the search box offers names and text only, no number', () => {
    renderList('teacher');
    expect(screen.getByPlaceholderText(t.inbox.searchPlaceholderTeacher)).toBeTruthy();
    expect(screen.queryByPlaceholderText(t.inbox.searchPlaceholder)).toBeNull();
  });

  it('admin and sales keep the number search', () => {
    renderList('admin');
    expect(screen.getByPlaceholderText(t.inbox.searchPlaceholder)).toBeTruthy();
  });
});
