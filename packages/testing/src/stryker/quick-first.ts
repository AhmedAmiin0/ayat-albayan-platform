import { relative } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

const UNKNOWN = { failed: false, duration: 0 };

function costOf({ failed, duration } = UNKNOWN): number {
  if (failed) return 0;
  return duration || Number.MAX_SAFE_INTEGER;
}

/**
 * A mutation run stops at the first red test, and vitest starts with its longest file. This order
 * starts with the file that was red last, then the shortest: a slow one runs only for a mistake
 * that the others miss.
 */
export class QuickFirst extends BaseSequencer {
  override sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { cache, config } = this.ctx;
    const cost = ({ project, moduleId }: TestSpecification): number =>
      costOf(cache.getFileTestResults(`${project.name}:${relative(config.root, moduleId)}`));
    return Promise.resolve([...files].sort((a, b) => cost(a) - cost(b)));
  }
}
