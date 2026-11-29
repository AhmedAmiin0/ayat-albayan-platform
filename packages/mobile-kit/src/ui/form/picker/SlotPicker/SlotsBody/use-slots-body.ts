import { localDateIn } from '@ab/time';
import { useNoteStyle } from '../../use-note-style';
import { stateOf } from './slots-body.helpers';
import type { SlotsBodyProps } from './SlotsBody.types';

export function useSlotsBody({
  slots,
  tz,
  notBefore = '',
}: Pick<SlotsBodyProps, 'slots' | 'tz' | 'notBefore'>) {
  const note = useNoteStyle();
  const shown = (slots.data ?? []).filter(
    (s) => localDateIn(new Date(s.starts_at), tz) >= notBefore,
  );
  return { note, shown, state: stateOf(slots) };
}
