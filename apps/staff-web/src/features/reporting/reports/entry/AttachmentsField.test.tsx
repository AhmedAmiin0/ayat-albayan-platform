import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { mockCall } from '@ab/testing/mock-call';
import { AttachmentsField } from './AttachmentsField';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const FILE = {
  ...{ id: 'a-1', storage_path: 'reports/r-1/a-1.pdf', mime: 'application/pdf' },
  ...{ size: 2_097_152, created_at: '2026-12-01T10:00:00Z' },
};
const draw = () =>
  renderWithClient(<AttachmentsField reportId="r-1" files={[FILE]} onChange={vi.fn()} editable />);

describe('AttachmentsField: open and remove', () => {
  afterEach(() => {
    mockApi.reset();
    vi.restoreAllMocks();
  });

  it('the tab opens inside the tap, so a phone does not block it, then goes to the signed link', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    mockApi.onWrite(() => ({ url: 'https://files.example.test/a-1' }));
    mockApi.onRead(() => ({ url: 'https://files.example.test/a-1' }));
    draw();
    fireEvent.click(screen.getByRole('button', { name: t.reports.openFile }));
    await waitFor(() => expect(tab.location.href).toBe('https://files.example.test/a-1'));
    expect(open).toHaveBeenCalledWith('', '_blank');
  });

  it('a link that could not be had closes the tab and says so', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    mockApi.onWrite(() => Promise.reject(new Error('offline')));
    mockApi.onRead(() => Promise.reject(new Error('offline')));
    draw();
    fireEvent.click(screen.getByRole('button', { name: t.reports.openFile }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(tab.close).toHaveBeenCalled();
  });

  it('remove asks first and names the file; only the confirm deletes it', async () => {
    mockApi.onWrite(() => ({}));
    draw();
    fireEvent.click(screen.getByRole('button', { name: t.reports.removeAttachment }));
    const dialog = await screen.findByRole('dialog', { name: t.reports.removeAttachmentConfirm });
    expect(dialog.textContent).toContain('PDF');
    expect(mockApi.writes()).toEqual([]);
    const confirm = screen.getAllByRole('button', { name: t.reports.removeAttachment }).at(-1);
    if (confirm) fireEvent.click(confirm);
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  });
});
