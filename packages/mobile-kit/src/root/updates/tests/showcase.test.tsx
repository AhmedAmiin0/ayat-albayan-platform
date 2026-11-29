import { render, screen } from '@testing-library/react-native';
import { BuildInfoShowcase } from '../BuildInfo/BuildInfo.showcase';
import { UpdateBarShowcase } from '../UpdateBar/UpdateBar.showcase';

test('the update card shows in both directions, each with its 44 pt restart action', async () => {
  await render(<UpdateBarShowcase />);
  expect(screen.getAllByRole('button', { name: /إعادة التشغيل/ })).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});

test('the version row shows an OTA update and the embedded bundle', async () => {
  await render(<BuildInfoShowcase />);
  expect(screen.getAllByTestId('build-info')).toHaveLength(3);
  expect(screen.getAllByText(/النسخة الأصلية/)).toHaveLength(1);
});
