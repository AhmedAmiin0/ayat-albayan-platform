import { t } from '@ab/web-kit';
import { ContactPanelParts } from '@/features/messaging/contacts';
import type { CrmContactPanelProps } from './CrmContactPanel.types';
import { DealsBlock } from './DealsBlock';
import { useCrmContactPanel } from './use-crm-contact-panel';

/**
 * The contact beside the chat: its linked channel, the lead owner apart, its tags and fields
 * (contacts section), the deals (custom pipelines), notes and lessons.
 */
export function CrmContactPanel(props: CrmContactPanelProps) {
  const v = useCrmContactPanel(props);
  if (!v.shown) return null;
  return (
    <aside
      aria-label={t.crm.inbox.screen.contactTitle}
      className="grid content-start gap-3 text-sm"
    >
      <section className="grid gap-1">
        <h3 className="text-xs font-semibold text-ink-2">{t.crm.inbox.screen.linkedChannels}</h3>
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-lapis-wash px-2 text-2xs text-lapis">
            {t.crm.inbox.channel.whatsapp}
          </span>
          <span dir={v.identityDir} className="tabular-nums text-ink">
            {v.identity}
          </span>
        </p>
        {v.owner && <p className="text-xs text-ink-2">{v.owner}</p>}
      </section>
      <ContactPanelParts phone={props.phone} />
      <DealsBlock phone={props.phone} />
      <section className="grid gap-1.5">
        <h3 className="text-xs font-semibold text-ink-2">{t.crm.inbox.screen.notesTitle}</h3>
        {v.noNotes && <p className="text-xs text-ink-3">{t.crm.inbox.screen.noNotes}</p>}
        {v.notes.map((n) => (
          <div key={n.id} className="rounded-md bg-act-soft px-2.5 py-2">
            <p className="text-2xs font-semibold text-act">{n.head}</p>
            <p dir="auto" className="whitespace-pre-wrap">
              {n.body}
            </p>
          </div>
        ))}
      </section>
      <section className="grid gap-1">
        <h3 className="text-xs font-semibold text-ink-2">{t.crm.inbox.screen.lessonsTitle}</h3>
        {v.noLessons && <p className="text-xs text-ink-3">{t.crm.inbox.screen.noLessons}</p>}
        {v.lessons.map((l) => (
          <p key={l.id} className="text-xs text-ink">
            {l.line}
          </p>
        ))}
      </section>
    </aside>
  );
}
