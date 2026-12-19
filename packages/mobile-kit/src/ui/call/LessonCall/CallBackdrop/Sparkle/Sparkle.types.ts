import type { DimensionValue } from 'react-native';

/** Where one sparkle sits (a share of the screen) and when its twinkle starts (ms). */
export interface SparkleSpot {
  id: string;
  top: DimensionValue;
  start: DimensionValue;
  lead: number;
}

export interface SparkleProps {
  spot: SparkleSpot;
  color: string;
  still: boolean;
}
