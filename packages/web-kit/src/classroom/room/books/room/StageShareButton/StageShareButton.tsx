import { BooksButton } from '@ab/web-kit/classroom/room/books/room/BooksButton';
import { MushafShareButton } from '@ab/web-kit/classroom/room/mushaf/room/MushafShareButton';
import type { StageShareButtonProps } from './StageShareButton.types';

/** The leader's way to share a page: the books button with books on, else the mushaf's. */
export function StageShareButton({ mushaf, books }: StageShareButtonProps) {
  if (books?.canShare) return <BooksButton books={books} mushaf={mushaf} />;
  return <MushafShareButton room={mushaf} />;
}
