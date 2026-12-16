import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadList } from './ThreadList';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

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
    expect(screen.getByPlaceholderText(t.inbox.teacherSearchPlaceholder)).toBeTruthy();
    expect(screen.queryByPlaceholderText(t.inbox.searchPlaceholder)).toBeNull();
  });

  it('admin and sales keep the number search', () => {
    renderList('admin');
    expect(screen.getByPlaceholderText(t.inbox.searchPlaceholder)).toBeTruthy();
  });
});
