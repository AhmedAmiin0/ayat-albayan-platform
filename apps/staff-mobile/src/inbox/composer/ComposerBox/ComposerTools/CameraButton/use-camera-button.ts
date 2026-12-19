import { usePickSend } from '@/inbox/composer/attach/use-pick-send';
import type { CameraButtonProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';

/** A photo taken now goes at once, as the paperclip's camera tile sends it. */
export function useCameraButton({ phone, onError }: CameraButtonProps) {
  const { pick, pending } = usePickSend(phone, onError);
  return { pending, shoot: () => void pick('camera') };
}
