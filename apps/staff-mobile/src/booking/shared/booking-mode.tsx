import type { RouteOwner as BookingMode } from '@ab/catalog';
import { createContext, type ReactNode, use } from 'react';

/** docs/16: sales mirror is her own leads only: trial, no price or invoice, credited to her. */
const BookingModeContext = createContext<BookingMode>('admin');

export function BookingModeProvider({
  value,
  children,
}: {
  value: BookingMode;
  children: ReactNode;
}) {
  return <BookingModeContext value={value}>{children}</BookingModeContext>;
}

export function useBookingMode(): BookingMode {
  return use(BookingModeContext);
}

/** A booking route of this mode: `/booking…` or `/sales/booking…`. */
export function bookingPath(mode: BookingMode, path = ''): string {
  return `${mode === 'sales' ? '/sales/booking' : '/booking'}${path}`;
}
