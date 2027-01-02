import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Card } from '@ab/web-kit/components/ui/surface/Card';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ContextHeader } from '@ab/web-kit/classroom/flow/ContextHeader';
import { RecordedNotice } from '@ab/web-kit/classroom/recordings/RecordedNotice';
import { BrowserQuestion, DeviceTroubles } from '@ab/web-kit/classroom/room/device-trouble';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import { CheckControls } from '@ab/web-kit/classroom/entry/CheckControls';
import { CheckPreview } from '@ab/web-kit/classroom/entry/CheckPreview';
import type { Props } from './DeviceCheck.types';
import { C, JOIN_BAR } from './device-check.helpers';
import { useDeviceCheck } from './use-device-check';

/**
 * A device that did not open offers a retry; consent line unless the room records nothing. On
 * phones the card's box goes, as the join bar can stay in sight only in the page's own column.
 */
export function DeviceCheck({ join, context, onJoin, onBack }: Props) {
  const { check } = useDeviceCheck({ join });
  return (
    <main className="flex min-h-dvh flex-col bg-page">
      <ContextHeader context={context} />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:content-center lg:items-center lg:gap-8">
        <section aria-label={C.title} className="grid gap-3">
          {check.asking && <BrowserQuestion />}
          <DeviceTroubles troubles={check.troubles} onRetry={check.retry} />
          <CheckPreview cam={check.cam.state} />
          <CheckControls check={check} />
        </section>
        <Card className="grid animate-fade-up gap-4 p-5 max-lg:contents">
          <div className="grid gap-1">
            <h2 className="text-2xl font-bold">{C.title}</h2>
            <p className="text-sm text-ink-2">{C.hint}</p>
          </div>
          {context?.presence}
          {join.recording !== 'off' && <RecordedNotice />}
          <p className="text-xs text-ink-2">{t.mobileRoom.remember}</p>
          <div className={JOIN_BAR}>
            <Button type="button" size="lg" onClick={() => onJoin(check.choice())}>
              <RoomIcon name="cam" />
              {t.mobileRoom.preview.join}
            </Button>
          </div>
          {onBack && (
            <Button type="button" variant="secondary" size="lg" onClick={onBack}>
              {t.mobileRoom.back}
            </Button>
          )}
        </Card>
      </div>
    </main>
  );
}
