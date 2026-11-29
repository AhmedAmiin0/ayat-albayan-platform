import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { checked } from '@/features/messaging/templates/lines/template-lines-fixture';
import { t } from '@ab/web-kit';
import { linesCheckQuery } from '@/features/messaging/messaging/api';
import { LinesCard } from '@/features/messaging/messaging/lines/LinesCard/LinesCard';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.templates.settings.lines;

afterEach(() => apiSend.mockReset());

// The template blocks read each line's formatted number from LinesCard's last good check.
describe('LinesCard shares its answer', () => {
  it('a good check lands in the shared lines-check cache; a failed one leaves it as it was', async () => {
    const views = [checked('notifications', '+1 555-000-1111'), checked('chat', null)];
    apiSend.mockResolvedValueOnce(views).mockRejectedValueOnce(new Error('boom'));
    const client = renderWithClient(<LinesCard />);
    expect(client.getQueryData(linesCheckQuery.queryKey)).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: s.check }));
    await waitFor(() => expect(client.getQueryData(linesCheckQuery.queryKey)).toEqual(views));
    fireEvent.click(screen.getByRole('button', { name: s.check }));
    expect((await screen.findByRole('status')).textContent).toContain(s.checkFailed);
    expect(client.getQueryData(linesCheckQuery.queryKey)).toEqual(views);
  });
});
