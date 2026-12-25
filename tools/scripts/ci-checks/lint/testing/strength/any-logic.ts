// Usage (repo root): node tools/scripts/ci-checks/lint/testing/strength/any-logic.ts <base ref>
// Says `logic=true` or `logic=false`: whether this branch changes a logic file. It needs no
// installed packages, so a pull request without one costs a few seconds of a machine.
import { changedSince } from './changes/changed-since.ts';
import { isLogic } from './changes/logic-files.ts';

const changes = changedSince(process.argv[2] ?? 'origin/develop');
console.log(`logic=${String(changes.some(({ file }) => isLogic(file)))}`);
