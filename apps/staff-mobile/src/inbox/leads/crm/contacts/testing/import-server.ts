import type { CrmImport, CrmImportSummary } from '@ab/shared';
import type { MockCall, SeenCall } from '@ab/testing/mock-call';
import { importOf, IMPORT_ID } from './import-fixture';

export const IMPORT_PATH = `/crm/contact-imports/${IMPORT_ID}`;

export const IMPORT_SUMMARY: CrmImportSummary = {
  rows: 3,
  created: 1,
  existing: 1,
  skipped: 0,
  invalid: 1,
  repeated: 0,
  no_phone: 1,
};

interface Served {
  upload: CrmImport;
  preview: CrmImport;
  run: CrmImport;
  /** What GET reads after the run answered; the run's own answer when not given. */
  afterRun: CrmImport;
}

const served = (given: Partial<Served>): Served => {
  const run = given.run ?? importOf({ status: 'running', summary: IMPORT_SUMMARY });
  return {
    upload: importOf(),
    preview: importOf({ status: 'previewed', summary: IMPORT_SUMMARY }),
    ...given,
    run,
    afterRun: given.afterRun ?? run,
  };
};

/** A write's answer, then what GET reads after it. */
type Turn = readonly [CrmImport | undefined, CrmImport];

const keyOf = (r: Pick<SeenCall, 'method' | 'path'>): string => `${r.method} ${r.path}`;

/**
 * The import routes as the server keeps them: each write answers the import as it now stands,
 * and the next GET of that import reads it.
 */
export function serveImport(api: MockCall, given: Partial<Served> = {}): void {
  const s = served(given);
  const answers = new Map<string, Turn>([
    ['POST /crm/contact-imports', [s.upload, s.upload]],
    [`PUT ${IMPORT_PATH}`, [s.preview, s.preview]],
    [`POST ${IMPORT_PATH}/run`, [s.run, s.afterRun]],
  ]);
  let now = s.upload;
  api.answer('GET', IMPORT_PATH, now);
  api.onWrite(async (request) => {
    const [answer, next]: Turn = answers.get(keyOf(request)) ?? [undefined, now];
    now = next;
    api.answer('GET', IMPORT_PATH, now);
    return answer;
  });
}
