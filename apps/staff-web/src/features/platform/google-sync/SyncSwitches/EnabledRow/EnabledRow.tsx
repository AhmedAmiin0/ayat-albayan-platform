import { Button, StatusChip, t } from '@ab/web-kit';
import type { EnabledRowProps } from './EnabledRow.types';

export function EnabledRow({ on, pending, onAsk, onDisable }: EnabledRowProps) {
  const s = t.googleSync.switches;
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">{s.enabled}</span>
        <StatusChip
          tone={on ? 'ok' : 'neutral'}
          glyph={on ? 'fill' : 'struck'}
          label={on ? s.on : s.off}
        />
        {on ? (
          <Button size="sm" variant="danger-quiet" disabled={pending} onClick={onDisable}>
            {t.googleSync.web.disable}
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={onAsk}>
            {t.googleSync.confirm.enableOk}
          </Button>
        )}
      </div>
      <p className="text-xs text-ink-3">{s.enabledHint}</p>
    </div>
  );
}
