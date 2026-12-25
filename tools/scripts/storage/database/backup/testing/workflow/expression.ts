// GitHub's expressions, as far as db-backup.yml uses them. Anything else throws: a test must not
// pass because a word was read as empty.
import type { Scope, Token, Value } from './expression.types.ts';
import { tokensOf } from './tokens.ts';

const STATUS = /\b(success|failure|always|cancelled)\(\)/;

const numberOf = (value: Value): number => (value === '' ? 0 : Number(value));

function same(a: Value, b: Value): boolean {
  if (typeof a === typeof b) return String(a).toLowerCase() === String(b).toLowerCase();
  return numberOf(a) === numberOf(b);
}

const FUNCTIONS: Record<string, (scope: Scope, args: Value[]) => Value> = {
  always: () => true,
  cancelled: ({ cancelled }) => cancelled,
  success: ({ failed, cancelled }) => !failed && !cancelled,
  contains: (_, [search = '', item = '']) =>
    String(search).toLowerCase().includes(String(item).toLowerCase()),
};

const JOINS: Record<string, (a: Value, b: Value) => Value> = {
  '||': (a, b) => a || b,
  '&&': (a, b) => a && b,
  '==': same,
  '!=': (a, b) => !same(a, b),
};
/** From the loosest to the tightest. */
const LEVELS = [['||'], ['&&'], ['==', '!=']];

class Expression {
  private readonly tokens: Token[];
  private readonly source: string;
  private readonly scope: Scope;

  constructor(source: string, scope: Scope) {
    this.source = source;
    this.scope = scope;
    this.tokens = tokensOf(source);
  }

  value(): Value {
    const value = this.joined(0);
    if (this.tokens.length > 0) throw this.fault('more than one value');
    return value;
  }

  private joined(level: number): Value {
    const signs = LEVELS[level];
    if (!signs) return this.single();
    let value = this.joined(level + 1);
    while (this.isNext(signs)) {
      const join = JOINS[this.tokens.shift()?.text ?? ''];
      if (!join) throw this.fault('a sign without a meaning');
      value = join(value, this.joined(level + 1));
    }
    return value;
  }

  private single(): Value {
    const token = this.tokens.shift();
    if (!token) throw this.fault('a value is missing');
    const read = { text: () => token.text, word: () => this.named(token.text), sign: this.sign };
    return read[token.kind](token.text);
  }

  private readonly sign = (sign: string): Value => {
    const read = { '!': () => !this.single(), '(': () => this.enclosed() }[sign];
    if (!read) throw this.fault(`no value can start with «${sign}»`);
    return read();
  };

  private enclosed(): Value {
    const value = this.joined(0);
    this.take(')');
    return value;
  }

  private named(word: string): Value {
    if (!this.isNext(['('])) return this.scope.paths[word] ?? '';
    const run = FUNCTIONS[word];
    if (!run) throw this.fault(`the function ${word} is not known here`);
    this.take('(');
    return run(this.scope, this.args());
  }

  private args(): Value[] {
    const values: Value[] = [];
    while (!this.isNext([')'])) {
      if (values.length > 0) this.take(',');
      values.push(this.joined(0));
    }
    this.take(')');
    return values;
  }

  private isNext(signs: string[]): boolean {
    const [next] = this.tokens;
    return next?.kind === 'sign' && signs.includes(next.text);
  }

  private take(sign: string): void {
    if (!this.isNext([sign])) throw this.fault(`«${sign}» is missing`);
    this.tokens.shift();
  }

  private readonly fault = (what: string): Error => new Error(`${what} in «${this.source}»`);
}

/** A text with `${{ … }}` in it, as a step's env, a job's name or an output. */
export const render = (text: string, scope: Scope): string =>
  text.replaceAll(/\$\{\{(.*?)\}\}/gs, (_, source: string) =>
    String(new Expression(source, scope).value()),
  );

/** An `if:`. Without a status function GitHub puts `success() &&` in front of it. */
export function condition(text: string | undefined, scope: Scope): boolean {
  const source = (text ?? 'success()').replace(/^\$\{\{(.*)\}\}$/s, '$1');
  const whole = STATUS.test(source) ? source : `success() && (${source})`;
  return Boolean(new Expression(whole, scope).value());
}
