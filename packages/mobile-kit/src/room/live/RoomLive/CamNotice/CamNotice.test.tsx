import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { CamOff } from '../../../model/mic';
import { CamNotice } from './CamNotice';
import { CamNoticeShowcase } from './CamNotice.showcase';

const P = t.mobileRoom.permission;
const C = t.mobileRoom.cam;

test('each problem has its line, its button and a cross, in both directions', async () => {
  await render(<CamNoticeShowcase />);
  for (const direction of ['rtl', 'ltr']) {
    const row = within(screen.getByTestId(`showcase-${direction}`));
    expect(row.getByText(P.camDenied)).toBeTruthy();
    expect(row.getAllByText(C.failed)).toHaveLength(2);
    expect(row.getByRole('button', { name: P.allowCam })).toBeTruthy();
    expect(row.getByRole('button', { name: P.openSettings })).toBeTruthy();
    expect(row.getByRole('button', { name: t.common.retry })).toBeEnabled();
    expect(row.getByRole('button', { name: C.opening, busy: true })).toBeTruthy();
    expect(row.getAllByRole('button', { name: t.common.close })).toHaveLength(4);
  }
});

test.each([
  ['denied', P.allowCam, 'fix'],
  ['blocked', P.openSettings, 'settings'],
  ['failed', t.common.retry, 'fix'],
] as const)('%s: its button does what helps', async (problem, label, way) => {
  const off: CamOff = { problem, trying: false, pressed: true, said: 1 };
  const does = { fix: jest.fn(), settings: jest.fn() };
  await render(
    <CamNotice off={off} onFix={does.fix} onSettings={does.settings} onClose={jest.fn()} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: label }));
  const pressed = Object.entries(does).filter(([, mock]) => mock.mock.calls.length > 0);
  expect(pressed.map(([name]) => name)).toEqual([way]);
});
