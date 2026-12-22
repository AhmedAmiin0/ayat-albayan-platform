import { Button, ErrorLine, Note, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { KeyboardScreen } from '@/inbox/leads/crm/contacts/parts/KeyboardScreen';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { ImportMap } from './ImportMap';
import { ImportReview } from './ImportReview';
import { ImportRun } from './ImportRun';
import { useImportScreen } from './use-import-screen';

/** ContactImport board on the phone: pick → map → review → run; nothing is sent to anyone. */
export function ImportScreen() {
  const s = useImportScreen();
  if (!s.allowed) return <OffScreen title={t.crm.contacts.phone.import.title} onBack={s.back} />;
  return (
    <KeyboardScreen>
      <BackHeader title={t.crm.contacts.phone.import.title} onBack={s.back} />
      <Note>{s.stepText}</Note>
      {s.error ? <ErrorLine message={s.error} /> : null}
      {s.parts.pick ? (
        <>
          <Note>{t.crm.contacts.phone.import.pickLead}</Note>
          <Button label={t.crm.contacts.phone.import.pick} onPress={s.pick} busy={s.busy} />
        </>
      ) : null}
      {s.parts.map ? <ImportMap {...s.parts.map} /> : null}
      {s.parts.review ? <ImportReview {...s.parts.review} /> : null}
      {s.parts.run ? <ImportRun {...s.parts.run} /> : null}
    </KeyboardScreen>
  );
}
