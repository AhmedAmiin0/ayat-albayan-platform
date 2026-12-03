import { View } from 'react-native';
import { space } from '../../../../theme';
import { ErrorLine } from '../../../feedback/ErrorLine';
import { Button } from '../../../primitives/Button';
import type { FormFrameProps } from './FormFrame.types';
import { useFormFrame } from './use-form-frame';

/** The fields, every issue no field shows, then the one submit button of the form. */
export function FormFrame({ submitLabel, busyLabel, children, ...p }: FormFrameProps) {
  const frame = useFormFrame({ changesOnly: p.changesOnly, messages: p.messages });
  return (
    <View style={{ gap: space[4] }}>
      {children}
      {frame.lines.map((line) => (
        <ErrorLine key={line} message={line} />
      ))}
      <Button
        label={frame.busy ? (busyLabel ?? submitLabel) : submitLabel}
        variant={p.variant}
        accessibilityLabel={p.accessibilityLabel}
        busy={frame.busy}
        disabled={frame.off}
        onPress={frame.submit}
      />
    </View>
  );
}
