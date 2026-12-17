import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './SenderLine.types';
import { INK } from './sender-line.helpers';

export function SenderLine({ name, role }: Props) {
  const word = t.studentChannel.roles[role];
  return (
    <p className="text-2xs text-ink-3">
      {name && <span className={`font-bold ${INK[role]}`}>{name}</span>}
      {name ? ` · ${word}` : word}
    </p>
  );
}
