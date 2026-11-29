import type { UpdatesPort } from '../updates.port';

export interface BuildInfoProps {
  /** Tests and the showcase; the app uses the platform's port. */
  port?: UpdatesPort;
}
