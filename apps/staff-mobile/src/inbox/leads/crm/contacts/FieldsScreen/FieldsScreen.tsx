import { t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { CatalogList } from '@/inbox/leads/crm/contacts/parts/CatalogList';
import { KeyboardScreen } from '@/inbox/leads/crm/contacts/parts/KeyboardScreen';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { FieldForm } from './FieldForm';
import { FieldSheet } from './FieldSheet';
import { useFieldsScreen } from './use-fields-screen';

/** Custom fields: name, kind and, for a list, its choices; archived fields keep their values. */
export function FieldsScreen() {
  const s = useFieldsScreen();
  if (!s.allowed)
    return <OffScreen title={t.crm.contacts.phone.fieldsScreen.title} onBack={s.back} />;
  return (
    <KeyboardScreen>
      <BackHeader title={t.crm.contacts.phone.fieldsScreen.title} onBack={s.back} />
      <FieldForm {...s.create} />
      <CatalogList {...s.list} />
      <FieldSheet {...s.sheet} />
    </KeyboardScreen>
  );
}
