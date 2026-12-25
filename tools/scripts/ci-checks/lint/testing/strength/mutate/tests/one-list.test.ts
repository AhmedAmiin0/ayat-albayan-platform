import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isLogic } from '../../changes/logic-files.ts';
import { mutable } from '../mutable.ts';
import { patternsOf } from '../stryker-config.ts';

const root = fileURLToPath(new URL('../../../../../../../../', import.meta.url));

// Two lists say what holds no logic: this folder's own, which must work before anything is
// installed, and the one the mutation set-ups share (@ab/testing/stryker).
for (const name of ['core', 'money', 'schedule', 'time']) {
  test(`in ${name} the night run and the look at a pull request take the same files`, async () => {
    const folder = `${root}packages/${name}`;
    const files = execFileSync('git', ['ls-files', 'src'], { cwd: folder, encoding: 'utf8' })
      .split('\n')
      .filter((file) => file.endsWith('.ts'));
    const nightly = mutable(await patternsOf(folder), files);
    assert.deepEqual(
      nightly,
      files.filter((file) => isLogic(`packages/${name}/${file}`)),
    );
  });
}
