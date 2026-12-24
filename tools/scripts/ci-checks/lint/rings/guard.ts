// Usage (repo root): [GUARD_BASE=<base checkout>] pnpm guard:rings
// Nest reads a module's imports while the files load. Inside a loop one of them is still undefined,
// so the API type-checks and then does not start.
import { fileURLToPath } from 'node:url';
import { problemsOf, ringsIn } from './rings.ts';

const repo = fileURLToPath(new URL('../../../../..', import.meta.url)).replace(/\/$/, '');
const now = ringsIn(repo);
const base = process.env.GUARD_BASE === undefined ? now : ringsIn(process.env.GUARD_BASE);
const problems = problemsOf(now, base);

console.log(`rings: ${now.map((r) => r.length).join(', ') || 'none'}`);
if (problems.length > 0) now.forEach((r) => console.log(`  ${r.join('\n  ')}\n`));
problems.forEach((p) => console.log(`  ${p}`));
process.exitCode = problems.length > 0 ? 1 : 0;
