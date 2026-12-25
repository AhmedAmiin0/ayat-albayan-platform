import { QueryClient } from '@tanstack/react-query';
import { salesKeys } from '@/core/lib/keys';
import {
  chosenOpen,
  openPackages,
  ownStudents,
  refreshFamily,
  withHeld,
  withOpenPackage,
} from './family';
import { familyOf, KID2, kid, openSub, PHONE, SUB } from '@/sales-subscribe/testing/fixtures';

test('open packages over all her students; the picked one, else the only one', () => {
  const other = openSub({ id: 'sub-2', student: { id: KID2, code: 'AB-0202', name: 'سلمى' } });
  const fam = familyOf(kid({ open: [openSub()] }), kid({ id: KID2, open: [other] }));
  const open = openPackages(fam);
  expect(open.map((o) => o.id)).toEqual([SUB, 'sub-2']);
  expect(openPackages(undefined)).toEqual([]);
  expect(chosenOpen(open, 'sub-2')?.id).toBe('sub-2');
  expect(chosenOpen(open, undefined)).toBeUndefined();
  expect(chosenOpen([openSub()], 'gone')?.id).toBe(SUB);
});

test('a held package stays among the open ones, with the figures of the last read that listed it', () => {
  const [seen, now] = [openSub({ due: 180 }), openSub({ due: 80 })];
  const other = openSub({ id: 'sub-2' });
  expect(chosenOpen(withHeld([now, other], seen), seen.id)).toBe(now);
  expect(withHeld([other], seen)).toEqual([seen, other]);
  expect(withHeld([other], undefined)).toEqual([other]);
});

test('a just-created package joins its student once; nothing cached stays nothing', () => {
  const fam = familyOf(kid(), kid({ id: KID2 }));
  const once = withOpenPackage(fam, openSub());
  expect(once?.students[0]?.open.map((o) => o.id)).toEqual([SUB]);
  expect(once?.students[1]?.open).toEqual([]);
  expect(withOpenPackage(once, openSub())?.students[0]?.open).toHaveLength(1);
  expect(withOpenPackage(undefined, openSub())).toBeUndefined();
});

test('her own students: a child listed through sales.renew_any (mine: false) is left out', () => {
  expect(ownStudents([kid(), kid({ id: KID2, mine: false })]).map((s) => s.id)).toEqual([kid().id]);
});

test('every chat’s list is old after a save; with no screen open only its own is read again', async () => {
  const mother = '+966501112224';
  const reads: string[] = [];
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  for (const phone of [PHONE, mother])
    await client.query({
      queryKey: salesKeys.family(phone),
      queryFn: () => {
        reads.push(phone);
        return familyOf(kid());
      },
    });
  reads.length = 0;
  refreshFamily(client, PHONE);
  await Promise.resolve();
  expect(client.getQueryState(salesKeys.family(mother))?.isInvalidated).toBe(true);
  expect(reads).toEqual([PHONE]);
});

test('a new package or payment also refreshes the student pages under the form', () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const page = ['sales', 'students', KID2];
  client.setQueryData(page, {});
  refreshFamily(client, PHONE);
  expect(client.getQueryState(page)?.isInvalidated).toBe(true);
});
