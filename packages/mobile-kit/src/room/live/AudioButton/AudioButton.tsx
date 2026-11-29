import { RoundButton } from '../../../ui';
import type { AudioButtonProps } from './AudioButton.types';
import { C, LOOK } from './audio-button.helpers';

/** Read out as the output name, not a toggle; a press steps to the next output the phone has. */
export function AudioButton({ output, onPress }: AudioButtonProps) {
  const look = LOOK[output ?? 'system'];
  return (
    <RoundButton
      label={look.label}
      accessibilityLabel={C.output.replace('{name}', look.label)}
      tone="plain"
      onPress={onPress}
      icon={(ink) => <look.Icon color={ink} />}
    />
  );
}
