import { z } from 'zod';
import { workLane } from './work.schemas';

/** How many items of a lane may be in hand at once, over every process. */
export const AT_ONCE = z.record(workLane, z.int().positive()).readonly().decode({
  /** One browser prints one paper; more needs memory the worker does not have. */
  paper: 1,
});
