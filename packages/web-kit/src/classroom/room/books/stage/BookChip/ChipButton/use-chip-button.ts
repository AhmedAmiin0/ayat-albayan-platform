import { openTitle, useBookStatus, useLessonBooks } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ChipButtonProps } from './ChipButton.types';

const C = t.bookRoom.chip;

/** The open book's title as the teacher's list names it, or the sheet's name until known. */
export function useChipButton({ room, access }: ChipButtonProps) {
  const { book } = useBookStatus(room.store);
  const list = useLessonBooks({ call: access.call, lessonId: access.lessonId, on: true });
  const title = openTitle(list.data?.books ?? [], book) ?? C.none;
  return { title, label: C.label.replace('{title}', title) };
}
