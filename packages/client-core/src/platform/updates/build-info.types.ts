export interface BuildInput {
  version: string | null | undefined;
  buildNumber: string | null | undefined;
  updateId: string | null | undefined;
  createdAt: Date | null | undefined;
}

/** What the running app is made of; `updateId` is null while the embedded bundle runs. */
export interface RunningBuild {
  version: string;
  buildNumber: string;
  updateId: string | null;
  createdAt: Date | null;
}
