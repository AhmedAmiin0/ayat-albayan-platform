import { z } from 'zod';
import { schemeBody } from '../schemes';
import { examPart, placeNo } from './part';

/** The body of an oral exam. The scheme is a copy: an edit later never touches a result. */
export const examPlan = z.strictObject({ part: examPart, count: placeNo, scheme: schemeBody });
export type ExamPlan = z.infer<typeof examPlan>;
