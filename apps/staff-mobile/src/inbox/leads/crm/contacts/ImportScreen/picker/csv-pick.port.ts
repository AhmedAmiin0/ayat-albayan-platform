/** A picked CSV as the upload sends it. */
export interface PickedCsv {
  name: string;
  size: number;
  base64: string;
}

/** The device's file picker for one CSV; null when the user backed out. */
export interface CsvPicker {
  pick: () => Promise<PickedCsv | null>;
}
