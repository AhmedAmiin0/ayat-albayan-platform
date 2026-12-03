import { z } from 'zod';
import type { IssuesText } from './form.types';

// The form part of the submit check's result: issues no mounted field shows, by path.
const formLineSchema = z.record(z.string(), z.array(z.unknown()));

const isText = (line: string | undefined): line is string => line !== undefined;

/** One text per path of the form part of a submit error, for the frame's form line. */
export function formLines(submitError: unknown, text: IssuesText): string[] {
  const issues = formLineSchema.safeParse(submitError).data ?? {};
  return Object.values(issues).map(text).filter(isText);
}
