import { z } from 'zod';
import { id, instant } from '@ab/core';
import { wordRef } from '../../primitives';
import { schemeKey } from '../../schemes';
import { placeNo } from '../part';

/** One mistake. Its id is made on the device, so sending it twice adds nothing. */
export const examTap = z.strictObject({
  id: id(),
  place_no: placeNo,
  word: wordRef.nullable(),
  kind: schemeKey,
  made_at: instant,
  removed_at: instant.nullable(),
});
export type ExamTap = z.infer<typeof examTap>;
