/** A picked file, its bytes ready for the signed upload. */
export interface ChatFilePick {
  mime: string;
  /** An ArrayBuffer: React Native uploads it reliably, a Blob it does not (payments/receipt.ts). */
  bytes: ArrayBuffer;
  size: number;
  /** The name the family sees on a PDF (1–200, no slashes). */
  filename: string;
}

/** The gallery, the camera (the pill's camera) or a PDF. */
export type ChatFileSource = 'image' | 'camera' | 'pdf';

export type ChatFileErrorCode = 'file_type' | 'file_too_large' | 'file_upload';

export interface SendFileInput {
  phone: string;
  file: ChatFilePick;
  /** The clientRequestId: one per picked file (rule 8: a replay returns the first row). */
  id: string;
  /** The academy's upload limit (useUploadMaxBytes); an image also stays within Meta's 5 MB. */
  maxBytes: number;
  /** The answered message must be our row of the same chat. */
  replyToMessageId?: string;
}
