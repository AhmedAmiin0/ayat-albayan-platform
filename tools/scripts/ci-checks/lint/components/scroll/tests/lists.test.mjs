import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treeOf } from '../../tree.mjs';
import { crowdedRoutes } from '../lists.mjs';

const SW = 'apps/staff-web/src';
const ROUTE = `${SW}/routes/admin/things.tsx`;
const routeFile = `import { createFileRoute } from '@tanstack/react-router';
import { Page } from '@/features/things/Page';
export const Route = createFileRoute('/admin/things')({ component: ThingsRoute });
function ThingsRoute() {
  return <Page />;
}
`;
const page = (body, more = '') => `import { A } from './A';
import { B } from './B';
${more}
export function Page() {
  return (${body});
}
`;
const FILLED = (n) => `export function ${n}() {\n  return <DataTable fill rows={[]} />;\n}\n`;

const lists = (body, more) => {
  const tree = treeOf(
    new Map([
      [ROUTE, routeFile],
      [`${SW}/features/things/Page/index.ts`, "export { Page } from './Page';\n"],
      [`${SW}/features/things/Page/Page.tsx`, page(body, more)],
      [`${SW}/features/things/Page/A.tsx`, FILLED('A')],
      [`${SW}/features/things/Page/B.tsx`, FILLED('B')],
    ]),
  );
  return crowdedRoutes(tree).map((r) => r.lists);
};

test('two fill lists in one view fail through the route, the index and the imports', () => {
  assert.deepEqual(lists('<><A /><B /></>'), [2]);
});

test('lists in one TabPanel, a ternary or a lookup table count as one view', () => {
  assert.deepEqual(lists("<TabPanel>{t === 'a' && <A />}{t === 'b' && <B />}</TabPanel>"), []);
  assert.deepEqual(lists('<>{t ? <A /> : <B />}</>'), []);
  assert.deepEqual(lists('<>{{ a: <A />, b: <B /> }[t]}</>'), []);
});

test('x && A beside !x && B is one view; x && A beside y && B is two', () => {
  assert.deepEqual(lists('<>{x && <A />}{!x && <B />}</>'), []);
  assert.deepEqual(lists('<>{x && <A />}{y && <B />}</>'), [2]);
});

test('a list beside the tab panel still counts', () => {
  assert.deepEqual(lists('<><A /><TabPanel><B /></TabPanel></>'), [2]);
});

test('a list in a dialog, drawer or sheet is an overlay, not the view', () => {
  assert.deepEqual(lists('<><A /><EditDialog><B /></EditDialog></>'), []);
});

test('a centred TableBox is an empty state; a fill={false} table and a plain table pass', () => {
  assert.deepEqual(lists('<><A /><TableBox center><i /></TableBox></>'), []);
  assert.deepEqual(lists('<><A /><DataTable fill={false} /><DataTable /></>'), []);
  assert.deepEqual(lists('<><A /><TableBox center={none}><i /></TableBox></>'), [2]);
});

test('a list passed as a prop counts', () => {
  assert.deepEqual(lists('<Shell aside={<B />}><A /></Shell>'), [2]);
});
