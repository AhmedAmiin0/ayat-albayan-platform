import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { assistantRows, mountBulk, pickOf } from './bulk-harness';

const api = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn() }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiFetch: api.fetch,
  apiSend: api.send,
}));

const B = t.assistants.brought;

beforeEach(() => {
  api.send.mockReset();
  api.send.mockResolvedValue({ changed: 1 });
  api.fetch.mockReset();
  api.fetch.mockResolvedValue(assistantRows());
});

describe('BulkAssign in the students head', () => {
  it('shows nothing until students are ticked, and nothing without permission', () => {
    expect(mountBulk(pickOf([])).container.textContent).toBe('');
    expect(mountBulk(pickOf(['s1'], false)).container.textContent).toBe('');
  });

  it('assigns every ticked student in one request, clears the ticks and reports the count', async () => {
    const pick = pickOf(['s1', 's2']);
    const onDone = vi.fn();
    api.send.mockResolvedValue({ changed: 2 });
    mountBulk(pick, onDone);
    fireEvent.click(screen.getByRole('button', { name: B.bulk.replace('{count}', '2') }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(await within(dialog).findByLabelText(B.select), { target: { value: 'a1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: B.bulkApply }));
    await vi.waitFor(() =>
      expect(api.send).toHaveBeenCalledWith('POST', '/assistant-pay/brought-by', {
        studentIds: ['s1', 's2'],
        assistantId: 'a1',
      }),
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(B.bulkDone.replace('{count}', '2')));
    expect(pick.clear).toHaveBeenCalled();
  });
});
