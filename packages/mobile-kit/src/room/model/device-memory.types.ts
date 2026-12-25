/** The kept device choice; no `cam`: the phone refused the camera, so it was never chosen. */
export interface DeviceChoice {
  mic: boolean;
  cam?: boolean | undefined;
}

/** The last device choice, kept on the phone: later joins skip the preview with it. */
export interface DeviceMemory {
  load: () => Promise<DeviceChoice | null>;
  save: (choice: DeviceChoice) => Promise<void>;
}
