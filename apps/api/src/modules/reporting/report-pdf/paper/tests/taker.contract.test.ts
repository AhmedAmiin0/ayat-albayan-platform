import type { TakerSeen } from '@/common/jobs/work/testing/taker.contract.types';
import { takerContract } from '@/common/jobs/work/testing/taker.contract';
import {
  PAYLOAD,
  paperWorld,
} from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';

const STATE: Record<string, TakerSeen['state']> = { ready: 'made', failed: 'failed' };

takerContract('report.paper', () => {
  const { w, taker, edit } = paperWorld();
  return {
    taker,
    payload: PAYLOAD,
    cuts: {
      print: () => w.breaks.add('print'),
      store: () => w.breaks.add('store'),
      tell: () => w.breaks.add('tell'),
      ready: () => w.breaks.add('ready'),
    },
    overtake: () => {
      w.row.status = 'rendering';
      edit('second');
    },
    seen: () => ({ state: STATE[w.row.status] ?? 'waiting', told: w.sent.size }),
  };
});
