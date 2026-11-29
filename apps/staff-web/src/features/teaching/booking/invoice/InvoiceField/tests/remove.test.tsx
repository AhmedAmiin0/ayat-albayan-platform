import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mediaCardLabel } from '@/features/teaching/booking/invoice/ChatMediaPicker';
import {
  C12,
  choose,
  file,
  GOOD,
  mockApi,
  PHOTO,
  renderField,
  resetInvoiceApi,
  stubInvoiceApi,
  uploadToSignedUrl,
} from './invoice-field.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));

describe('InvoiceField: replacing and removing (R-PAY-03)', () => {
  beforeEach(stubInvoiceApi);
  afterEach(resetInvoiceApi);

  it('a chat pick after a failed upload clears the red error', async () => {
    uploadToSignedUrl.mockResolvedValue({ error: new Error('boom') });
    renderField(null);
    fireEvent.change(screen.getByLabelText(t.booking.invoice.upload), {
      target: { files: [file('image/png')] },
    });
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: t.booking.invoice.fromChat }));
    fireEvent.click(await screen.findByRole('button', { name: mediaCardLabel(PHOTO, C12) }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.getByText(t.booking.invoice.sourceWhatsapp)).toBeTruthy();
  });

  it('«أزلها» clears the error and the invoice', async () => {
    uploadToSignedUrl.mockResolvedValue({ error: new Error('boom') });
    renderField(GOOD);
    choose(file('image/png'));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: t.booking.invoice.remove }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('a .heic from Windows Chrome (no type) is accepted by its extension, labelled image/heic, shown as a tile', async () => {
    uploadToSignedUrl.mockResolvedValue({ error: null });
    renderField(null);
    fireEvent.change(screen.getByLabelText(t.booking.invoice.upload), {
      target: { files: [file('', 'IMG_1.HEIC')] },
    });
    await waitFor(() => expect(screen.getByText('IMG_1.HEIC')).toBeTruthy());
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/booking/invoice-upload-url',
      body: expect.objectContaining({ mime: 'image/heic' }),
    });
    expect(screen.queryByRole('img')).toBeNull();
  });
});
