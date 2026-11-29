import { palette } from '../../../../theme';
import { menuRowStyle } from '../menu-row.helpers';

const look = menuRowStyle(palette.light);

test('a pressed row washes in sunk', () => {
  expect(look({ pressed: true })).toMatchObject({ backgroundColor: palette.light.sunk });
});

test('a row at rest is clear and at least 48 pt tall', () => {
  expect(look({ pressed: false })).toMatchObject({ backgroundColor: 'transparent', minHeight: 48 });
});
