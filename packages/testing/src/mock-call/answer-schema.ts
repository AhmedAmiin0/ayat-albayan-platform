import { z } from 'zod';
import type { AnswerParser } from './mock-call.types';

const schema = z.instanceof(z.ZodType);

/**
 * The schema the real call() parses an answer with; a route without a JSON body takes its answer
 * as given.
 */
const answerSchemaOf = z.union([
  z.object({ route: z.object({ response: schema }) }).transform(({ route }) => route.response),
  z.object({ schema }).transform((request) => request.schema),
  z.unknown().transform(() => z.unknown()),
]);

/** A misfit rejects as bad_response naming the path, as call() does (docs/62 part 1 §4). */
const strictParse: AnswerParser = (schema, body, path) => {
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  throw new Error(`bad_response ${path}`, { cause: parsed.error });
};

/**
 * A settle step that parses a given answer with the request's schema; an unanswered request stays
 * undefined, as a bare mock function answered.
 */
export const parseWith =
  (parse: AnswerParser = strictParse) =>
  (request: unknown, answer: unknown, path: string): unknown =>
    answer === undefined ? answer : parse(answerSchemaOf.parse(request), answer, path);

/** Without strict, the answer as the test gave it. */
export const givenAnswer = (_request: unknown, answer: unknown): unknown => answer;
