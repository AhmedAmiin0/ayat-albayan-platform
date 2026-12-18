// Function signatures, to tell a replace (a drop and a create of the same argument types in one
// file) from the drop of an old signature that the copies still on the old code may call. It fails
// closed: types match as written (int and integer differ), a create with more arguments does not
// replace the drop even when they have defaults, and a drop without an argument list never matches.
import { parenGroup, splitTop } from './sql.mjs';

const CREATE = /^create (?:or replace )?(?:function|procedure) ([^\s(]+) ?\(/;
const DROPPED = /^([^\s(]+) ?\((.*)\)$/;
const OUT = /^out /;
const MODE = /^(?:in|inout|variadic) /;
const DEFAULT = /\s*(?:\bdefault\b|=).*$/;

const unqualified = (text) => text.replace(/\bpublic\./g, '');

/** The input arguments as written, without their mode and default; OUT arguments are no input. */
const inputs = (list) =>
  splitTop(list)
    .filter((arg) => arg !== '' && !OUT.test(arg))
    .map((arg) => unqualified(arg.replace(DEFAULT, '').replace(MODE, '')));

/** `{ name, params }` of a statement that creates a function or procedure, or null. */
export function createdFunction(words) {
  const hit = CREATE.exec(words);
  if (hit === null) return null;
  return { name: unqualified(hit[1]), params: inputs(parenGroup(words, hit[0].length - 1)) };
}

/** A created parameter (`p_id uuid`) has the dropped type when it is that type or ends with it. */
const sameType = (param, type) => param === type || param.endsWith(` ${type}`);

const sameArguments = (types) => (created) =>
  created.params.length === types.length &&
  types.every((type, i) => sameType(created.params[i], type));

/** True when the file creates the dropped `name(types)` again with the same argument types. */
export function replaced(item, created) {
  const hit = DROPPED.exec(item);
  if (hit === null) return false;
  const name = unqualified(hit[1]);
  return created.filter((f) => f.name === name).some(sameArguments(inputs(hit[2])));
}
