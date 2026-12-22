import { View } from 'react-native';
import { Button, ButtonRow, ErrorLine, InsetGroup, ListRow, Note, space, t } from '@ab/mobile-kit';
import type { ImportReviewProps } from './ImportReview.types';
import { useImportReview } from './use-import-review';

/** Step 3, the review: the counts the run will make (one code path), nothing written yet. */
export function ImportReview(props: ImportReviewProps) {
  const r = useImportReview(props);
  return (
    <View testID="import-review" style={{ gap: space[3] }}>
      <InsetGroup>
        {r.lines.map((line) => (
          <ListRow key={line.key} title={line.label} meta={line.n} />
        ))}
      </InsetGroup>
      <Note>{t.crm.contacts.phone.import.matchNote}</Note>
      {r.invalid ? (
        <Button label={r.invalid} onPress={r.share} busy={r.sharing} variant="secondary" />
      ) : null}
      {r.shareFailed ? <ErrorLine message={t.crm.contacts.common.errors.failed} /> : null}
      <ButtonRow>
        <Button label={t.common.back} onPress={props.onBack} variant="ghost" />
        <Button label={t.crm.contacts.phone.import.run} onPress={props.onRun} busy={props.busy} />
      </ButtonRow>
    </View>
  );
}
