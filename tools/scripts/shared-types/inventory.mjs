import { buildInventory } from './build.mjs';
import { formatReport } from './report.mjs';
import { readRepo } from './repo.mjs';

const root = new URL('../../../', import.meta.url).pathname;

console.log(formatReport(buildInventory(readRepo({ root }))));
