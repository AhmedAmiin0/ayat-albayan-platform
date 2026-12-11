import { z } from 'zod';

/** The report page's file kinds (ar.json reports.fileKind). */
const PDF_FILE_KINDS = ['image', 'pdf', 'audio'] as const;
export const pdfFileKindSchema = z.enum(PDF_FILE_KINDS);
export type PdfFileKind = z.infer<typeof pdfFileKindSchema>;
