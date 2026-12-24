/** Where a file comes from on a phone. */
export type PickSource = 'gallery' | 'camera' | 'document';

/** What a screen lets the pickers offer. */
export interface PickOptions {
  /** The types the phone's own file list shows, such as «application/pdf». */
  documents: string[];
  /** Why the camera is needed and the button that opens it. */
  camera: { rationale: string; confirm: string };
}
