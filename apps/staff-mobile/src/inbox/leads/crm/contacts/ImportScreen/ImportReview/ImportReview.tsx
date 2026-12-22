import { View } from 'react-native';
import { Button, ButtonRow, InsetGroup, ListRow, Note, space, t } from '@ab/mobile-kit';
import { existingWord, summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';
import { InvalidShare } from '@/inbox/leads/crm/contacts/ImportScreen/InvalidShare';
import type { ImportReviewProps } from './ImportReview.types';

const I = t.crm.contacts.phone.import;

/** Step 3, the review: the counts the run will make (one code path), nothing written yet. */
export function ImportReview(props: ImportReviewProps) {
  const lines = summaryLines(props.job.summary, existingWord(I.existingBy, props.rule));
  const invalid = props.job.summary?.invalid ?? 0;
  return (
    <View testID="import-review" style={{ gap: space[3] }}>
      <InsetGroup>
        {lines.map((line) => (
          <ListRow key={line.key} title={line.label} meta={line.n} />
        ))}
      </InsetGroup>
      <Note>{t.crm.contacts.phone.import.matchNote}</Note>
      <InvalidShare importId={props.job.id} count={invalid} />
      <ButtonRow>
        <Button label={t.common.back} onPress={props.onBack} variant="ghost" />
        <Button label={t.crm.contacts.phone.import.run} onPress={props.onRun} busy={props.busy} />
      </ButtonRow>
    </View>
  );
}
