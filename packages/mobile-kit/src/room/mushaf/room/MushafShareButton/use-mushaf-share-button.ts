import { useMushafStatus } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { MushafShareButtonProps } from './MushafShareButton.types';

export function useMushafShareButton({ room }: MushafShareButtonProps) {
  const { open } = useMushafStatus(room.mushaf);
  return {
    on: open,
    label: open ? t.mushaf.share.on : t.mushaf.share.start,
    toggle: () => (open ? room.mushaf.close() : room.mushaf.open()),
  };
}
