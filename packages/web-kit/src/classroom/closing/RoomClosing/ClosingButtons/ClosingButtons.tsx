import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import type { ClosingButtonsProps } from './ClosingButtons.types';

/** Rejoin while it can work, over back, which leads when alone. */
export function ClosingButtons({ again, reload, onBack, busy }: ClosingButtonsProps) {
  const words = reload ? t.classroom.reload : t.classroom.rejoin;
  return (
    <div className="grid w-full gap-2.5">
      {again && (
        <Button type="button" size="lg" disabled={busy} onClick={again}>
          {!reload && <RoomIcon name="cam" />}
          {busy ? t.portal.joining : words}
        </Button>
      )}
      {onBack && (
        <Button type="button" size="lg" variant={again ? 'secondary' : 'primary'} onClick={onBack}>
          {t.mobileRoom.back}
        </Button>
      )}
    </div>
  );
}
