import { t } from '@ab/web-kit';
import type { HubStateTextProps } from './HubStateText.types';

/** A section's state in words; a named dash before or on a failed read. */
export function HubStateText({ text }: HubStateTextProps) {
  if (text === null)
    return (
      <span className="text-sm text-ink-2">
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t.settingsHub.unknown}</span>
      </span>
    );
  return <span className="text-sm text-ink-2 tabular-nums">{text}</span>;
}
