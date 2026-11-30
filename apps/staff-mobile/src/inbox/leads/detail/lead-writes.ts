import { leadWriteCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The admin's writes on one lead (status, reclassify, qualification, follow-up pause). */
export const leadWrites = leadWriteCalls(call);
