import { View } from 'react-native';
import { Button, InlineConfirm, space, t } from '@ab/mobile-kit';
import type { RoleResetProps } from './RoleReset.types';

/** «Restore defaults» at the end of the list asks first (docs/07 §9 inline confirm). */
export function RoleReset(props: RoleResetProps) {
  const P = t.permissions.page;
  return (
    <View style={{ gap: space[3], paddingTop: space[4], paddingHorizontal: space[4] }}>
      {props.reset === 'offer' ? (
        <Button variant="secondary" label={P.reset} onPress={props.onAskReset} />
      ) : null}
      {props.reset === 'asking' ? (
        <InlineConfirm
          message={P.resetConfirm}
          confirmLabel={props.resetting ? t.permissions.mobile.resetting : P.reset}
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
