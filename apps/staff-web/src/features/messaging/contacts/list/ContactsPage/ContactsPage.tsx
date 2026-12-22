import { QueryState, t } from '@ab/web-kit';
import { CreateContactDialog } from '@/features/messaging/contacts/contact';
import { ContactsOff } from '@/features/messaging/contacts/ContactsOff';
import type { ContactsPageProps } from './ContactsPage.types';
import { BulkBar } from './BulkBar';
import { ContactFilters } from './ContactFilters';
import { ContactsHead } from './ContactsHead';
import { ContactsPager } from './ContactsPager';
import { ContactsTable } from './ContactsTable';
import { ViewTabs } from './ViewTabs';
import { useContactsPage } from './use-contacts-page';

/** One table and one scroll area (the Contacts board); pages walk by keyset, 25 at a time. */
export function ContactsPage(props: ContactsPageProps) {
  const v = useContactsPage(props);
  if (!v.readable) return <ContactsOff />;
  return (
    <>
      <ContactsHead can={v.can} onCreate={v.openCreate} />
      <ViewTabs
        filters={v.list.filters}
        savedId={v.list.savedId}
        counts={v.counts}
        onShow={v.list.show}
      />
      <ContactFilters filters={v.list.filters} tags={v.tags} onPatch={v.list.patch} />
      <BulkBar picked={v.list.picked} onClear={v.list.clearPicked} />
      <QueryState query={v.page} rows={8} errorText={t.common.error}>
        {() => (
          <ContactsTable
            base={v.base}
            rows={v.rows}
            allPicked={v.allPicked}
            onToggle={v.list.toggle}
            onToggleAll={v.toggleAll}
          />
        )}
      </QueryState>
      <ContactsPager
        showing={v.showing}
        hasPrev={v.hasPrev}
        hasNext={v.hasNext}
        onPrev={v.list.prev}
        onNext={v.goNext}
      />
      {v.creating && <CreateContactDialog base={v.base} onClose={v.closeCreate} />}
    </>
  );
}
