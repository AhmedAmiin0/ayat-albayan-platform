import { excludedWhy } from '../../components/cli/discover.ts';
import { rewriteClientTests } from '../client-tests/client-test-file.ts';
import { rewriteFactories } from '../factories/factory-file.ts';
import { rewriteMocks } from '../mocks/mock-file.ts';
import { rewriteSource } from '../source/source-file.ts';
import type { Found } from '../source/source.types.ts';
import type { Planned, Row, RowKind, SourceFile } from './cli.types.ts';

const SCOPE = /^(?:apps\/(?!api\/)[^/]+|packages\/[^/]+)\/src\/.+\.tsx?$/;
const TEST = /\.test\.tsx?$/;
const PAIR = /\b(?:apiFetch|apiSend|publicApiFetch|publicApiSend)\b/;
// client-core binds its endpoint factories to a client; core/http is that client itself.
const FACTORY_SCOPE = /^packages\/client-core\/src\/(?!core\/http\/).+\.ts$/;
const CLIENT = /\bApiClient\b/;

const isFactoryFile = ({ path, text }: SourceFile): boolean =>
  FACTORY_SCOPE.test(path) && !TEST.test(path) && CLIENT.test(text);

const factoriesOf = (file: SourceFile) =>
  isFactoryFile(file) ? rewriteFactories(file.path, file.text) : { text: file.text, found: [] };

const isClientTest = ({ path, text }: SourceFile): boolean =>
  FACTORY_SCOPE.test(path) && TEST.test(path) && CLIENT.test(text);

const clientTestsOf = (file: SourceFile) =>
  isClientTest(file) ? rewriteClientTests(file.path, file.text) : { text: file.text, found: [] };

/** The files the codemod reads: client code in apps (not the api) and packages. */
export const inScope = (path: string): boolean => SCOPE.test(path) && !path.endsWith('.d.ts');

const rowsOf = (path: string, kind: RowKind, found: readonly Found[]): Row[] =>
  found.map((f) => ({ path, kind, ...f }));

function planFile({ path, text }: SourceFile): { rows: Row[]; text: string } {
  const factories = factoriesOf({ path, text });
  const source = rewriteSource(path, factories.text);
  const clients = clientTestsOf({ path, text: source.text });
  const mocks = TEST.test(path)
    ? rewriteMocks(path, clients.text)
    : { text: clients.text, found: [] };
  return {
    rows: [
      ...rowsOf(path, 'call', [...factories.found, ...source.found]),
      ...rowsOf(path, 'test', [...clients.found, ...mocks.found]),
    ],
    text: mocks.text,
  };
}

function planOrExclude(file: SourceFile, excludes: ReadonlyMap<string, string>) {
  const why = excludedWhy(file.path, excludes);
  if (why === undefined) return planFile(file);
  const row: Row = { path: file.path, line: 0, kind: 'call', result: 'excluded', reason: why };
  return { rows: [row], text: file.text };
}

/** Every file naming the pair or binding a client-core factory: its rows and new text. */
export function planAll(
  files: readonly SourceFile[],
  excludes: ReadonlyMap<string, string>,
): Planned {
  const named = files.filter((f) => inScope(f.path) && (PAIR.test(f.text) || isFactoryFile(f)));
  const done = named.map((file) => ({ file, ...planOrExclude(file, excludes) }));
  return {
    rows: done.flatMap((d) => d.rows),
    files: new Map(done.filter((d) => d.text !== d.file.text).map((d) => [d.file.path, d.text])),
  };
}
