import { useTheme } from '../../../../../theme';
import { Chevron } from '../../../../primitives/Chevron';
import { SquareButton } from '../../SquareButton';
import type { ArrowProps } from './Arrow.types';

export function Arrow({ label, to, onPress, disabled = false }: ArrowProps) {
  const { color } = useTheme();
  return (
    <SquareButton label={label} onPress={onPress} disabled={disabled}>
      <Chevron to={to} color={color.ink} />
    </SquareButton>
  );
}
