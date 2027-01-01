import { z } from 'zod';

const specSchema = z.object({
  title: z.string(),
  file: z.string(),
  tests: z.array(z.object({ status: z.enum(['expected', 'skipped', 'flaky', 'unexpected']) })),
});
const suiteSchema = z.object({
  specs: z.array(specSchema),
  get suites() {
    return z.array(suiteSchema).optional();
  },
});

/** The part of Playwright's JSON report that says which test ended how. */
export const reportSchema = z.object({ suites: z.array(suiteSchema) });

export type RanSuite = z.infer<typeof suiteSchema>;
export type RanSpec = z.infer<typeof specSchema>;
