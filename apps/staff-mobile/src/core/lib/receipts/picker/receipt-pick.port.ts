/** A chosen PDF as the phone tells of it, not read yet. */
export interface PickedPdf {
  uri: string;
  name: string;
  /** Undefined where the phone does not say. */
  mime: string | undefined;
  size: number | undefined;
}

/** The device's file picker for one PDF; null when the user backed out. */
export interface PdfPicker {
  pick: () => Promise<PickedPdf | null>;
}
