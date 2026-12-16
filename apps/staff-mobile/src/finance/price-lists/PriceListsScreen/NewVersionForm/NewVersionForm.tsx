import { View } from 'react-native';
import {
  Button,
  ButtonRow,
  ErrorLine,
  Field,
  InlineConfirm,
  Note,
  Section,
  space,
  t,
  WarnLine,
} from '@ab/mobile-kit';
import type { NewVersionFormProps } from './NewVersionForm.types';
import { ChangeList } from './ChangeList';
import { PriceFields } from './PriceFields';
import { useNewVersionForm } from './use-new-version-form';

/** A new version: the current prices copied into fields; publishing asks first. */
export function NewVersionForm(props: NewVersionFormProps) {
  const f = useNewVersionForm(props);
  return (
    <Section title={t.mobilePriceLists.newTitle}>
      <View style={{ gap: space[4] }}>
        <Note>{f.hint}</Note>
        <PriceFields
          table={props.current.data}
          draft={f.draft}
          invalid={f.invalid}
          onChange={f.setPrice}
        />
        <Field
          label={t.mobilePriceLists.note}
          placeholder={t.mobilePriceLists.notePlaceholder}
          value={f.note}
          onChangeText={f.setNote}
        />
        {f.problem === null ? null : <WarnLine message={f.problem} />}
        {f.failed ? <ErrorLine message={t.mobilePriceLists.failed} /> : null}
        {f.stale ? <ErrorLine message={t.mobilePriceLists.stale} /> : null}
        {f.asking ? <ChangeList changes={f.changes} /> : null}
        {f.asking ? (
          <InlineConfirm
            message={f.question}
            confirmLabel={t.mobilePriceLists.confirmPublish}
            onConfirm={f.confirm}
            onCancel={f.stopAsking}
          />
        ) : (
          <ButtonRow>
            <Button
              label={f.busy ? t.mobilePriceLists.publishing : t.mobilePriceLists.publish}
              busy={f.busy}
              disabled={f.problem !== null}
              onPress={f.ask}
            />
            <Button variant="secondary" label={t.common.cancel} onPress={props.onCancel} />
          </ButtonRow>
        )}
      </View>
    </Section>
  );
}
