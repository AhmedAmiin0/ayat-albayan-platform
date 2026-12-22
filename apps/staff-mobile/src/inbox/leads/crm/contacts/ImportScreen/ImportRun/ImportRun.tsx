import { View } from 'react-native';
import { Button, ErrorLine, InsetGroup, ListRow, Note, space, t } from '@ab/mobile-kit';
import { existingWord, summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';
import { InvalidShare } from '@/inbox/leads/crm/contacts/ImportScreen/InvalidShare';
import type { ImportRunProps } from './ImportRun.types';

const I = t.crm.contacts.phone.import;

/** Step 4, the run: running, then the count report; a failed run can continue. */
export function ImportRun({ job, rule, onDone, onResume, busy }: ImportRunProps) {
  const lines = summaryLines(job.totals, existingWord(I.existingDone, rule));
  const failed = job.status === 'failed';
  const going = job.status === 'running' || job.status === 'previewed';
  return (
    <View testID="import-run" style={{ gap: space[3] }}>
      {failed ? <ErrorLine message={t.crm.contacts.phone.import.failed} /> : null}
      {job.status === 'finished' ? <Note>{t.crm.contacts.phone.import.finished}</Note> : null}
      {going ? <Note>{t.crm.contacts.phone.import.running}</Note> : null}
      <InsetGroup>
        {lines.map((line) => (
          <ListRow key={line.key} title={line.label} meta={line.n} />
        ))}
      </InsetGroup>
      <InvalidShare importId={job.id} count={job.totals?.invalid ?? 0} />
      {failed ? (
        <Button label={t.crm.contacts.phone.import.resume} onPress={onResume} busy={busy} />
      ) : null}
      <Button label={t.crm.contacts.phone.import.done} onPress={onDone} variant="secondary" />
    </View>
  );
}
