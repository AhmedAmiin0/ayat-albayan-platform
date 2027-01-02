import { TileAction } from '../../TileAction';
import type { CornerProps } from './Corner.types';
import { cornerAction } from './corner.helpers';

export function Corner(props: CornerProps) {
  const corner = cornerAction(props);
  if (!corner) return null;
  return (
    <TileAction
      label={corner.label}
      onPress={corner.onPress}
      busy={corner.busy}
      icon={(ink) => <corner.Icon color={ink} />}
    />
  );
}
