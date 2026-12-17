import { z } from 'zod';
import { asciiDigits } from '@ab/core';

// The report page's WhatsApp code: a viewer who is not signed in asks for a code sent to the
// family's phone ON FILE, never a typed number. A teacher's phone is for admins only (docs/21),
// so the page never offers it, even masked.

export const REPORT_CODE_TARGETS = ['family'] as const;
export type ReportCodeTarget = (typeof REPORT_CODE_TARGETS)[number];

/** POST /public/report-pages/:publicId/code */
export const reportCodeRequestSchema = z.object({ to: z.enum(REPORT_CODE_TARGETS) });
/** The 6-digit WhatsApp code; Arabic-Indic digits and spaces folded (as sign-in's loginCode). */
const reportCode = z
  .string()
  .transform((s) => asciiDigits(s).replace(/\s/g, ''))
  .pipe(z.string().regex(/^\d{6}$/, 'invalid_code'));

/** POST /public/report-pages/:publicId/verify */
export const reportCodeVerifySchema = z.object({ code: reportCode });

/** GET /public/report-pages/:publicId/access: where a code may go, each number masked. */
export const reportAccessViewSchema = z.object({
  /** false while codes cannot go out (no pepper, the template or the send gate). */
  available: z.boolean(),
  to: z.array(z.object({ to: z.enum(REPORT_CODE_TARGETS), masked: z.string() })),
});

export type ReportCodeRequest = z.infer<typeof reportCodeRequestSchema>;
export type ReportCodeVerify = z.output<typeof reportCodeVerifySchema>;
export type ReportAccessView = z.infer<typeof reportAccessViewSchema>;

// The teacher link's attachment answers, parsed by the page (rule 12).

/** POST …/attachments/upload-url: where to PUT the file (SignedUpload). */
export const signedUploadSchema = z.object({
  bucket: z.string(),
  path: z.string(),
  token: z.string(),
  signed_url: z.string(),
});

/** GET …/attachments/:id/url (SignedDownload). */
export const signedDownloadSchema = z.object({ url: z.url(), expires_at: z.string() });

/** POST …/attachments: the registered file (ReportAttachmentView). */
export const reportAttachmentViewSchema = z.object({
  id: z.string(),
  storage_path: z.string(),
  mime: z.string(),
  size: z.number(),
  created_at: z.string(),
});
