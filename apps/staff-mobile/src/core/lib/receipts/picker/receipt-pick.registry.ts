import { expoPdfPicker } from './receipt-pick.expo.adapter';
import type { PdfPicker } from './receipt-pick.port';

/** The one PDF picker of the receipts. */
export const pdfPicker: PdfPicker = expoPdfPicker;
