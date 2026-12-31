import { t } from '../../../../lib/i18n/i18n';
import { useRunAfter } from '../../../../lib/time/use-run-after';
import { useAnnounce } from '../../../screen/use-announce';
import type { BookRefusedProps } from './BookRefused.types';

/** As long as the web's toast. */
const SHOWN_MS = 5000;

export function useBookRefused({ onDone }: BookRefusedProps) {
  const message = t.bookRoom.toggle.refused;
  useAnnounce(message);
  useRunAfter(onDone, SHOWN_MS);
  return { message };
}
