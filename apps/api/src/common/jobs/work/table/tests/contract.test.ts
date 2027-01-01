import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { workLanesContract } from '@/common/jobs/work/testing/work-lanes.contract';
import { workRestsContract } from '@/common/jobs/work/testing/work-rests.contract';
import { workTriesContract } from '@/common/jobs/work/testing/work-tries.contract';

workTriesContract('table', tableHarness);
workLanesContract('table', tableHarness);
workRestsContract('table', tableHarness);
