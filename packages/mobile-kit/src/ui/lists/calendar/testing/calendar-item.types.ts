import type { StatusStyle } from '@ab/money';

export interface CalendarItemFixture {
  id: string;
  starts_at: string;
  ends_at: string;
  name: string;
  look: StatusStyle;
}
