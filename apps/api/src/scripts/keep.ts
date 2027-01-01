import { text } from 'node:stream/consumers';
import { Logger } from '@nestjs/common';
import { run } from './keep/index';

// Inside a container that serves the api (docs/09 «Before and after a fill»):
//   node dist/scripts/keep.js record  > before.json    check sums of what people read
//   node dist/scripts/keep.js compare < before.json    names what differs since, never a value
// Exit 0 = same, 1 = something differs, 2 = could not tell.

// The logger writes to the standard output, and there it would end up inside the record.
Logger.overrideLogger(false);

const { argv, env, stdin } = process;

void run({ argv: argv.slice(2), env, stdin: () => text(stdin) }).then(({ code, out, err }) => {
  process.exitCode = code;
  process.stdout.write(out);
  process.stderr.write(err);
});
