import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { fireEvent, screen } from '@testing-library/react-native';
import { queryClient, t } from '@ab/mobile-kit';
import { identityPaper, IDENTITY, myPapers, staffMe } from '@/account/staff/testing/papers.fixture';
import { profileFixture } from '@/test/account';
import { FakeBackend } from '@/test/backend';
import { seedPublicConfig } from '@/test/query';

beforeEach(resetApp);

test('the account → «my papers» → back to the account', async () => {
  seedPublicConfig(queryClient, { hr_enabled: true, hr_staff_file_enabled: true });
  const backend = new FakeBackend()
    .on('GET /me/profile', () => profileFixture)
    .on('GET /hr/me', () => staffMe({ state: 'complete' }))
    .on('GET /hr/me/papers', () => myPapers([identityPaper()]));
  const app = await renderApp({ url: '/more/account', backend });
  await fireEvent.press(await screen.findByText(t.hr.phone.papers.title));
  expect(app.pathname()).toBe('/more/account/papers');
  expect(await screen.findByText(IDENTITY.name_ar)).toBeTruthy();
  const [back] = screen.getAllByRole('button', { name: t.common.back }).slice(-1);
  await fireEvent.press(back ?? screen.getByRole('button', { name: t.common.back }));
  expect(app.pathname()).toBe('/more/account');
});
