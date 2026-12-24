import { bullmqHarness } from '@/common/jobs/work/testing/bullmq-harness';
import { workLanesContract } from '@/common/jobs/work/testing/work-lanes.contract';
import { workRestsContract } from '@/common/jobs/work/testing/work-rests.contract';
import { workTriesContract } from '@/common/jobs/work/testing/work-tries.contract';

const url = process.env.WORK_QUEUE_TEST_URL ?? '';
const make = () => bullmqHarness(url);

workTriesContract('bullmq on a real store', make);
workLanesContract('bullmq on a real store', make);
workRestsContract('bullmq on a real store', make);
