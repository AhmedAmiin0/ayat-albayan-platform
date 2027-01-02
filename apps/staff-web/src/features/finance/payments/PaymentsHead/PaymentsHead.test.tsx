import type { Permission } from '@ab/catalog';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { PaymentsHead } from './PaymentsHead';

const downloadCsv = vi.hoisted(() => vi.fn());
vi.mock('@/features/reporting/exports/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  downloadCsv,
}));

const RANGE = { from: '2026-01-01', to: '2026-10-05' };
const onRecord = vi.fn();

function show(...permissions: Permission[]) {
  render(
    <QueryClientProvider client={signedIn(...permissions)}>
      <PaymentsHead filters={{ ...RANGE, method: 'bank' }} onRecord={onRecord} />
    </QueryClientProvider>,
  );
}

const record = () => screen.queryByRole('button', { name: t.payments.record });
const csv = () => screen.queryByRole('button', { name: t.payouts.exportCsv });

afterEach(() => {
  vi.unstubAllGlobals();
  downloadCsv.mockReset();
  onRecord.mockReset();
});

describe('PaymentsHead: no button the server would refuse', () => {
  it('payments.read alone: the title, neither record nor CSV', () => {
    show('payments.read');
    expect(screen.getByText(t.payments.title)).toBeTruthy();
    expect(record()).toBeNull();
    expect(csv()).toBeNull();
  });

  it('payments.write opens the record dialog, exports.read gives the CSV: each on its own', () => {
    show('payments.write');
    expect(csv()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.payments.record }));
    expect(onRecord).toHaveBeenCalledOnce();
    cleanup();
    show('exports.read');
    expect(record()).toBeNull();
    expect(csv()).toBeTruthy();
  });

  it('on a phone without exports.read there is no empty «⋯»', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    show('payments.write');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('the CSV takes the filters of the list; a failed one says so', async () => {
    downloadCsv.mockRejectedValue(new Error('down'));
    show('exports.read');
    fireEvent.click(screen.getByRole('button', { name: t.payouts.exportCsv }));
    await waitFor(() =>
      expect(downloadCsv).toHaveBeenCalledWith({
        kind: 'payments',
        params: { ...RANGE, method: 'bank' },
      }),
    );
    expect((await screen.findByRole('alert')).textContent).toContain(t.common.error);
  });
});
