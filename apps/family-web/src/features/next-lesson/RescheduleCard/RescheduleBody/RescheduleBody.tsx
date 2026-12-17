import { Button, FormAlert, t } from '@ab/web-kit';
import type { Props } from './RescheduleBody.types';

/** A waiting request offers its withdraw; otherwise the way to ask, never both. */
export function RescheduleBody({ state, asked, said, error, busy, onAsk, onWithdraw }: Props) {
  return (
    <div className="grid gap-3">
      {said && (
        <p role="status" className="animate-fade-up text-sm font-semibold text-ok">
          {said}
        </p>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      {state.kind === 'pending' && (
        <>
          <p className="text-sm font-semibold text-ink">{asked}</p>
          <p className="text-sm text-ink-2">{t.portal.lessonScreen.pendingHint}</p>
          <Button
            type="button"
            variant="secondary"
            className="justify-self-start"
            disabled={busy}
            onClick={onWithdraw}
          >
            {t.portal.actions.withdraw}
          </Button>
        </>
      )}
      {state.kind === 'open' && (
        <>
          <p className="text-sm text-ink-2">{t.portal.lessonScreen.rescheduleHint}</p>
          <Button
            type="button"
            variant="secondary"
            className="justify-self-start"
            disabled={busy}
            onClick={onAsk}
          >
            {t.portal.actions.request}
          </Button>
        </>
      )}
    </div>
  );
}
