import { t } from '@ab/web-kit';
import { CRM_IMPORT_SUMMARY_KEYS } from '@/features/messaging/contacts/import/ImportPage/import-summary';
import type { ImportCountsProps } from './ImportCounts.types';

/** The preview and the run share one code path, so both show the same counts. */
export function ImportCounts({ title, summary }: ImportCountsProps) {
  return (
    <section aria-label={title} className="grid gap-2 rounded-md border border-rule bg-sunk p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
        {CRM_IMPORT_SUMMARY_KEYS.map((key) => (
          <div key={key} className="flex justify-between gap-3">
            <dt className="text-ink-2">{t.crm.contacts.web.import.counts[key]}</dt>
            <dd className="font-semibold tabular-nums">{summary[key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
