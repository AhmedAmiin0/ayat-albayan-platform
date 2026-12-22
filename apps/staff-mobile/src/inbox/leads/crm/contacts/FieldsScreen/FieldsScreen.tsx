import { Screen, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { FieldForm } from './FieldForm';
import { useFieldsScreen } from './use-fields-screen';

/** Custom fields: name, kind and, for a list, its choices; archived fields keep their values. */
export function FieldsScreen() {
  const s = useFieldsScreen();
  if (!s.allowed)
    return <OffScreen title={t.crm.contacts.phone.fieldsScreen.title} onBack={s.back} />;
  return (
    <Screen scroll>
      <BackHeader title={t.crm.contacts.phone.fieldsScreen.title} onBack={s.back} />
      <FieldForm draft={s.draft} onSave={s.save} busy={s.busy} error={s.error} />
      <ActionRows rows={s.rows} />
    </Screen>
  );
}
