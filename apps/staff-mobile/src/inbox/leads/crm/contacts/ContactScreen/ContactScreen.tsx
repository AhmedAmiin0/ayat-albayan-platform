import { Button, Screen, t } from '@ab/mobile-kit';
import { KeyboardScreen } from '@/inbox/leads/crm/contacts/parts/KeyboardScreen';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { ContactFields } from '@/inbox/leads/crm/contacts/parts/ContactFields';
import { ContactTags } from '@/inbox/leads/crm/contacts/parts/ContactTags';
import { ContactChats } from './ContactChats';
import { ContactHead } from './ContactHead';
import { ContactNotes } from './ContactNotes';
import { ContactWait } from './ContactWait';
import { useContactScreen } from './use-contact-screen';

/** One person: name and source, channels, tags, fields, notes (inbox on only) and records. */
export function ContactScreen() {
  const s = useContactScreen();
  if (s.view === null) {
    return (
      <Screen scroll>
        <BackHeader title={s.title} onBack={s.back} />
        <ContactWait state={s.wait} onRetry={s.retry} />
      </Screen>
    );
  }
  return (
    <KeyboardScreen>
      <BackHeader
        title={s.title}
        onBack={s.back}
        trailing={
          s.canEdit ? <Button label={t.common.edit} onPress={s.edit} variant="ghost" /> : null
        }
      />
      <ContactHead
        id={s.view.contact.id}
        name={s.view.name}
        source={s.view.source}
        type={s.view.chips.type}
        stage={s.view.chips.stage}
        owner={s.view.contact.owner?.name ?? null}
        links={s.view.links}
        onGo={s.go}
      />
      <ContactChats chats={s.view.chats} handles={s.view.handles} />
      <ContactTags
        contactId={s.view.contact.id}
        tagIds={s.view.contact.tag_ids}
        editable={s.editable}
        canCreate={s.canCreateTag}
      />
      <ContactFields
        contactId={s.view.contact.id}
        values={s.view.contact.values}
        editable={s.editable}
        serverNow={s.view.contact.server_now}
      />
      <ContactNotes notes={s.view.contact.notes} />
    </KeyboardScreen>
  );
}
