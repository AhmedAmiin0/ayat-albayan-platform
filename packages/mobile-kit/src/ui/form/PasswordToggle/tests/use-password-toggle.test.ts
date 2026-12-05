import { renderHook } from '@testing-library/react-native';
import { palette } from '../../../../theme';
import { usePasswordToggle } from '../use-password-toggle';

test('the eye is struck through only once the text is shown', async () => {
  const { result: hidden } = await renderHook(() => usePasswordToggle(false));
  const { result: shown } = await renderHook(() => usePasswordToggle(true));
  expect(hidden.current.strike).toBe(false);
  expect(shown.current.strike).toBe(true);
});

test('a press washes the frame in lapis; at rest it is clear', async () => {
  const { result } = await renderHook(() => usePasswordToggle(false));
  expect(result.current.frame({ pressed: true }).backgroundColor).toBe(palette.light.lapisWash);
  expect(result.current.frame({ pressed: false }).backgroundColor).toBe('transparent');
});
