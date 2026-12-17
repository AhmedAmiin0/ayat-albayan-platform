import { FormAlert, RequestAnswer } from '@ab/web-kit';
import type { PanelRequestsProps } from './PanelRequests.types';
import { usePanelRequests } from './use-panel-requests';

/**
 * A family's pending reschedule request on this student's lessons (docs/72 Part 7 item 2), with
 * «accept» (asks once) and «decline» (an optional note): the same answers as the chat card.
 */
export function PanelRequests(p: PanelRequestsProps) {
  const v = usePanelRequests(p);
  if (v.items.length === 0) return null;
  return (
    <div className="grid gap-2">
      {v.items.map((r) => (
        <section
          key={r.requestId}
          aria-label={r.title}
          className="grid gap-2 rounded-md border border-rule bg-card p-3 text-sm"
        >
          <p className="font-semibold text-ink">{r.title}</p>
          <p className="text-ink-2">{r.proposed}</p>
          {r.note && (
            <p dir="auto" className="text-ink-2">
              {r.note}
            </p>
          )}
          <RequestAnswer
            onAccept={() => v.accept(r.requestId)}
            onDecline={(note) => v.decline(r.requestId, note)}
            pending={v.pendingId === r.requestId}
          />
        </section>
      ))}
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </div>
  );
}
