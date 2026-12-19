import { render, screen } from '@testing-library/react-native';
import { callScreen, callScreenSize } from '@ab/catalog';
import { MihrabFrame } from '../MihrabFrame';

test.each(['dark', 'light'] as const)('%s: the letter in its gold-ringed circle', async (s) => {
  const c = callScreen[s];
  await render(<MihrabFrame c={c} still letter="م" avatarLabel="صورة محمد" />);
  const avatar = screen.getByRole('image', { name: 'صورة محمد' });
  expect(avatar).toHaveStyle({
    width: callScreenSize.avatar,
    backgroundColor: c.avatarFill,
    borderColor: c.avatarRing,
  });
  expect(screen.getByText('م')).toHaveStyle({ color: c.avatarLetter });
});
