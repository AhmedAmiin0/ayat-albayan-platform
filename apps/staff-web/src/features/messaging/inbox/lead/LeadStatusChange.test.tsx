import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { lead } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { LeadStatusChange } from './LeadStatusChange';

const options = () =>
  within(screen.getByRole('combobox', { name: t.leads.changeStatus }))
    .getAllByRole('option')
    .slice(1)
    .map((o) => o.getAttribute('value'));

describe('LeadStatusChange', () => {
  it('offers only the moves the API allows from the current status', () => {
    renderWithClient(<LeadStatusChange lead={lead({ status: 'trial_done' })} onDone={vi.fn()} />);
    expect(options()).toEqual(['converted', 'lost', 'interested_no_slot']);
  });

  it('a converted lead has no move left, so no control shows', () => {
    renderWithClient(<LeadStatusChange lead={lead({ status: 'converted' })} onDone={vi.fn()} />);
    expect(screen.queryByRole('combobox', { name: t.leads.changeStatus })).toBeNull();
    expect(screen.queryByRole('button', { name: t.inbox.applyStatus })).toBeNull();
  });
});
