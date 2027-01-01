import { BookCanvas } from '../../BookCanvas';
import { BookFrame } from '../BookFrame';
import type { PdfFrameProps } from './PdfFrame.types';
import { usePdfFrame } from './use-pdf-frame';

/** A PDF book: its signed page image under the marks. */
export function PdfFrame(props: PdfFrameProps) {
  const f = usePdfFrame(props);
  return (
    <BookFrame room={props.room} pen={props.pen} count={f.count}>
      <BookCanvas room={props.room} pen={props.pen} read={f.read} page={props.at.page} />
    </BookFrame>
  );
}
