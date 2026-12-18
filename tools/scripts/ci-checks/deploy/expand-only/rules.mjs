// The destructive kinds in one statement, matched on how the statement starts: `revoke truncate`,
// `before truncate` triggers, `on delete cascade` or `alter publication … drop table` never count.
// A change to something no running code can know passes: a table created earlier in the same file,
// or a view, type, schema or function signature the same file creates.
import { createdFunction, replaced } from './signature.mjs';
import { splitTop } from './sql.mjs';

const DROP = new RegExp(
  String.raw`^drop (materialized view|table|view|function|procedure|type|schema) ` +
    String.raw`(?:if exists )?(.+?)(?: cascade| restrict)?$`,
);
const ALTER_TABLE = /^alter table (?:if exists )?(?:only )?([^\s*]+)\*? (.+)$/;
const ALTER_OTHER = /^alter (?!table |index |policy |trigger ).*\b(?:rename|set schema)\b/;
const TRUNCATE = new RegExp(
  String.raw`^truncate (?:table )?(?:only )?(.+?)` +
    String.raw`(?: restart identity| continue identity)?(?: cascade| restrict)?$`,
);
const CASCADE = /^drop .* cascade$/;
const TABLE = /^create (?:(?:temp|temporary|unlogged) )?table (?:if not exists )?([^\s(]+)/;
const MADE = {
  views: /^create (?:or replace )?(?:materialized )?view (?:if not exists )?([^\s(]+)/,
  types: /^create type ([^\s(]+)/,
  schemas: /^create schema (?:if not exists )?([^\s(]+)/,
};

// After COLUMN the next word is the column: `alter column type set default` sets a default on a
// column named type, it does not retype a column named column.
const COLUMN = String.raw`^alter (?:column \S+|(?!column )\S+) `;
const ADD_COLUMN = /^add (?!(?:constraint|primary key|unique|check|foreign key|exclude)\b)/;
const is = (pattern) => (action) => pattern.test(action);
const notNullWithoutDefault = (action) =>
  ADD_COLUMN.test(action) &&
  /\bnot null\b/.test(action) &&
  !/\b(?:default|generated)\b/.test(action);

const ACTIONS = [
  ['drop column', is(/^drop (?!constraint\b)/)],
  ['rename', is(/^(?:rename|set schema)\b/)],
  ['retype', is(new RegExp(String.raw`${COLUMN}(?:set data )?type\b`))],
  ['set not null', is(new RegExp(String.raw`${COLUMN}set not null\b`))],
  ['not null column', notNullWithoutDefault],
];

const KIND = {
  table: 'drop table',
  view: 'drop view',
  'materialized view': 'drop view',
  function: 'drop function',
  procedure: 'drop function',
  type: 'drop type',
  schema: 'drop schema',
};

const bare = (name) => name.replace(/^public\./, '').replace(/\*$/, '');
const allIn = (names, set) => names.every((name) => set.has(bare(name)));

const OWNED = {
  'drop table': (names, made) => allIn(names, made.tables),
  'drop view': (names, made) => allIn(names, made.views),
  'drop type': (names, made) => allIn(names, made.types),
  'drop schema': (names, made) => allIn(names, made.schemas),
  'drop function': (names, made) => names.every((item) => replaced(item, made.functions)),
};

function drop(words, made) {
  const hit = DROP.exec(words);
  if (hit === null) return [];
  const kind = KIND[hit[1]];
  return OWNED[kind](splitTop(hit[2]), made) ? [] : [kind];
}

function alterTable(words, made) {
  const hit = ALTER_TABLE.exec(words);
  if (hit === null || made.tables.has(bare(hit[1]))) return [];
  const kinds = (action) => ACTIONS.filter(([, test]) => test(action)).map(([kind]) => kind);
  return splitTop(hit[2]).flatMap(kinds);
}

function truncate(words, made) {
  const hit = TRUNCATE.exec(words);
  return hit === null || allIn(splitTop(hit[1]), made.tables) ? [] : ['truncate'];
}

const alterOther = (words) => (ALTER_OTHER.test(words) ? ['rename'] : []);
const cascade = (words) => (CASCADE.test(words) ? ['cascade'] : []);

const RULES = [drop, alterTable, alterOther, truncate, cascade];

/** The destructive kinds in one statement, given what the file made (`madeIn`, `tables`). */
export const kindsOf = (words, made) => RULES.flatMap((rule) => rule(words, made));

/** The table a statement creates, as a list of none or one. */
export const tablesCreated = (words) =>
  [TABLE.exec(words)?.[1]].filter((name) => name !== undefined).map(bare);

const namesMade = (list, pattern) =>
  new Set(
    list
      .map((words) => pattern.exec(words)?.[1])
      .filter((name) => name !== undefined)
      .map(bare),
  );

/** What the file creates anywhere in it: views, types, schemas and function signatures. */
export function madeIn(list) {
  const named = Object.entries(MADE).map(([key, pattern]) => [key, namesMade(list, pattern)]);
  const functions = list.map(createdFunction).filter((f) => f !== null);
  return { ...Object.fromEntries(named), functions };
}
