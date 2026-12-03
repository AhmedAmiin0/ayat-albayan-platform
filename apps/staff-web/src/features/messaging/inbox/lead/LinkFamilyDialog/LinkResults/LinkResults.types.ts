import type { RegistrationCheckView, RegistrationMatch } from '@ab/shared';

export interface LinkResultsProps {
  picked: RegistrationMatch | null;
  linkError: string | null;
  searchError: string | null;
  view: RegistrationCheckView | undefined;
  onPick: (m: RegistrationMatch | null) => void;
}
