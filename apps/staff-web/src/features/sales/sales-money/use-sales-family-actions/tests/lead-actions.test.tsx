import { fireEvent, render, screen } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { thread, THREAD_LEAD_ID } from '@/features/messaging/inbox/testing/inbox-fixture';
import { leadActions } from '@/features/sales/sales-money/use-sales-family-actions/lead-actions';
import { fakeState } from './family-state.fixture';

describe('leadActions', () => {
  it('a lead with the link right offers linking it to a family', () => {
    const state = fakeState();
    const { items } = leadActions({ thread: thread(), compact: false, mayLink: true, state });
    render(<>{items}</>);
    fireEvent.click(screen.getByRole('button', { name: t.inbox.linkFamily.action }));
    expect(state.setLinkingFamily).toHaveBeenCalledWith(THREAD_LEAD_ID);
  });

  it('no link item without the right', () => {
    const input = { thread: thread(), compact: false, mayLink: false, state: fakeState() };
    expect(leadActions(input).items).toEqual([]);
  });

  it('a family chat is no lead: no register button and no link', () => {
    const family = thread({ lead_id: null, guardian_id: THREAD_LEAD_ID });
    const actions = leadActions({
      thread: family,
      compact: false,
      mayLink: true,
      state: fakeState(),
    });
    expect(actions.primary).toBeNull();
    expect(actions.items).toEqual([]);
  });
});
