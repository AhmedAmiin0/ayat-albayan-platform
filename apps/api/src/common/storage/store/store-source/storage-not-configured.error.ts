/** A MinIO read or write without a full MinIO config: an error, never a silent fallback. */
export class StorageNotConfigured extends Error {
  constructor() {
    super('storage_not_configured');
  }
}
