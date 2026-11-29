import type { UpdatesPort } from '../updates.port';

export interface UpdateBarProps {
  /** Tests and the showcase; the app uses the platform's port. */
  port?: UpdatesPort;
}

export interface UpdateBarCardProps {
  onRestart: () => void;
}
