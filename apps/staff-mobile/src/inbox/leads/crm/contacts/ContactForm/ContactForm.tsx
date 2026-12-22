import {
  AppText,
  Button,
  Checkbox,
  ErrorLine,
  Note,
  Screen,
  SkeletonCard,
  t,
} from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { KeyboardScreen } from '@/inbox/leads/crm/contacts/parts/KeyboardScreen';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { ContactBoxes } from './ContactBoxes';
import { useContactForm } from './use-contact-form';

/** A new contact (a number or a handle; nothing is sent), or a typed name and handles edited. */
export function ContactForm() {
  const s = useContactForm();
  if (!s.allowed) return <OffScreen title={s.title} onBack={s.back} />;
  if (!s.ready) {
    return (
      <Screen scroll>
        <BackHeader title={s.title} onBack={s.back} />
        <SkeletonCard />
      </Screen>
    );
  }
  return (
    <KeyboardScreen>
      <BackHeader title={s.title} onBack={s.back} />
      {s.nameNote ? <Note>{s.nameNote}</Note> : null}
      <ContactBoxes
        form={s.form}
        onChange={s.set}
        nameShown={s.nameNote === null}
        phoneShown={!s.editing}
      />
      {s.handles.map((h) => (
        <Checkbox key={h.key} checked={h.checked} onChange={h.toggle} label={h.label}>
          <AppText>{h.label}</AppText>
        </Checkbox>
      ))}
      {s.errors.map((e) => (
        <ErrorLine key={e} message={e} />
      ))}
      <Button label={t.common.save} onPress={s.submit} busy={s.busy} />
    </KeyboardScreen>
  );
}
