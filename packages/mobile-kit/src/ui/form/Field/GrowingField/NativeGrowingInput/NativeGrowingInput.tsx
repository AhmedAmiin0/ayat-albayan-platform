import { TextInput } from '@expo/ui';
import { ExpoHost } from '../../../../surface/ExpoHost';
import type { GrowingFieldProps } from '../GrowingField.types';
import { useNativeGrowingInput } from './use-native-growing-input';

/** @expo/ui's vertical text field in the kit host, as tall as its text: the app's direction. */
export function NativeGrowingInput(props: GrowingFieldProps) {
  const input = useNativeGrowingInput(props);
  return (
    <ExpoHost matchContents={{ vertical: true }}>
      <TextInput {...input} />
    </ExpoHost>
  );
}
