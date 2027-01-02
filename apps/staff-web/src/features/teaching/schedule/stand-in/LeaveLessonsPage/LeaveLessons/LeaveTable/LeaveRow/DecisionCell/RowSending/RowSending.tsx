import { Icon } from '@ab/web-kit';
import { SENDING_LOOK } from './row-sending.helpers';
import type { RowSendingProps } from './RowSending.types';

export function RowSending({ state }: RowSendingProps) {
  const { icon, text } = SENDING_LOOK[state];
  return (
    <p className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-2">
      <Icon name={icon} className="size-4 text-lapis" />
      {text}
    </p>
  );
}
