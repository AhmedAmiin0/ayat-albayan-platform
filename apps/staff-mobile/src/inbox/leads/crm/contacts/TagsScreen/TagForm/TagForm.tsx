import { View } from 'react-native';
import { Button, ButtonRow, ErrorLine, Field, space, t } from '@ab/mobile-kit';
import { PillGroups } from '@/inbox/leads/crm/contacts/parts/PillGroups';
import { TAG_NAME_MAX } from '@/inbox/leads/crm/contacts/tag-name';
import type { TagFormProps } from './TagForm.types';

/** A tag's name and one of the six tones, each named so colour is never alone. */
export function TagForm(p: TagFormProps) {
  const tones = [
    {
      key: 'tone',
      label: t.crm.contacts.phone.tagsScreen.color,
      items: p.tones,
      value: p.tone,
      onChange: p.onTone,
    },
  ];
  return (
    <View style={{ gap: space[2] }}>
      <Field
        label={t.crm.contacts.phone.tagsScreen.name}
        value={p.name}
        onChangeText={p.onName}
        maxLength={TAG_NAME_MAX}
        testID="tag-name"
      />
      <PillGroups groups={tones} />
      <ButtonRow>
        <Button
          label={p.editing ? t.common.save : t.crm.contacts.phone.tagsScreen.create}
          onPress={p.onSave}
          busy={p.busy}
        />
        {p.editing ? <Button label={t.common.cancel} onPress={p.onCancel} variant="ghost" /> : null}
      </ButtonRow>
      {p.error ? <ErrorLine message={p.error} /> : null}
    </View>
  );
}
