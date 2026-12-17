import { StatusMark } from '@ab/web-kit/components/ui/surface/StatusMark';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './Ended.types';
import { useEnded } from './use-ended';

export function Ended(props: Props) {
  const { time } = useEnded(props);
  return (
    <div className="grid gap-1.5">
      <StatusMark tone="neutral" label={t.classroom.closedHint} />
      <p className="text-sm text-ink-2">{t.roomFlow.ended.card.replace('{time}', time)}</p>
    </div>
  );
}
