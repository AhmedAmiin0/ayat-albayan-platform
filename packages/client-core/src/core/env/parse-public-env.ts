import type { z } from 'zod';

function describeIssue(issue: z.core.$ZodIssue): string {
  return `${issue.path.join('.')}: ${issue.message}`;
}

/**
 * Parses a build's public env once, at start-up. A bad value stops the app with every failing
 * variable named, instead of a request going to a wrong or empty origin later.
 */
export function parsePublicEnv<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  throw new Error(`Public env: ${parsed.error.issues.map(describeIssue).join('; ')}`);
}
