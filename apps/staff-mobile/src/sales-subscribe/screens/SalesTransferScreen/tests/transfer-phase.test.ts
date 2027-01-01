import { familyOf, openSub } from '@/sales-subscribe/testing/fixtures';
import {
  standing,
  transferPhase,
} from '@/sales-subscribe/screens/SalesTransferScreen/transfer-phase';

const sub = openSub();
const read = { data: familyOf(), isError: false, entered: false, packages: [sub], done: undefined };

test('a failed read: the error page, unless something is entered', () => {
  expect(transferPhase({ ...read, isError: true })).toBe('failed');
  expect(transferPhase({ ...read, isError: true, entered: true })).toBe('owed');
  expect(transferPhase({ ...read, data: undefined })).toBe('loading');
  expect(transferPhase({ ...read, packages: [] })).toBe('nothing');
});

test('a package that left the list is gone, and its cancel goes with it', () => {
  const unused = openSub({ paid: 0 });
  expect(standing([unused], { sub: unused, bind: {} })).toEqual({ gone: false, cancellable: true });
  expect(standing([], { sub: unused, bind: {} })).toEqual({ gone: true, cancellable: false });
  const bind = { phone: '+966500000000' };
  expect(standing([unused], { sub: unused, bind })).toEqual({ gone: false, cancellable: false });
  expect(standing([], { sub: undefined, bind: {} })).toEqual({ gone: false, cancellable: false });
});
