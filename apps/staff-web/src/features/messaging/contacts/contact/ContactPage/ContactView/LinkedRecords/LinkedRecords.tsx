import { t } from '@ab/web-kit';
import { RecordLink } from '@/features/messaging/contacts/contact/RecordLink';
import type { LinkedRecordsProps } from './LinkedRecords.types';

/** Students, teacher and lead as links to today's pages. */
export function LinkedRecords({ records, linked }: LinkedRecordsProps) {
  return (
    <section aria-label={t.crm.contacts.web.contact.records} className="grid gap-1.5 text-sm">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.contacts.web.contact.records}</h3>
      {records.length === 0 && (
        <p className="text-xs text-ink-3">{t.crm.contacts.web.contact.noRecords}</p>
      )}
      <ul className="grid gap-1">
        {records.map((r) => (
          <li key={`${r.ref.kind}:${r.label}`}>
            <RecordLink record={r.ref} label={r.label} linked={linked} />
          </li>
        ))}
      </ul>
    </section>
  );
}
