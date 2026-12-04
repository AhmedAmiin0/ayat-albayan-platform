export interface WaveSeek {
  now: number;
  max: number;
  /** «0:13 / 1:05». */
  text: string;
  onStep: (delta: number) => void;
}

export interface WaveformProps {
  seed: string;
  /** 0–1 played. */
  progress: number;
  label: string;
  /**
   * A tap or the end of a drag (0–1 from the reading start); before loading it starts load + play.
   */
  onSeek: (fraction: number) => void;
  seek?: WaveSeek;
}

export type WaveformInput = Pick<WaveformProps, 'progress' | 'onSeek' | 'seek'>;
