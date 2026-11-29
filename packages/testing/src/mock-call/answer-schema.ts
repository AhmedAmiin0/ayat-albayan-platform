import { z } from 'zod';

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

/**
 * A given answer parsed strictly, as call() does (docs/62 part 1 §4): a misfit rejects as
 * bad_response. An unanswered request stays undefined, as a bare mock function answered.
 */
export function parseAnswer(request: unknown, answer: unknown, path: string): unknown {
  if (answer === undefined) return answer;
  const parsed = answerSchemaOf.parse(request).safeParse(answer);
  if (parsed.success) return parsed.data;
  throw new Error(`bad_response ${path}`, { cause: parsed.error });
}

/** Without strict, the answer as the test gave it. */
export const givenAnswer = (_request: unknown, answer: unknown): unknown => answer;
