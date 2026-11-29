import { render, screen } from '@testing-library/react-native';
import type { UpdatesPort } from '../../updates.port';
import { BuildInfo } from '../BuildInfo';

const ID = '9f3c2a17-aaaa-4bbb-8ccc-1234567890ab';
const port = (running: ReturnType<UpdatesPort['running']>): UpdatesPort => ({
  fetchIfAvailable: async () => 'none',
  reload: async () => undefined,
  running: () => running,
});
const text = () => String(screen.getByTestId('build-info').props.children);
const strip = (s: string) => s.replace(/[⁨⁩]/g, '');

test('an OTA update: version, build, the first 8 characters of the id and the date', async () => {
  const createdAt = new Date('2026-11-28T09:30:00Z');
  await render(
    <BuildInfo port={port({ version: '0.8.0', buildNumber: '7', updateId: ID, createdAt })} />,
  );
  const lines = strip(text()).split('\n');
  expect(lines).toEqual([
    'الإصدار: 0.8.0',
    'رقم البناء: 7',
    'التحديث: 9f3c2a17',
    expect.stringMatching(/^تاريخ التحديث: .*2026/),
  ]);
});

test('the embedded bundle: «النسخة الأصلية» and no date line', async () => {
  await render(
    <BuildInfo
      port={port({ version: '0.8.0', buildNumber: '7', updateId: null, createdAt: null })}
    />,
  );
  const lines = strip(text()).split('\n');
  expect(lines).toEqual(['الإصدار: 0.8.0', 'رقم البناء: 7', 'التحديث: النسخة الأصلية']);
});

test('an unknown build number has no line', async () => {
  await render(
    <BuildInfo
      port={port({ version: '0.8.0', buildNumber: undefined, updateId: null, createdAt: null })}
    />,
  );
  expect(strip(text()).split('\n')).toEqual(['الإصدار: 0.8.0', 'التحديث: النسخة الأصلية']);
});

test('the text is selectable and has one spoken label', async () => {
  await render(
    <BuildInfo port={port({ version: '1', buildNumber: '2', updateId: null, createdAt: null })} />,
  );
  const node = screen.getByTestId('build-info');
  expect(node.props.selectable).toBe(true);
  expect(node.props.accessibilityLabel).toMatch(/^نسخة التطبيق\. /);
});
