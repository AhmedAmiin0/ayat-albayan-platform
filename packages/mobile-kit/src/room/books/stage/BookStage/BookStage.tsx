import type { BookStageProps } from './BookStage.types';
import { PdfFrame } from './PdfFrame';
import { TypedFrame } from './TypedFrame';
import { useBookStage } from './use-book-stage';

/** The shared book page in place of the room's videos (docs/74 PR B, docs/78 Part 1). */
export function BookStage(props: BookStageProps) {
  const s = useBookStage(props);
  if (s.at === null) return null;
  return s.at.book.typed === true ? (
    <TypedFrame room={props.room} pen={s.pen} at={s.at} font={props.font} />
  ) : (
    <PdfFrame room={props.room} pen={s.pen} at={s.at} />
  );
}
