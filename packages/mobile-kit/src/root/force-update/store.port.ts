/** The installed binary's store build and its store page; only an adapter talks to the platform. */
export interface StorePort {
  /** The store build number (Android versionCode); null when it cannot be read. */
  build(): number | null;
  /** Opens the app's store page; rejects when the platform cannot. */
  open(): Promise<void>;
}

export type StoreAdapterKey = 'play' | 'none';
