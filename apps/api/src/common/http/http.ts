import { NotFoundException } from '@nestjs/common';
import { pageQuery, toApiIssues } from '@ab/core';
import { z } from 'zod';
import { ValidationFailed } from './validation-failed';

// ponytail: module-local; lift to common/ once a second module needs the same helpers.

/**
 * Validates with a shared zod schema → 400 `{ message: 'validation_failed', issues }`, each issue
 * in the shared `apiIssueSchema` shape so clients word it as their own check would (docs/67).
 */
export function parseOrThrow<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = toApiIssues(result.error.issues);
  const refs = result.error.issues.map((i) => ({ path: i.path.join('.'), code: i.code }));
  throw new ValidationFailed({ message: 'validation_failed', issues }, refs);
}

const sentKeys = z.record(z.string(), z.unknown());

/**
 * Keeps only the keys the client actually sent. Shared `*UpdateSchema = create.partial()` still
 * applies defaults (a PATCH of the name alone would reset `status` to 'active').
 */
export function sentOnly<T extends object>(parsed: T, body: unknown): Partial<T> {
  const sentBody = sentKeys.safeParse(body);
  const sent = new Set(sentBody.success ? Object.keys(sentBody.data) : []);
  return Object.fromEntries(Object.entries(parsed).filter(([k]) => sent.has(k))) as Partial<T>;
}

export function orNotFound<T>(row: T | null): T {
  if (row === null) throw new NotFoundException();
  return row;
}

/** `?page=1&pageSize=25` (R-NFR-08: every list endpoint is paginated). */
export const pageQuerySchema = z.object(pageQuery({ size: 25 }));
export type PageQuery = z.output<typeof pageQuerySchema>;
