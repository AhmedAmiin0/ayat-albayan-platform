import { render, screen } from '@testing-library/react-native';
import { LiquidGlass } from '../LiquidGlass.ios';

test('a clear capsule with the regular glass, filling its parent and taking no touches', async () => {
  await render(<LiquidGlass testID="glass" />);
  const fill = screen.getByTestId('glass', { includeHiddenElements: true });
  expect(fill).toHaveStyle({ position: 'absolute', top: 0, bottom: 0, pointerEvents: 'none' });
  const host = screen.getByTestId('liquid-host', { includeHiddenElements: true });
  expect(host.props.matchContents).toBe(false);
  expect(host).toHaveStyle({ position: 'absolute', top: 0, bottom: 0 });
  const capsule = screen.getByTestId('liquid-capsule', { includeHiddenElements: true });
  expect(capsule.props.modifiers).toEqual([
    { $type: 'foregroundStyle', params: 'clear' },
    { $type: 'glassEffect', params: { glass: { variant: 'regular' }, shape: 'capsule' } },
    { $type: 'accessibilityHidden', params: true },
  ]);
});

test('decorative: screen readers skip it', async () => {
  await render(<LiquidGlass testID="glass" />);
  expect(screen.queryByTestId('glass')).toBeNull();
});
