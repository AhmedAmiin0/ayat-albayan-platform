import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  choose,
  file,
  GOOD,
  mockApi,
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

  it('a failed replace keeps the first invoice on screen', async () => {
    uploadToSignedUrl.mockResolvedValue({ error: new Error('boom') });
    const seen = renderField(GOOD);
    choose(file('image/png', 'second.png'));
    expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
    expect(seen).toEqual([]);
    expect(screen.getByRole('img').getAttribute('src')).toBe('blob:first');
  });

  it('a good replace swaps it once it landed, with the new thumbnail', async () => {
    uploadToSignedUrl.mockResolvedValue({ error: null });
    const seen = renderField(GOOD);
    choose(file('image/png', 'second.png'));
    await waitFor(() => expect(screen.getByRole('img').getAttribute('src')).toBe('blob:second'));
    expect(seen).toHaveLength(1);
  });

  it('while a file goes up both ways of choosing are off and the old thumbnail stays', async () => {
    let finish: (v: { error: null }) => void = () => undefined;
    uploadToSignedUrl.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderField(GOOD);
    choose(file('image/png', 'second.png'));
    expect((await screen.findByRole('status')).textContent).toContain(t.booking.invoice.uploading);
    expect(
      screen.getByRole('button', { name: t.booking.invoice.fromChat }).hasAttribute('disabled'),
    ).toBe(true);
    expect(screen.getByRole('img').getAttribute('src')).toBe('blob:first');
    finish({ error: null });
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });
});
