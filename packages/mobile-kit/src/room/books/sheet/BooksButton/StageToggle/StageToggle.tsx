import { View } from 'react-native';
import { Button } from '../../../../../ui';
import type { StageToggleProps } from './StageToggle.types';
import { useStageToggle } from './use-stage-toggle';

/** Hides the shared page for everyone, or shows it again: one short word, the rest is spoken. */
export function StageToggle(props: StageToggleProps) {
  const toggle = useStageToggle(props);
  if (toggle === null) return null;
  return (
    <View testID="stage-toggle">
      <Button
        label={toggle.label}
        accessibilityLabel={toggle.spoken}
        variant="secondary"
        onPress={toggle.press}
        icon={(ink) => <toggle.Icon color={ink} />}
      />
    </View>
  );
}
