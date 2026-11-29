import { runningBuild } from '@ab/client-core';
import { dateText } from '@ab/time';
import { phoneTz } from '../../../lib/clock/phone-tz';
import { locale } from '../../../lib/i18n/locale';
import { useTheme } from '../../../theme';
import { buildLines } from '../build-lines';
import { updatesPort } from '../updates.registry';
import type { BuildInfoProps } from './BuildInfo.types';

const DAY = { day: 'numeric', month: 'long', year: 'numeric' } as const;

export function useBuildInfo({ port = updatesPort() }: BuildInfoProps) {
  const { color } = useTheme();
  const build = runningBuild(port.running());
  const when = build.createdAt && dateText(build.createdAt, { tz: phoneTz(), locale }, DAY);
  return { lines: buildLines(build, when || null), ink: color.ink3 };
}
