import { t } from '@ab/web-kit';
import { useCrmHubState } from './use-crm-hub-state';

/** «يعمل n من 10» once the sections answered; a named dash before or on a failed read. */
export function CrmHubState() {
  const text = useCrmHubState();
  if (text === null)
    return (
      <span className="text-sm text-ink-2">
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t.settingsHub.unknown}</span>
      </span>
    );
  return <span className="text-sm text-ink-2 tabular-nums">{text}</span>;
}
