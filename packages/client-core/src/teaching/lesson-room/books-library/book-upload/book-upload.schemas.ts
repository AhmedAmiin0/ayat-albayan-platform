import { z } from 'zod';

/** Why a book was refused before it left the device, or why its upload failed after. */
export const BOOK_UPLOAD_PROBLEMS = ['type', 'too_large', 'failed'] as const;
export const bookUploadProblemSchema = z.enum(BOOK_UPLOAD_PROBLEMS);
export type BookUploadProblem = z.infer<typeof bookUploadProblemSchema>;

/** Where an accepted file is: its hash, its upload, then the server's render job. */
export const BOOK_UPLOAD_STAGES = ['hashing', 'uploading', 'processing'] as const;
export const bookUploadStageSchema = z.enum(BOOK_UPLOAD_STAGES);
export type BookUploadStage = z.infer<typeof bookUploadStageSchema>;
