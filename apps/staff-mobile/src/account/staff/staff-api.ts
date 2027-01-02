import { myPaperCalls, paperMutations } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';

/** The signed-in person's own papers (/hr/me/papers…), 404 while the staff file is off. */
export const myPaperWrites = paperMutations(myPaperCalls(call), signedUpload);
