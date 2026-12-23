/**
 * Lane L06: the runtime (fingerprint) the EAS build embeds must equal the one the runner computes
 * for an OTA. The build has the EAS file variable GOOGLE_SERVICES_JSON at a machine-specific path,
 * the runner none: @expo/fingerprint hashes that file by path, so the config ignores exactly it.
 */
interface HashSource {
  type: 'file' | 'contents';
  filePath?: string;
  id?: string;
}
interface FingerprintConfig {
  ignorePaths: string[];
  fileHookTransform?: (source: HashSource, chunk: string | null, isEnd: boolean) => unknown;
}
const saved = { ...process.env };

afterEach(() => {
  process.env = { ...saved };
});

const load = (file?: string): FingerprintConfig => {
  delete process.env.GOOGLE_SERVICES_JSON;
  Object.assign(process.env, file === undefined ? {} : { GOOGLE_SERVICES_JSON: file });
  let config: FingerprintConfig = { ignorePaths: [] };
  jest.isolateModules(() => {
    config = jest.requireActual<FingerprintConfig>('./fingerprint.config.cjs');
  });
  return config;
};

describe('fingerprint.config.cjs', () => {
  it('ignores nothing without a Firebase file (the runner, a preview without push)', () => {
    expect(load().ignorePaths).toEqual([]);
  });

  it('ignores the Firebase file EAS put outside the app, relative to the app', () => {
    const file = '/eas/environment-secrets/a1b2c3';
    const [ignored] = load(file).ignorePaths;
    expect(ignored).toMatch(/^(\.\.\/)+eas\/environment-secrets\/a1b2c3$/);
  });

  it('ignores a Firebase file inside the app by its own relative path', () => {
    expect(load('./google-services.json').ignorePaths).toEqual(['google-services.json']);
  });

  it('refuses an empty path (zod) rather than ignoring the app folder', () => {
    expect(() => load('')).toThrow();
  });
});

describe("the last build's translations (BUILD_I18N_DIR)", () => {
  /** The repo's own bundles stand in for the last build's (jest runs in this app's folder). */
  const dir = '../../packages/shared/i18n';

  /** What gets hashed of a source read in these chunks (the tool ends a file with null). */
  const hashed = (source: HashSource, chunks: string[]): string => {
    process.env.BUILD_I18N_DIR = dir;
    const hook = load().fileHookTransform;
    return [...chunks, null].map((c) => String(hook?.(source, c, c === null) ?? '')).join('');
  };

  it('is absent in a build, which hashes the translations it ships', () => {
    delete process.env.BUILD_I18N_DIR;
    expect(load()).not.toHaveProperty('fileHookTransform');
  });

  it.each(['ar', 'en'])("hashes the build's %s.json instead of today's", (language) => {
    const filePath = `../../packages/shared/i18n/${language}.json`;
    const built = jest.requireActual<object>(`@ab/shared/i18n/${language}.json`);
    expect(JSON.parse(hashed({ type: 'file', filePath }, ['{"new', '":1}']))).toEqual(built);
  });

  it('hashes every other source as it is, so a native change still gives a new runtime', () => {
    const plugin = '../../packages/mobile-kit/plugins/share-voice/app.plugin.ts';
    expect(hashed({ type: 'file', filePath: plugin }, ['a', 'b'])).toBe('ab');
    expect(hashed({ type: 'file', filePath: 'assets/i18n/ar.json' }, ['a'])).toBe('a');
    expect(hashed({ type: 'contents', id: 'expoConfig' }, ['{}'])).toBe('{}');
  });
});
