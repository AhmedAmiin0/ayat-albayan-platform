import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import {
  assistantRows,
  mountBulk,
  pickOf,
} from '@/features/people/assistants/students/BulkAssign/tests/bulk-harness';

const api = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn() }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiFetch: api.fetch,
  apiSend: api.send,
}));
const sentBodies = () => api.send.mock.calls.map(([, , body]: unknown[]) => body);

const B = t.assistants.brought;

beforeEach(() => {
  api.send.mockReset();
  api.send.mockResolvedValue({ changed: 1 });
  api.fetch.mockReset();
  api.fetch.mockResolvedValue(assistantRows());
});

const openDialog = async () => {
  fireEvent.click(screen.getByRole('button', { name: B.bulk.replace('{count}', '3') }));
  return screen.findByRole('dialog');
};

describe('BulkDialog: nothing is applied until a choice is made (UX-R2-2)', () => {
  it('starts on the placeholder with apply disabled', async () => {
    mountBulk(pickOf(['s1', 's2', 's3']));
    const dialog = await openDialog();
    const select = await within(dialog).findByLabelText<HTMLSelectElement>(B.select);
    expect(select.value).toBe('');
    expect(within(dialog).getByRole('option', { name: B.pickPrompt })).toBeTruthy();
    const apply = within(dialog).getByRole<HTMLButtonElement>('button', { name: B.bulkApply });
    expect(apply.disabled).toBe(true);
    fireEvent.click(apply);
    expect(sentBodies()).toHaveLength(0);
  });

  it('removing asks with the count first; cancel sends nothing', async () => {
    mountBulk(pickOf(['s1', 's2', 's3']));
    const dialog = await openDialog();
    fireEvent.change(await within(dialog).findByLabelText(B.select), {
      target: { value: '__remove' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: B.bulkApply }));
    const confirm = await screen.findByRole('dialog', { name: B.removeTitle });
    expect(within(confirm).getByText(counted(B.removeBody, 3))).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog', { name: B.removeTitle })).toBeNull();
    expect(sentBodies()).toHaveLength(0);
  });

  it('confirming the removal sends null for every ticked student', async () => {
    mountBulk(pickOf(['s1', 's2', 's3']));
    const dialog = await openDialog();
    fireEvent.change(await within(dialog).findByLabelText(B.select), {
      target: { value: '__remove' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: B.bulkApply }));
    const confirm = await screen.findByRole('dialog', { name: B.removeTitle });
    fireEvent.click(within(confirm).getByRole('button', { name: B.removeYes }));
    await vi.waitFor(() =>
      expect(sentBodies()).toEqual([{ studentIds: ['s1', 's2', 's3'], assistantId: null }]),
    );
  });
});
