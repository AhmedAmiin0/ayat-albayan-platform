import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
// Test-only fakes for FamilyInvoices (R-PAY-03): the real BookingInvoices over its own fakes.
import { vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import { fakeQueries } from '@/modules/teaching/booking/booking.fakes';
import { BookingParties } from '@/modules/teaching/booking/core/booking.parties';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { setup as invoiceSetup } from '@/modules/teaching/booking/invoice/booking.invoice.fakes';
import { FamilyInvoices } from './family-invoices.service';
import type { FamilyInvoicesRepo } from './family-invoices.repo';

export function familySetup() {
  const files = invoiceSetup();
  const repo = { storedFamilies: vi.fn().mockResolvedValue([]), insert: vi.fn() };
  const queries = fakeQueries();
  const parties = new BookingParties(
    queries as unknown as BookingRepo,
    readerOf(BookingSettings),
    aFit(),
  );
  const families = new FamilyInvoices(
    files.invoices,
    repo as unknown as FamilyInvoicesRepo,
    parties,
    readerOf(BookingSettings),
  );
  return { ...files, repo, queries, families };
}

/** A single-family booking's FamilyInvoices: nothing to resolve, store or heal. */
export const noFamilies = (): FamilyInvoices =>
  ({
    resolve: vi.fn().mockResolvedValue([]),
    store: vi.fn(),
    replayed: vi.fn(),
  }) as unknown as FamilyInvoices;
