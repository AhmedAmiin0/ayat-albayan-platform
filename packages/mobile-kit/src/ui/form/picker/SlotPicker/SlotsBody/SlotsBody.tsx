import { t } from '../../../../../lib/i18n/i18n';
import { ErrorState } from '../../../../feedback/ErrorState';
import { AppText } from '../../../../primitives/AppText';
import { WeekSlots } from '../../WeekSlots';
import type { SlotsBodyProps } from './SlotsBody.types';
import { useSlotsBody } from './use-slots-body';

export function SlotsBody({ slots, tz, viewer, value, onPick, notBefore }: SlotsBodyProps) {
  const { note, shown, state } = useSlotsBody({ slots, tz, notBefore });
  if (state === 'error') {
    return <ErrorState message={t.booking.slotsError} onRetry={() => void slots.refetch()} />;
  }
  if (state === 'loading') return <AppText style={note}>{t.common.loading}</AppText>;
  return <WeekSlots slots={shown} tz={tz} viewer={viewer} value={value} onPick={onPick} />;
}
