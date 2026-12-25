import type { Comment, GateFacts } from './gate.schemas.ts';

/** `gh pr diff` refuses a very large diff; git and the files endpoint are the ways around it. */
const READS_DIFF = /\bgh pr diff\b|\bgit diff\b|\/pulls\/\d+\/files\b/;
const VERDICT = '## Code review';

function diffRead({ log }: GateFacts): boolean {
  const blocks = log.flatMap((m) => m.message?.content ?? []);
  const failed = new Set(blocks.filter((b) => b.is_error === true).map((b) => b.tool_use_id));
  return blocks.some((b) => READS_DIFF.test(b.input?.command ?? '') && !failed.has(b.id));
}

const reviewerReported = ({ log }: GateFacts): boolean =>
  log.some((m) => m.tool_use_result?.status === 'completed');

const nobodyWorking = ({ log }: GateFacts): boolean =>
  (log.findLast((m) => m.subtype === 'background_tasks_changed')?.tasks ?? []).length === 0;

function verdictLeft({ issues, pulls, started, reviewer }: GateFacts): boolean {
  const own = (c: Comment): boolean => c.login === reviewer && c.created_at >= started;
  return pulls.some(own) || issues.some((c) => own(c) && c.body.includes(VERDICT));
}

interface Rule {
  met: (f: GateFacts) => boolean;
  missing: string;
}

const RULES: readonly Rule[] = [
  { met: diffRead, missing: 'nothing read the diff' },
  { met: reviewerReported, missing: 'no reviewer reported back' },
  { met: nobodyWorking, missing: 'reviewers were still working when the run ended' },
  { met: verdictLeft, missing: `it left no inline comment and no «${VERDICT}» comment` },
];

/** What a finished run lacks to count as a review; empty when it is one. */
export const missing = (f: GateFacts): string[] =>
  RULES.filter((rule) => !rule.met(f)).map((rule) => rule.missing);
