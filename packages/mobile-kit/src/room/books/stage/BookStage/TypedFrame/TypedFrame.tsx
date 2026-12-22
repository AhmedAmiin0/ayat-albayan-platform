import { LetterSheet } from '../../LetterSheet';
import { TypedPage } from '../../TypedPage';
import { BookFrame } from '../BookFrame';
import type { TypedFrameProps } from './TypedFrame.types';
import { useTypedFrame } from './use-typed-frame';

/** A typed book (docs/74 Phase 2): its verses, and the letter choice of a tapped word. */
export function TypedFrame(props: TypedFrameProps) {
  const f = useTypedFrame(props);
  return (
    <>
      <BookFrame room={props.room} pen={props.pen} count={f.count}>
        <TypedPage room={props.room} pen={props.pen} read={f.read} face={f.face} />
      </BookFrame>
      <LetterSheet pen={props.pen} book={f.read.book} face={f.face} />
    </>
  );
}
