// The files of one night as dump.sh and vault.sh leave them.
import { createHash } from 'node:crypto';

export const NAME = 'ayat-db-2026-12-18T0217Z';

const locked = (file: string, content: string): Record<string, string> => {
  const sum = createHash('sha256').update(content).digest('hex');
  return { [file]: content, [`${file}.sha256`]: `${sum}  ${file.split('/').at(-1) ?? ''}\n` };
};

export const theDump = (name = NAME): Record<string, string> =>
  locked(`backup/${name}.dump.age`, `locked dump of ${name}`);

export const theVault = (name = NAME): Record<string, string> =>
  locked(`vault/${name}.vault.age`, `locked vault of ${name}`);
