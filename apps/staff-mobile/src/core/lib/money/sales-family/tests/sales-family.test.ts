import { chosenOpen, openPackages, ownStudents, withOpenPackage } from '@/core/lib/money/sales-family';
import { familyOf, KID2, kid, openSub, SUB } from '@/sales-subscribe/testing/fixtures';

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

const openOf = (fam: ReturnType<typeof withOpenPackage>, index: number) =>
  fam?.students[index]?.open;

test('a just-created package joins its student once; nothing cached stays nothing', () => {
  const fam = familyOf(kid(), kid({ id: KID2 }));
  const once = withOpenPackage(fam, openSub());
  expect(openOf(once, 0)?.map((o) => o.id)).toEqual([SUB]);
  expect(openOf(once, 1)).toEqual([]);
  expect(openOf(withOpenPackage(once, openSub()), 0)).toHaveLength(1);
  expect(withOpenPackage(undefined, openSub())).toBeUndefined();
});

test('her own students: a child listed through sales.renew_any (mine: false) is left out', () => {
  expect(ownStudents([kid(), kid({ id: KID2, mine: false })]).map((s) => s.id)).toEqual([kid().id]);
});
