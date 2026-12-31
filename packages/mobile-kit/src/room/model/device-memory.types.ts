/**
 * The kept device choice. No `cam`: the phone refused the camera, so it was never chosen. No `mic`:
 * an older version kept it off, maybe for one meeting only, so it is not chosen yet.
 */
export interface DeviceChoice {
  mic?: boolean | undefined;
  cam?: boolean | undefined;
}

/** The last device choice, kept on the phone: later joins skip the preview with it. */
export interface DeviceMemory {
  load: () => Promise<DeviceChoice | null>;
  save: (choice: DeviceChoice) => Promise<void>;
}
