import { z } from 'zod';
import {
  endedLookSchema,
  endedOfferSchema,
  type EndedLook,
  type EndedOffer,
} from './room-reopen.schemas';
import type { EndedWords } from './room-reopen.types';

/** One look per offer, in the viewer's words, the same on the phone and the web. */
export const endedLooks = (w: EndedWords): Readonly<Record<EndedOffer, EndedLook>> =>
  z
    .record(endedOfferSchema, endedLookSchema)
    .readonly()
    .decode({
      reopen: { detail: w.teacherBody, label: w.reopen },
      retry: { detail: w.familyBody, label: w.retry },
      rejoin: { detail: w.reopened, label: w.rejoin },
      none: { detail: w.endedBody, label: null },
    });
