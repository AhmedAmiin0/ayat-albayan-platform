import { View } from 'react-native';
import { Button, ButtonRow, Field, InsetGroup, ListRow, Note, space, t } from '@ab/mobile-kit';
import { PickSheet } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import { TAG_NAME_MAX } from '@/inbox/leads/crm/contacts/tag-name';
import { PillGroups } from '@/inbox/leads/crm/contacts/parts/PillGroups';
import type { ImportMapProps } from './ImportMap.types';
import { useImportMap } from './use-import-map';

/** Step 2, the mapping: a target per column; unwanted columns stay ignored. */
export function ImportMap(props: ImportMapProps) {
  const m = useImportMap(props);
  return (
    <View testID="import-map" style={{ gap: space[3] }}>
      <Note>{t.crm.contacts.phone.import.mapLead.replace('{file}', props.job.file_name)}</Note>
      <InsetGroup>
        {m.columns.map((col) => (
          <ListRow
            key={col.key}
            title={col.name}
            subtitle={col.sample}
            meta={col.target}
            onPress={col.open}
            accessibilityHint={t.crm.contacts.phone.import.pickTarget}
          />
        ))}
      </InsetGroup>
      {m.twoPhones ? <Note>{t.crm.contacts.common.twoPhoneColumns}</Note> : null}
      <PillGroups groups={m.groups} />
      <Field
        label={t.crm.contacts.phone.import.newTag}
        value={m.newTag}
        onChangeText={m.setNewTag}
        maxLength={TAG_NAME_MAX}
        testID="import-new-tag"
      />
      <PillGroups groups={m.ownerGroups} />
      <ButtonRow>
        <Button label={t.common.back} onPress={props.onBack} variant="ghost" />
        <Button
          label={t.crm.contacts.phone.import.toReview}
          onPress={props.onNext}
          busy={props.busy}
        />
      </ButtonRow>
      <PickSheet
        key={m.sheetTitle}
        open={m.sheetOpen}
        title={m.sheetTitle}
        testID="import-target"
        choices={m.targets}
        read={m.targetsRead}
        confirm={t.crm.contacts.phone.import.pickTarget}
        onConfirm={m.pickTarget}
        onClose={m.closeSheet}
      />
    </View>
  );
}
