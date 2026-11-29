export interface SeekBarProps {
  position: number;
  duration: number;
  seek: (position: number) => void;
}
