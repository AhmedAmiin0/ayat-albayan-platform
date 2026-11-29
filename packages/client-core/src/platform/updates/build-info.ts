import type { BuildInput, RunningBuild } from './build-info.types';

const SHORT_ID_LENGTH = 8;

export function shortUpdateId(id: string | null | undefined): string | null {
  return id ? id.slice(0, SHORT_ID_LENGTH) : null;
}

export function runningBuild(input: BuildInput): RunningBuild {
  const updateId = shortUpdateId(input.updateId);
  return {
    version: input.version ?? '',
    buildNumber: input.buildNumber ?? '',
    updateId,
    createdAt: updateId ? (input.createdAt ?? null) : null,
  };
}
