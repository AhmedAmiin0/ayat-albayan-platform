/** The report page's file kinds (ar.json reports.fileKind). */
export type PdfFileKind = 'image' | 'pdf' | 'audio';

/** One teacher file as the PDF lists it. */
export interface PdfFile {
  /** 1-based, oldest first: the number the report page gives the same file. */
  n: number;
  kind: PdfFileKind;
  /** Megabytes, one decimal, Western digits. */
  mb: string;
  /** Absolute: Chromium makes only absolute hrefs clickable in a PDF. */
  url: string;
}

/** A report_attachments row as the report PDF reads it. */
export interface PdfAttachmentRow {
  id: string;
  mime: string;
  size: number;
  created_at: string;
}
