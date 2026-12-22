import { View } from 'react-native';
import { Button, ErrorLine, InsetGroup, ListRow, Note, space, t } from '@ab/mobile-kit';
import { summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';
import type { ImportRunProps } from './ImportRun.types';

/** Step 4, the run: running, then the count report the background job wrote. */
export function ImportRun({ job, onDone }: ImportRunProps) {
  const lines = summaryLines(job.totals);
  return (
    <View testID="import-run" style={{ gap: space[3] }}>
      {job.status === 'failed' ? <ErrorLine message={t.crm.contacts.phone.import.failed} /> : null}
      {job.status === 'finished' ? <Note>{t.crm.contacts.phone.import.finished}</Note> : null}
      {job.status === 'running' || job.status === 'previewed' ? (
        <Note>{t.crm.contacts.phone.import.running}</Note>
      ) : null}
      <InsetGroup>
        {lines.map((line) => (
          <ListRow key={line.key} title={line.label} meta={line.n} />
        ))}
      </InsetGroup>
      <Button label={t.crm.contacts.phone.import.done} onPress={onDone} variant="secondary" />
    </View>
  );
}
