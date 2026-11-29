import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { type Mock, vi } from 'vitest';
import type { BookSearch } from '@/features/teaching/booking/api';
import { BookingPage } from '@/features/teaching/booking/BookingPage';
import { respond, SLOT } from '@/features/teaching/booking/wizard-fixture';
import { MISSED, PHOTO } from './makeup-fixture';

export function renderBooking(apiFetch: Mock, search: BookSearch) {
  apiFetch.mockImplementation(async (path: string) => {
    if (path.startsWith('/booking/makeup-candidates')) return [MISSED];
    if (path.endsWith('/media')) return [PHOTO];
    if (path.includes('/media/'))
      return { url: 'https://signed/photo', mime: 'image/jpeg', expires_at: SLOT };
    return respond(path);
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BookingPage search={search} onOpenStudent={vi.fn()} />
    </QueryClientProvider>,
  );
}
