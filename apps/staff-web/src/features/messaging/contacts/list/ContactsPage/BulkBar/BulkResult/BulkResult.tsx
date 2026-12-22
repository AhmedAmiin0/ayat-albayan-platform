import { Button, t } from '@ab/web-kit';
import type { BulkResultProps } from './BulkResult.types';

/** The answer of a bulk action: what was done, and each contact left out with its reason. */
export function BulkResult({ result, onDismiss }: BulkResultProps) {
  return (
    <div
      role="status"
      aria-label={t.crm.contacts.web.bulk.resultTitle}
      className="grid gap-1 rounded-md border border-rule bg-card p-3 text-sm"
    >
      <p className="flex items-center gap-2 font-semibold">
        {result.head}
        <Button variant="ghost" size="sm" className="ms-auto" onClick={onDismiss}>
          {t.common.close}
        </Button>
      </p>
      {result.skipped.length > 0 && (
        <>
          <p className="text-ink-2">{result.skippedHead}</p>
          <ul className="grid list-disc gap-0.5 ps-5 text-ink-2">
            {result.skipped.map((s) => (
              <li key={s.id}>{s.line}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
