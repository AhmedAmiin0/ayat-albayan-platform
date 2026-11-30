import { AppText, ErrorState, t, type, useTheme } from '@ab/mobile-kit';
import type { SlotsQuery } from '@/booking/trial/components/SlotStep/SlotStep.types';

/** Loading, a failed read (retry) or no free start at all. */
export function SlotsStatus({ slots, empty }: { slots: SlotsQuery; empty: boolean }) {
  const { color } = useTheme();
  const note = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 };
  if (slots.isError)
    return <ErrorState message={t.booking.slotsError} onRetry={() => void slots.refetch()} />;
  if (slots.isPending) return <AppText style={note}>{t.common.loading}</AppText>;
  return empty ? <AppText style={note}>{t.booking.mobile.noSlots}</AppText> : null;
}
