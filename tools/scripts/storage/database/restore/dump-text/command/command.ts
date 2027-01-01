import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { Answer } from './command.types.ts';
import { Red } from './red.ts';

// Node's own errors carry one: ENOENT, ERR_INVALID_ARG_TYPE.
const codedSchema = z.object({ code: z.string() });

const codeOf = (error: Error): string => {
  const { data } = codedSchema.safeParse(error);
  return data === undefined ? '' : ` ${data.code}`;
};

/** Where it happened, without the first lines of the stack: those are the message again. */
const placeOf = ({ stack = '' }: Error): string[] =>
  stack.split('\n').filter((line) => /^ {4}at [^\n]*\.ts:\d+:\d+\)?$/.test(line));

/** The log is public, and a message that is not ours may quote a row (JSON.parse does). */
function stopped(error: unknown): Answer {
  const fault = error instanceof Error ? error : new Error('no error was given');
  const lines =
    fault instanceof Red
      ? [`::error::${fault.message}`]
      : [`::error::unexpected fault: ${fault.name}${codeOf(fault)}`, ...placeOf(fault)];
  return { lines, red: true };
}

type Work = () => Answer | Promise<Answer>;

async function answerOf(work: Work): Promise<Answer> {
  try {
    return await work();
  } catch (error) {
    return stopped(error);
  }
}

/** Runs `work` when `url` (import.meta.url) is the program that was started. */
export async function command(url: string, work: Work): Promise<void> {
  // Through its real path: a program that does not know itself behind a link would end green.
  if (realpathSync(process.argv[1] ?? '.') !== fileURLToPath(url)) return;
  const { lines, red } = await answerOf(work);
  for (const line of lines) console.log(line);
  process.exitCode = red ? 1 : 0;
}
