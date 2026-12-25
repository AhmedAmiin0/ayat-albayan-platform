import { Button, t } from '@ab/web-kit';
import { problemText } from '@/features/crm/automations/api';
import type { ProblemListProps } from './ProblemList.types';

/** Why the draft cannot be published yet, each line jumping to its step. */
export function ProblemList({ problems, onJump }: ProblemListProps) {
  if (problems.length === 0) return null;
  return (
    <section
      aria-labelledby="automation-problems"
      className="grid gap-1 rounded-md border border-bad/40 bg-danger-soft p-3"
    >
      <h2 id="automation-problems" className="text-sm font-semibold text-bad">
        {t.crm.automations.problemsTitle}
      </h2>
      <ul className="grid gap-1 text-sm">
        {problems.map((p) => (
          <li
            key={`${p.problem}:${p.step_key ?? ''}`}
            className="flex flex-wrap items-center gap-2"
          >
            <span>{problemText(p)}</span>
            {p.step_key && (
              <Button variant="ghost" size="sm" onClick={() => onJump(p.step_key)}>
                {t.crm.automations.jumpTo}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
