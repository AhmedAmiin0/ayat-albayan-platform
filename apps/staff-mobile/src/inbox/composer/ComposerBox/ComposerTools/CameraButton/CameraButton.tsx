import { CameraIcon, IconButton, t, useTheme } from '@ab/mobile-kit';
import type { CameraButtonProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { useCameraButton } from './use-camera-button';

export function CameraButton(props: CameraButtonProps) {
  const { color } = useTheme();
  const camera = useCameraButton(props);
  return (
    <IconButton label={t.inbox.composer.camera} disabled={camera.pending} onPress={camera.shoot}>
      <CameraIcon color={color.ink3} />
    </IconButton>
  );
}
