import { FormAlert } from '@ab/web-kit';
import type { RenewalProblemsProps } from './RenewalProblems.types';

/** What stands in the way of every renewal message, in one alert. */
export function RenewalProblems({ id, problems }: RenewalProblemsProps) {
  if (problems.length === 0) return null;
  return (
    <div id={id}>
      <FormAlert>
        {problems.map((problem) => (
          <span key={problem} className="block">
            {problem}
          </span>
        ))}
      </FormAlert>
    </div>
  );
}
