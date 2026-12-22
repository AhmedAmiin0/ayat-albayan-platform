import { importRouterMock } from './route-params';

test('the import router mock merges each setParams into the params it holds', () => {
  const mock = importRouterMock();
  mock.router.setParams({ id: 'a' });
  mock.router.setParams({ step: 'map' });
  expect(mock.mockParams.params).toEqual({ id: 'a', step: 'map' });
  expect(mock.router.canDismiss()).toBe(true);
});
