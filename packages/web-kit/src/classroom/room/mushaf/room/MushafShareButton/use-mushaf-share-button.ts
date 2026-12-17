import { useMushafShareToggle } from '@ab/client-core/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MushafShareButtonProps } from './MushafShareButton.types';

export function useMushafShareButton({ room }: MushafShareButtonProps) {
  const share = useMushafShareToggle(room.mushaf);
  return { ...share, label: share.on ? t.mushaf.share.on : t.mushaf.share.start };
}
