import { t } from '@ab/web-kit';
import type { ContactChannelsProps } from './ContactChannels.types';

/** Numbers left to right as formatPhone groups them, the handles, the owner and chat status. */
export function ContactChannels({ channels }: ContactChannelsProps) {
  return (
    <section aria-label={t.crm.contacts.web.contact.channels} className="grid gap-1.5 text-sm">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.contacts.web.contact.channels}</h3>
      <ul className="grid gap-1">
        {channels.phones.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className="rounded-full bg-lapis-wash px-2 text-2xs text-lapis">
              {t.crm.inbox.channel.whatsapp}
            </span>
            <span dir="ltr" className="tabular-nums">
              {p.text}
            </span>
          </li>
        ))}
        {channels.handles.map((h) => (
          <li key={h.key} className="flex items-center gap-2">
            <span className="rounded-full bg-lapis-wash px-2 text-2xs text-lapis">{h.channel}</span>
            <span dir="ltr">{h.text}</span>
          </li>
        ))}
      </ul>
      {channels.chats.map((chat) => (
        <p key={chat.key} className="text-xs text-ink-2">
          {chat.line}
        </p>
      ))}
      {channels.owner && <p className="text-xs text-ink-2">{channels.owner}</p>}
    </section>
  );
}
