import { View } from 'react-native';
import { Button, ErrorLine, Note, t } from '@ab/mobile-kit';
import type { RoleActionsProps } from './RoleActions.types';
import { useRoleActions } from './use-role-actions';

/** The bar under the grants list: Save stays in reach however far the list scrolls. */
export function RoleActions(props: RoleActionsProps) {
  const v = useRoleActions();
  return (
    <View testID="role-save-bar" style={v.bar}>
      {props.dirty ? <Note>{t.permissions.mobile.unsaved}</Note> : null}
      {props.notice ? <Note alert>{props.notice}</Note> : null}
      {props.error ? <ErrorLine message={props.error} /> : null}
      <Button
        label={props.saving ? t.permissions.mobile.saving : t.permissions.page.save}
        onPress={props.onSave}
        disabled={!props.dirty}
        busy={props.saving}
      />
    </View>
  );
}
