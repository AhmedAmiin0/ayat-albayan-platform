import { HttpException } from '@nestjs/common';
import { z } from 'zod';
import { ValidationFailed, type IssueRef } from '@/common/http/validation-failed';

const MAX_ISSUES = 10;
const PATH_MAX = 100;
const CODE = /^[a-z][a-z0-9_]{0,59}$/;

// Parsed with zod, never read by hand: the thrown body is outside data. Only `path` and zod's
// issue `code` are kept; the issue `message` can quote a value and is dropped.
const objectBody = z.object({
  code: z.string().regex(CODE).optional(),
  message: z.string().regex(CODE).optional(),
});
const textBody = z
  .string()
  .regex(CODE)
  .transform((message) => ({ message, code: undefined }));
const bodySchema = z.union([objectBody, textBody]);

/** What activity_log.meta keeps of a refused request: the answer's code and the zod issues. */
interface ErrorMeta {
  error_code: string;
  issues?: IssueRef[];
}

const NO_BODY = { code: undefined, message: undefined };
const fallbackCode = (status: number): string => `http_${status}`;

/** A 5xx of a thrown non-HTTP error: its message may carry hosts or values, so only this label. */
const INTERNAL = 'internal_error';

const capped = (i: IssueRef): IssueRef => ({ code: i.code, path: i.path.slice(0, PATH_MAX) });

/** The zod issues of a failed parse (codes and paths), none for any other error. */
const issuesOf = (e: HttpException): IssueRef[] | undefined =>
  e instanceof ValidationFailed ? e.refs.slice(0, MAX_ISSUES).map(capped) : undefined;

function httpMeta(e: HttpException): ErrorMeta {
  const body = bodySchema.safeParse(e.getResponse());
  const parsed = body.success ? body.data : NO_BODY;
  const error_code = parsed.code ?? parsed.message ?? fallbackCode(e.getStatus());
  const issues = issuesOf(e);
  return issues ? { error_code, issues } : { error_code };
}

/**
 * The reason a 4xx/5xx was answered, durable in activity_log.meta (container logs are lost at each
 * deploy). Never a body value, a message or personal data.
 */
export function errorMeta(e: unknown): ErrorMeta {
  return e instanceof HttpException ? httpMeta(e) : { error_code: INTERNAL };
}
