import { View } from 'react-native';
import { t, Button, ButtonRow, ErrorLine, InlineConfirm, Note, space } from '@ab/mobile-kit';
import type { MetaAppActionsProps } from './MetaAppActions.types';
import { useMetaAppActions } from './use-meta-app-actions';

export function MetaAppActions(props: MetaAppActionsProps) {
  const actions = useMetaAppActions(props);
  if (actions.confirming) {
    return (
      <View style={{ gap: space[2], paddingHorizontal: space[4], paddingBottom: space[3] }}>
        <InlineConfirm
          message={t.metaApps.actions.deleteConfirm}
          confirmLabel={t.metaApps.actions.delete}
          cancelLabel={t.metaApps.actions.cancel}
          tone="danger"
          busy={actions.busy}
          onConfirm={actions.confirm}
          onCancel={actions.cancel}
        />
        {actions.error ? <ErrorLine message={actions.error} /> : null}
      </View>
    );
  }
  return (
    <View style={{ gap: space[2], paddingHorizontal: space[4], paddingBottom: space[3] }}>
      <ButtonRow>
        <Button
          variant="secondary"
          label={t.metaApps.actions.edit}
          accessibilityLabel={actions.editLabel}
          onPress={actions.edit}
        />
        <Button
          variant="danger"
          label={t.metaApps.actions.delete}
          accessibilityLabel={actions.deleteLabel}
          disabled={actions.inUse}
          onPress={actions.ask}
        />
      </ButtonRow>
      {actions.inUse ? <Note>{t.metaApps.errors.meta_app_in_use}</Note> : null}
    </View>
  );
}
