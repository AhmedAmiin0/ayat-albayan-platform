import { targetIds } from './target-ids';

const assistants = [{ id: 'a1' }, { id: 'a2' }];

test('a chosen salesperson is the only target', () => {
  expect(targetIds('a2', assistants)).toEqual(['a2']);
});

test('none chosen: every listed salesperson', () => {
  expect(targetIds('', assistants)).toEqual(['a1', 'a2']);
});

test('none chosen and none listed: no target', () => {
  expect(targetIds('', [])).toEqual([]);
});
