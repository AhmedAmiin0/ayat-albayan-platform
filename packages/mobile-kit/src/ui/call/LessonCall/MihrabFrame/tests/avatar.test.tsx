import { render, screen } from '@testing-library/react-native';
import { callScreen, callScreenSize } from '@ab/catalog';
import { MihrabFrame } from '../MihrabFrame';

const hidden = { includeHiddenElements: true };

test.each(['dark', 'light'] as const)('%s: the letter in its gold-ringed circle', async (s) => {
  const c = callScreen[s];
  await render(<MihrabFrame c={c} still letter="م" fit={1} />);
  const avatar = screen.getByTestId('call-avatar', hidden);
  expect(avatar).toHaveStyle({
    width: callScreenSize.avatar,
    backgroundColor: c.avatarFill,
    borderColor: c.avatarRing,
  });
  expect(screen.getByText('م', hidden)).toHaveStyle({ color: c.avatarLetter });
});

test('on a short screen the frame shrinks from its top and keeps its width', async () => {
  const { arch } = callScreenSize;
  await render(<MihrabFrame c={callScreen.dark} still letter="م" fit={0.7} />);
  expect(screen.getByTestId('mihrab-frame', hidden)).toHaveStyle({
    width: arch.width,
    height: arch.height * 0.7,
  });
  expect(screen.getByTestId('mihrab-scale', hidden)).toHaveStyle({
    transform: [{ scale: 0.7 }],
    transformOrigin: 'top',
  });
});
