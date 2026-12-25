import { OBJECTS, TEXT } from './list.mjs';
import { broken } from './texts.mjs';
let bad = 0;
for (const change of TEXT) try { broken(change); } catch (e) { bad += 1; console.log(e.message); }
const ids = [...TEXT, ...OBJECTS].map((c) => c.id);
console.log(`${ids.length} breaks, ${ids.length - new Set(ids).size} double, ${bad} do not fit`);
if (process.argv[2]) console.log(broken(TEXT.find((c) => c.id === process.argv[2])));
