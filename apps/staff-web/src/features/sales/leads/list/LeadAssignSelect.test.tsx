import { leadListItem } from '@ab/shared/testing';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';
import { LeadAssignSelect } from './LeadAssignSelect';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LEAD = leadListItem({ id: 'l1', name: 'سهيلة', assigned_to: null });

describe('LeadAssignSelect', () => {
  it('a refused assignment says so beside the select, not only by its colour', async () => {
    mockApi.onRead(() => [{ id: 'p1', name: 'مريم' }]);
    mockApi.onWrite(() => Promise.reject(new Error('offline')));
    renderWithClient(<LeadAssignSelect lead={LEAD} />);
    const label = t.sales.assign.rowLabel.replace('{name}', 'سهيلة');
    const select = screen.getByRole('combobox', { name: label });
    await screen.findByRole('option', { name: 'مريم' });
    fireEvent.change(select, { target: { value: 'p1' } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(t.sales.assign.failed);
    expect(select.getAttribute('aria-describedby')).toBe(alert.id);
  });
});
