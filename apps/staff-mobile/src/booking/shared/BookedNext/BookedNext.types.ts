import type { Href } from 'expo-router';

export interface BookedNextProps {
  /** The earliest lesson booked, if any. */
  firstStartsAt: string | null;
  onDone: () => void;
  next?: Href | null | undefined;
  makeup?: boolean | undefined;
}
