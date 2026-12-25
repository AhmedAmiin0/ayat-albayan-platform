import type { StaffPaperError } from '@ab/shared';
import type { PgErrorMap } from '@/common/db/errors';
import { badRequest, conflict } from '@/common/http/errors';

const wrong = (code: StaffPaperError) => () => badRequest(code);

/** What staff_papers refuses whoever writes it (docs/81-hr.md §6). */
const SHARED = { paper_replaces: wrong('paper_replaces_other') };

export const ADD_ERRORS: PgErrorMap = {
  constraints: { staff_papers_path_key: wrong('paper_not_uploaded') },
  raised: { ...SHARED, paper_contract: wrong('paper_contract_needed') },
};

/** A contract paper ends with its contract, so accepting one never sets a day of its own. */
export const ACCEPT_ERRORS: PgErrorMap = {
  raised: { ...SHARED, paper_contract: wrong('paper_contract_day') },
};

export const KIND_ERRORS: PgErrorMap = {
  constraints: { staff_paper_kinds_name_key: () => conflict('paper_kind_name_taken') },
};
