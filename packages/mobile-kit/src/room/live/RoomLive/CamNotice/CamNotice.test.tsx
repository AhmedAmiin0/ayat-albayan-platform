import { render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { CamNoticeShowcase } from './CamNotice.showcase';

test('each refusal has its line, its button and a cross, in both directions', async () => {
  await render(<CamNoticeShowcase />);
  for (const direction of ['rtl', 'ltr']) {
    const row = within(screen.getByTestId(`showcase-${direction}`));
    expect(row.getByText(t.mobileRoom.permission.camDenied)).toBeTruthy();
    expect(row.getByRole('button', { name: t.mobileRoom.permission.allowCam })).toBeTruthy();
    expect(row.getByRole('button', { name: t.mobileRoom.permission.openSettings })).toBeTruthy();
    expect(row.getAllByRole('button', { name: t.common.close })).toHaveLength(2);
  }
});
