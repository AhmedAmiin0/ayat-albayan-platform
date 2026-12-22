import { t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { CatalogList } from '@/inbox/leads/crm/contacts/parts/CatalogList';
import { KeyboardScreen } from '@/inbox/leads/crm/contacts/parts/KeyboardScreen';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { TagForm } from './TagForm';
import { TagSheet } from './TagSheet';
import { useTagsScreen } from './use-tags-screen';

/** Tags: a name and one of the six tones each; archived tags stay on their contacts. */
export function TagsScreen() {
  const s = useTagsScreen();
  if (!s.allowed)
    return <OffScreen title={t.crm.contacts.phone.tagsScreen.title} onBack={s.back} />;
  return (
    <KeyboardScreen>
      <BackHeader title={t.crm.contacts.phone.tagsScreen.title} onBack={s.back} />
      <TagForm {...s.create} />
      <CatalogList {...s.list} />
      <TagSheet {...s.sheet} />
    </KeyboardScreen>
  );
}
