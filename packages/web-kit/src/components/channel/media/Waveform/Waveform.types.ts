export interface Props {
  /** The message id: the same bars on every render (waveBars). */
  seed: string;
  position: number;
  duration: number;
  seek: (position: number) => void;
}
