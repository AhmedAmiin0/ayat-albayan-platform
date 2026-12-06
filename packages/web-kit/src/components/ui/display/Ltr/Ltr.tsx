import { cn } from '@ab/web-kit/lib/utils';
import type { LtrProps } from './Ltr.types';

/** LTR island inside Arabic text (codes AB-0183, E.164 phones, emails, URLs): isolated, no wrap. */
export function Ltr({ children, className }: LtrProps) {
  return (
    <bdi dir="ltr" className={cn('whitespace-nowrap tabular-nums', className)}>
      {children}
    </bdi>
  );
}
