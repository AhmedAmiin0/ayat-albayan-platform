import { renderHook } from '@testing-library/react-native';
import { shape, type } from '../../../../theme';
import { useListRowTitle } from '../use-list-row-title';

const quietPlain = { linked: false, metaStrong: false };

test('plain: body size, semibold, no slop', async () => {
  const { result } = await renderHook(() => useListRowTitle(quietPlain));
  const body = { fontSize: type.size.body, fontFamily: type.ui[600] };
  expect(result.current.title).toMatchObject(body);
  expect(result.current.slop).toBe(0);
});

test('linked: lg bold header whose slop reaches the 44 pt target', async () => {
  const { result } = await renderHook(() => useListRowTitle({ linked: true, metaStrong: false }));
  const { title, slop } = result.current;
  expect(title).toMatchObject({ fontSize: type.size.lg, fontFamily: type.ui[700] });
  expect(type.lineHeight(type.size.lg) + 2 * slop).toBeGreaterThanOrEqual(shape.control.touch);
});

test('meta: the strong meta leads at full opacity, the quiet one steps back', async () => {
  const strong = await renderHook(() => useListRowTitle({ linked: false, metaStrong: true }));
  const quiet = await renderHook(() => useListRowTitle({ linked: false, metaStrong: false }));
  expect(strong.result.current.meta).toMatchObject({ fontSize: type.size.xs, opacity: 1 });
  expect(quiet.result.current.meta).toMatchObject({ fontSize: type.size['2xs'], opacity: 0.85 });
});
