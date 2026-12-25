import type { AutomationRun, EndReason } from '../../../messaging';

const AT = '2027-01-02T08:00:00.000Z';

const BASE: AutomationRun = {
  id: 'a7100000-0000-4000-8000-000000000001',
  contact_id: 'a7100000-0000-4000-8000-000000000002',
  contact_name: 'عميل تجريبي',
  state: 'waiting',
  end_reason: null,
  next_step: 'step-1',
  is_test: false,
  started_at: AT,
  updated_at: AT,
};

interface RunBuilder {
  done: () => RunBuilder;
  endedBy: (reason: EndReason) => RunBuilder;
  test: () => RunBuilder;
  nameHidden: () => RunBuilder;
  build: () => AutomationRun;
}

/** One row of the run log: `aRun().endedBy('replied').build()`. */
export function aRun(row: AutomationRun = BASE): RunBuilder {
  const next = (over: Partial<AutomationRun>) => aRun({ ...row, ...over });
  return {
    done: () => next({ state: 'done', next_step: null }),
    endedBy: (reason) => next({ state: 'ended', end_reason: reason, next_step: null }),
    test: () => next({ is_test: true }),
    nameHidden: () => next({ contact_name: null }),
    build: () => row,
  };
}
