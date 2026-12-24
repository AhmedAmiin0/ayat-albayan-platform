import type { z } from 'zod';
import type { WorkTaker } from '@/common/jobs/work/work.types';

/** One thing a taker makes, with everything around it faked. */
export interface TakerHarness<P extends z.ZodObject> {
  taker: WorkTaker<P>;
  /** The item of the thing as it stands now. */
  payload: z.infer<P>;
  /** Its steps, each with what makes it die there once: it throws, and what is stored stays. */
  cuts: Readonly<Record<string, () => void>>;
  /** The thing asked again, so `payload` is no longer the newest. */
  overtake(): void;
  /** What a person can see of it. */
  seen(): TakerSeen;
}

export interface TakerSeen {
  state: 'waiting' | 'made' | 'failed';
  /** Messages and notices this work caused. */
  told: number;
}

export type TakerHarnessFactory<P extends z.ZodObject> = () => TakerHarness<P>;
