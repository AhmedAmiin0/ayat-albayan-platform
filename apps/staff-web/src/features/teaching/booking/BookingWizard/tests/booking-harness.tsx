import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi, type Mock } from 'vitest';
import { BookingPage } from '@/features/teaching/booking/BookingPage';
import { respond, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';

export function renderBooking(apiFetch: Mock) {
  apiFetch.mockImplementation(respond);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BookingPage search={{ studentId: STUDENT_ID }} onOpenStudent={vi.fn()} />
    </QueryClientProvider>,
  );
}
