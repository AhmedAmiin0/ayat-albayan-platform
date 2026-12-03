import type { Props } from './ConfirmedLine.types';
import { confirmedText } from './confirmed-line.helpers';

export function ConfirmedLine(props: Props) {
  const line = confirmedText(props);
  if (!line) return null;
  return <p className="text-sm text-ok">{line}</p>;
}
