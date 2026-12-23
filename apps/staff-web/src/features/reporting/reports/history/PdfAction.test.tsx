import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { reportKeys } from '@/features/reporting/keys';
import { mockCall } from '@ab/testing/mock-call';
import { PdfAction } from './PdfAction';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const FAILED = { id: 'r-1', pdf_status: 'failed' as const };
const retry = () => screen.getByRole('button', { name: t.reports.retryPdf });

describe('PdfAction: retry a failed PDF', () => {
  it('a done retry refreshes every report read, the open report’s view included', async () => {
    mockApi.onWrite(() => ({ ok: true }));
    const client = renderWithClient(<PdfAction report={FAILED} role="admin" />);
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    fireEvent.click(retry());
    await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all }));
  });

  it('a refused retry says why next to the button', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'pdf_not_failed' })));
    renderWithClient(<PdfAction report={FAILED} role="admin" />);
    fireEvent.click(retry());
    expect(await screen.findByText(t.reports.error.pdf_not_failed)).toBeTruthy();
  });
});
