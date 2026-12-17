// docs/73 «Data delivery»: the phones read the page files and the font from the family web host
// at runtime; nothing of the text or the font may enter the JS bundle, the native build or OTA.
interface Dirent {
  name: string;
  parentPath: string;
  isFile(): boolean;
}
interface Fs {
  readdirSync(path: string, opts: { withFileTypes: true; recursive: true }): Dirent[];
  readFileSync(path: string, encoding: 'utf8'): string;
}
const fs = jest.requireActual<Fs>('fs');
declare const __dirname: string;
const ROOT = `${__dirname}/../../../../../../..`;
const SOURCES = ['packages/mobile-kit/src', 'apps/family-mobile/src', 'apps/staff-mobile/src'];
const CODE = /\.(?:ts|tsx|js)$/;
// Tests never reach a bundle (and this one names the files it looks for).
const TEST = /\.test\.tsx?$/;
const FILE = String.raw`(?:public\/mushaf|\/mushaf\/[0-9a-f]{10}\/|amiri|\.woff2|\.ttf)`;
const BUNDLED = new RegExp(
  String.raw`(?:from\s*|require\(\s*|import\(\s*)['"][^'"]*${FILE}[^'"]*['"]`,
);

const codeIn = (dir: string): string[] =>
  fs
    .readdirSync(`${ROOT}/${dir}`, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && CODE.test(e.name) && !TEST.test(e.name))
    .filter((e) => !e.parentPath.includes('node_modules'))
    .map((e) => `${e.parentPath}/${e.name}`);

test('the check catches a bundled page file or font', () => {
  expect(BUNDLED.test("import p from '../public/mushaf/f17a9d6e51/1.json';")).toBe(true);
  expect(BUNDLED.test("const f = require('./amiri-quran.ttf');")).toBe(true);
  expect(BUNDLED.test("import { x } from '@ab/client-core/mushaf';")).toBe(false);
});

test('no phone source imports a page file or the mushaf font', () => {
  const files = SOURCES.flatMap(codeIn);
  expect(files.length).toBeGreaterThan(100);
  const bundling = files.filter((f) => BUNDLED.test(fs.readFileSync(f, 'utf8')));
  expect(bundling).toEqual([]);
});
