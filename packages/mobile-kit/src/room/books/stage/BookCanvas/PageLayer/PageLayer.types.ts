import type { SignedBookPage } from '@ab/shared';
import type { RoomBooks } from '../../../room';

export interface PageLayerProps {
  room: RoomBooks;
  /** The drawn page: the layer draws in its pixels, scaled with the image. */
  page: SignedBookPage;
}
