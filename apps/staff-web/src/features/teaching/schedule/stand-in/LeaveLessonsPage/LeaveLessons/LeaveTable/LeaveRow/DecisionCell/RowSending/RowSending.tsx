import { Icon, t } from '@ab/web-kit';
import type { RowSendingProps } from './RowSending.types';

const W = t.hr.standIn.web;
const LOOK = {
  saving: { icon: 'clock', text: W.rowSaving },
  saved: { icon: 'check', text: W.rowSaved },
} as const;

export function RowSending({ state }: RowSendingProps) {
  const { icon, text } = LOOK[state];
  return (
    <p className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-2">
      <Icon name={icon} className="size-4 text-lapis" />
      {text}
    </p>
  );
}
