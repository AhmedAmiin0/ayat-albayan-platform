import { useEffect } from 'react';
import { t } from '../../../../lib/i18n/i18n';
import { useAnnounce } from '../../../screen/use-announce';
import type { BookRefusedProps } from './BookRefused.types';

/** As long as the web's toast. */
const SHOWN_MS = 5000;

export function useBookRefused({ onDone }: BookRefusedProps) {
  const message = t.bookRoom.toggle.refused;
  useAnnounce(message);
  useEffect(() => {
    const timer = setTimeout(onDone, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [onDone]);
  return { message };
}
