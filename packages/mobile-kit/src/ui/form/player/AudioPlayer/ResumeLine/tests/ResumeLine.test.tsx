import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { ResumeLine } from '../ResumeLine';

const resume = { position: 30, from: 30, onStartOver: jest.fn() };

test('says where it resumes and starts over on a press', async () => {
  const startOver = jest.fn();
  await render(<ResumeLine {...resume} onStartOver={startOver} />);
  expect(screen.getByText(new RegExp(t.audioPlayer.resumeFrom.split('{at}')[0] ?? ''))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.audioPlayer.startOver }));
  expect(startOver).toHaveBeenCalledTimes(1);
});

test('hidden with no saved stop, or once played back to the start', async () => {
  const fresh = await render(<ResumeLine {...resume} from={0} />);
  expect(fresh.toJSON()).toBeNull();
  await fresh.rerender(<ResumeLine {...resume} position={0} />);
  expect(fresh.toJSON()).toBeNull();
});
