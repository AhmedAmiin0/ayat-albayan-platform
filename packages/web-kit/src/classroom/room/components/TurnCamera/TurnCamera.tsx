import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import { cn } from '@ab/web-kit/lib/utils';
import type { TurnCameraProps } from './TurnCamera.types';
import { LABEL, turnView } from './turn-camera.helpers';

/**
 * From the front camera to the back one and again, on one's own picture as in the app: a phone's
 * bar has no room left for it.
 */
export function TurnCamera(props: TurnCameraProps) {
  const view = turnView(props);
  if (!view) return null;
  return (
    <IconButton
      label={LABEL}
      title={LABEL}
      aria-busy={view.busy}
      aria-disabled={view.busy}
      onClick={view.onClick}
      className={cn(view.look.target, props.className)}
    >
      <RoomIcon name={view.sign} className={cn(view.look.sign, view.motion)} />
    </IconButton>
  );
}
