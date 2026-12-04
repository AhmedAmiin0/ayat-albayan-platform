import { BackgroundJob } from '@/config/role/background-job/background-job';

@BackgroundJob({ name: 'test-no-shutdown' })
export class PlainJob {
  onApplicationBootstrap(): void {
    return undefined;
  }
}
