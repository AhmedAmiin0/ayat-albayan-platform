import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { tile } from '../../../state/room-test-kit';
import { fakeHostPanel } from '../../host-test-kit';
import { PersonRow } from '../PersonRow';

const C = t.classroom;
const of = (line: string) => line.replace('{name}', 'Suhaila');

test('a person shows their name and role; the local one is marked as you', async () => {
  const me = tile({ local: true, role: 'teacher' });
  await render(<PersonRow person={me} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.getByText(`Suhaila (${C.you})`)).toBeTruthy();
  expect(screen.getByText(C.roles.teacher)).toBeTruthy();
});

test('someone speaking says so; a silent one does not', async () => {
  const { rerender } = await render(
    <PersonRow person={tile({ speaking: true })} panel={fakeHostPanel()} presence={[]} />,
  );
  expect(screen.getByText(C.speaking)).toBeTruthy();
  await rerender(<PersonRow person={tile()} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.queryByText(C.speaking)).toBeNull();
});

test('without host powers the row has no buttons', async () => {
  await render(<PersonRow person={tile()} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('a host mutes the mic, stops the camera and asks to remove, each named by the person', async () => {
  const panel = fakeHostPanel({ canMute: () => true, canKick: () => true });
  const person = tile();
  await render(<PersonRow person={person} panel={panel} presence={[]} />);
  await fireEvent.press(screen.getByRole('button', { name: of(C.mute.micOf) }));
  expect(panel.mute).toHaveBeenCalledWith(person, 'microphone');
  await fireEvent.press(screen.getByRole('button', { name: of(C.mute.camOf) }));
  expect(panel.mute).toHaveBeenLastCalledWith(person, 'camera');
  await fireEvent.press(screen.getByRole('button', { name: of(C.kick.actionOf) }));
  expect(panel.askKick).toHaveBeenCalledWith(person);
});

test('the mic and camera powers are asked per source', async () => {
  const panel = fakeHostPanel({ canMute: (_p, source) => source === 'camera' });
  await render(<PersonRow person={tile()} panel={panel} presence={[]} />);
  expect(screen.queryByRole('button', { name: of(C.mute.micOf) })).toBeNull();
  expect(screen.getByRole('button', { name: of(C.mute.camOf) })).toBeTruthy();
});

test('a person with no known role has no role line', async () => {
  await render(<PersonRow person={tile({ role: null })} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.queryByText(C.roles.guest)).toBeNull();
});
