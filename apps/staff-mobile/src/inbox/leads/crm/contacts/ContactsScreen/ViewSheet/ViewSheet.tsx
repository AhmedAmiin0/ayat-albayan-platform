import { View } from 'react-native';
import { Button, ButtonRow, ErrorLine, Field, Sheet, space, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ViewSheetProps } from './ViewSheet.types';
import { useViewSheet } from './use-view-sheet';

/** Save the current view, and the viewer's own views to rename or delete. */
export function ViewSheet(props: ViewSheetProps) {
  const s = useViewSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID="contacts-views"
      label={t.crm.contacts.phone.views.title}
      title={t.crm.contacts.phone.views.title}
      scroll
    >
      <View style={{ gap: space[3], padding: space[4] }}>
        <Field
          label={t.crm.contacts.phone.views.name}
          value={s.name}
          onChangeText={s.setName}
          testID="view-name"
        />
        <ButtonRow>
          <Button
            label={s.renaming ? t.crm.contacts.phone.views.rename : t.crm.contacts.phone.views.save}
            onPress={s.save}
            busy={s.busy}
          />
          {s.renaming ? (
            <Button label={t.common.cancel} onPress={s.cancelRename} variant="ghost" />
          ) : null}
        </ButtonRow>
        {s.error ? <ErrorLine message={s.error} /> : null}
        <ActionRows rows={s.rows} />
      </View>
    </Sheet>
  );
}
