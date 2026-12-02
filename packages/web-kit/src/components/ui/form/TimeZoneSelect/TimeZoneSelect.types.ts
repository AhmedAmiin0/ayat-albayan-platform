import type { ComponentProps } from 'react';

export interface TimeZoneSelectProps extends Omit<
  ComponentProps<'select'>,
  'value' | 'onChange' | 'children'
> {
  value: string;
  onValue: (tz: string) => void;
}
