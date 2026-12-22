import { Screen, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { TagForm } from './TagForm';
import { useTagsScreen } from './use-tags-screen';

/** Tags: a name and one of the six tones each; archived tags stay on their contacts. */
export function TagsScreen() {
  const s = useTagsScreen();
  if (!s.allowed)
    return <OffScreen title={t.crm.contacts.phone.tagsScreen.title} onBack={s.back} />;
  return (
    <Screen scroll>
      <BackHeader title={t.crm.contacts.phone.tagsScreen.title} onBack={s.back} />
      <TagForm {...s.form} />
      <ActionRows rows={s.rows} />
    </Screen>
  );
}
