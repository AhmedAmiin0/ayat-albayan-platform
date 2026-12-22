import { Screen, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { BulkBar } from './BulkBar';
import { ContactsList } from './ContactsList';
import { ContactsMenu } from './ContactsMenu';
import { ContactsToolbar } from './ContactsToolbar';
import { FilterSheet } from './FilterSheet';
import { useContactsScreen } from './use-contacts-screen';
import { ViewSheet } from './ViewSheet';

/** docs/77 §8 «Contacts», InboxPhoneList board: every person once, one virtualised list. */
export function ContactsScreen() {
  const s = useContactsScreen();
  if (!s.read) return <OffScreen title={t.crm.contacts.common.title} onBack={s.back} />;
  return (
    <Screen list>
      <BackHeader
        title={t.crm.contacts.common.title}
        onBack={s.back}
        trailing={<ContactsMenu onSelect={s.select.start} />}
      />
      <ContactsToolbar {...s.toolbar} />
      {s.select.on ? (
        <BulkBar
          selected={s.select.picked}
          shown={s.list.paged.items}
          onDone={s.select.clear}
          onToggleShown={() => s.select.toggleShown(s.list.paged.items)}
          onClear={s.select.clear}
          onCancel={s.select.stop}
        />
      ) : null}
      <FilterSheet
        key={s.sheetKey}
        open={s.sheet === 'filters'}
        filters={s.filters}
        onApply={s.applyFilters}
        onClose={s.closeSheet}
        serverNow={s.list.serverNow}
      />
      <ViewSheet
        key={`views-${s.sheetKey}`}
        open={s.sheet === 'views'}
        filters={s.filters}
        onClose={s.closeSheet}
        onRemoved={s.toAll}
      />
      <ContactsList {...s.list} />
    </Screen>
  );
}
