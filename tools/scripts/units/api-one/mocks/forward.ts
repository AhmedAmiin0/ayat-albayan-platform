import type ts from 'typescript';
import type { TextEdit } from '../../components/model/model.types.ts';
import type { Binding, Declared, KitMock, MockKind } from './mocks.types.ts';
import { importEdit, objectEdit } from './mock-statements.ts';
import { MOCK } from './uses.ts';

const FORWARD: Record<MockKind, (local: string) => string> = {
  read: (local) => `${MOCK}.onRead(byPath((path: string) => ${local}(path)));`,
  write: (local) => `${MOCK}.onWrite(bySend((...args: unknown[]) => ${local}(...args)));`,
};

interface Forwarded {
  sf: ts.SourceFile;
  mocks: readonly KitMock[];
  locals: readonly Binding[];
  declared: readonly Declared[];
}

/**
 * Mocks a test uses where mockCall has no twin (handed to a helper, answered once) stay as they
 * are; call() forwards each request to them in the pair's positional form.
 */
export function forwardEdits({ sf, mocks, locals, declared }: Forwarded): TextEdit[] {
  const last = declared.map((d) => d.statement).toSorted((a, b) => b.pos - a.pos)[0];
  const at = last?.getEnd() ?? 0;
  const lines = [`const ${MOCK} = mockCall();`, ...locals.map((b) => FORWARD[b.kind](b.local))];
  const edits = [{ start: at, end: at, value: `\n${lines.join('\n')}` }, ...mocks.map(objectEdit)];
  return [...edits, ...importEdit(sf, edits)];
}
