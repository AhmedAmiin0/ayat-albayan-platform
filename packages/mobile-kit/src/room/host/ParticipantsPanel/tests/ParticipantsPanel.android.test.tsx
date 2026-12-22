import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { tile } from '../../../state/room-test-kit';
import { useHostPanel } from '../../use-host-panel';
import { ParticipantsPanel } from '../ParticipantsPanel';

// Android's sheet: jest resolves the iOS file by default.
jest.mock('../../../../ui/feedback/Sheet/Sheet', () =>
  jest.requireActual('../../../../ui/feedback/Sheet/Sheet.android'),
);

function Panel() {
  const input = { host: null, me: null, tiles: [tile()], onEnded: jest.fn() };
  const panel = useHostPanel({ ...input, endOpensAt: undefined });
  return (
    <ParticipantsPanel
      open
      panel={panel}
      presence={[]}
      onBrowser={jest.fn()}
      onClose={jest.fn()}
      board={null}
    />
  );
}

test('Android: the people list is the one scroll area, heading and footer outside', async () => {
  await render(<Panel />);
  expect(screen.queryByTestId('room-people-scroll')).toBeNull();
  const sheet = screen.getByTestId('room-people');
  expect(sheet).toHaveTextContent(new RegExp(`${t.classroom.people} · 1`));
  expect(sheet).toHaveTextContent(/Suhaila/);
  expect(screen.getByRole('button', { name: t.mobileRoom.openInBrowser })).toBeTruthy();
});
