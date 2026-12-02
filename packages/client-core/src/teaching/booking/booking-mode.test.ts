import { describe, expectTypeOf, it } from 'vitest';
import type { RouteOwner as BookingMode } from '@ab/catalog';

describe('BookingMode', () => {
  it('is the admin or the sales booking', () => {
    expectTypeOf<BookingMode>().toEqualTypeOf<'admin' | 'sales'>();
  });
});
