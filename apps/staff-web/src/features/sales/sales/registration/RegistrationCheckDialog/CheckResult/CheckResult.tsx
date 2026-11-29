import { FormAlert } from '@ab/web-kit';
import { RegistrationMatches } from '@/features/sales/sales/registration/RegistrationMatches';
import type { CheckResultProps } from './CheckResult.types';

export function CheckResult({ asked, failure, data }: CheckResultProps) {
  return (
    <div className="mt-4" aria-live="polite">
      {asked && failure && <FormAlert>{failure}</FormAlert>}
      {asked && data && <RegistrationMatches view={data} by={asked.by} />}
    </div>
  );
}
