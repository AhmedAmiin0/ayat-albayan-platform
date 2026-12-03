import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { assistantRows, mountBulk, pickOf } from './bulk-harness';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const B = t.assistants.brought;

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(() => ({ changed: 1 }));
  mockApi.onRead(() => assistantRows());
});

describe('BulkAssign in the students head', () => {
  it('shows nothing until students are ticked, and nothing without permission', () => {
    expect(mountBulk(pickOf([])).container.textContent).toBe('');
    expect(mountBulk(pickOf(['s1'], false)).container.textContent).toBe('');
  });

  it('assigns every ticked student in one request, clears the ticks and reports the count', async () => {
    const pick = pickOf(['s1', 's2']);
    const onDone = vi.fn();
    mockApi.onWrite(() => ({ changed: 2 }));
    mountBulk(pick, onDone);
    fireEvent.click(screen.getByRole('button', { name: B.bulk.replace('{count}', '2') }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(await within(dialog).findByLabelText(B.select), { target: { value: 'a1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: B.bulkApply }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toEqual([
        {
          method: 'POST',
          path: '/assistant-pay/brought-by',
          body: { studentIds: ['s1', 's2'], assistantId: 'a1' },
        },
      ]),
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(B.bulkDone.replace('{count}', '2')));
    expect(pick.clear).toHaveBeenCalled();
  });
});
