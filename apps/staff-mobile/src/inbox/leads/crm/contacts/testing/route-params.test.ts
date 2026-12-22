import { importRouterMock } from './route-params';

test('the import router mock merges each setParams into the params it holds', () => {
  const mock = importRouterMock();
  mock.router.setParams({ id: 'a' });
  mock.router.setParams({ step: 'map' });
  expect(mock.mockParams.params).toEqual({ id: 'a', step: 'map' });
  expect(mock.router.canDismiss()).toBe(true);
});

test("the global setParams writes to the focused route, the screen's own to the screen", () => {
  const mock = importRouterMock();
  mock.mockParams.focused = { id: 'other' };
  mock.router.setParams({ id: 'a' });
  mock.useNavigation().setParams({ id: 'b' });
  expect(mock.mockParams.focused).toEqual({ id: 'a' });
  expect(mock.mockParams.params).toEqual({ id: 'b' });
});
