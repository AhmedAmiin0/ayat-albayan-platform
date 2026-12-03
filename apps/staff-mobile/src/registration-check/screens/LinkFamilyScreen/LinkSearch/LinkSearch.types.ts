import type { RegistrationCheckQuery, RegistrationMatch } from '@ab/shared';
import type { useRegistrationCheck } from '@/registration-check/lib/registration-check';

export interface LinkSearchProps {
  query: string;
  search: RegistrationCheckQuery | null;
  check: ReturnType<typeof useRegistrationCheck>;
  onSearch: (q: string) => void;
  onPick: (m: RegistrationMatch | null) => void;
}
