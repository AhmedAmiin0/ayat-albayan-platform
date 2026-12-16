import { View } from 'react-native';
import { Button, ErrorLine, InlineConfirm, Note, space, t } from '@ab/mobile-kit';
import type { RoleActionsProps } from './RoleActions.types';

/** Save waits for a change; «restore defaults» asks first (docs/07 §9 inline confirm). */
export function RoleActions(props: RoleActionsProps) {
  const P = t.permissions.page;
  const M = t.permissions.mobile;
  return (
    <View style={{ gap: space[3], paddingTop: space[4], paddingHorizontal: space[4] }}>
      {props.dirty ? <Note>{M.unsaved}</Note> : null}
      {props.notice ? <Note alert>{props.notice}</Note> : null}
      {props.error ? <ErrorLine message={props.error} /> : null}
      <Button
        label={props.saving ? M.saving : P.save}
        onPress={props.onSave}
        disabled={!props.dirty}
        busy={props.saving}
      />
      {props.reset === 'offer' ? (
        <Button variant="secondary" label={P.reset} onPress={props.onAskReset} />
      ) : null}
      {props.reset === 'asking' ? (
        <InlineConfirm
          message={P.resetConfirm}
          confirmLabel={props.resetting ? M.resetting : P.reset}
          cancelLabel={P.cancel}
          tone="danger"
          busy={props.resetting}
          onConfirm={props.onReset}
          onCancel={props.onCancelReset}
        />
      ) : null}
    </View>
  );
}
