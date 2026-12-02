import { fieldName } from './field-name';
import type { FormIssue } from './form.schemas';
import type { FormIssueWithPath, IsPlaced, RouteFormErrors } from './form.types';

type Groups = Record<string, FormIssue[]>;
type Named = readonly [string, FormIssueWithPath];

function grouped(named: readonly Named[]): Groups {
  const groups: Groups = {};
  for (const [name, issue] of named) groups[name] = [...(groups[name] ?? []), issue];
  return groups;
}

/** Issues on a mounted field go under it; a root one or one no field shows, to the form line. */
export function placeIssues(
  issues: readonly FormIssueWithPath[],
  isPlaced: IsPlaced,
): RouteFormErrors {
  const named = issues.map((issue): Named => [fieldName(issue.path), issue]);
  const shown = (name: string) => name !== '' && isPlaced(name);
  const fields = grouped(named.filter(([name]) => shown(name)));
  const form = grouped(named.filter(([name]) => !shown(name)));
  return Object.keys(form).length > 0 ? { fields, form } : { fields };
}

/** No issue, no errors: TanStack reads undefined as a passed check. */
export function toFormErrors(
  issues: readonly FormIssueWithPath[],
  isPlaced: IsPlaced,
): RouteFormErrors | undefined {
  return issues.length === 0 ? undefined : placeIssues(issues, isPlaced);
}
