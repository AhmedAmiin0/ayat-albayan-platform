import { readyScheme, type SchemeBody, type SchemeKind, type SchemePart } from '../schemes';

const NAMES = { ar: 'جزء', en: 'Part' };

const KIND: SchemeKind = {
  key: 'kind',
  names: NAMES,
  sign: 'ك',
  part: 'whole',
  cost: 4,
  free: 0,
  free_per: 'exam',
  tone: 'neutral',
  line: 'dotted',
};

/** The base scheme (100 points, mistake 2, helped 1) unless a test changes it. */
export class SchemeBuilder {
  private body: SchemeBody = readyScheme('basic').body;

  tapsPart(key: string, outOf: number): this {
    return this.part({ key, names: NAMES, out_of: outOf, by: 'taps' });
  }

  teacherPart(key: string, outOf: number): this {
    return this.part({ key, names: NAMES, out_of: outOf, by: 'teacher' });
  }

  kind(over: Partial<SchemeKind>): this {
    return this.with({ kinds: [...this.body.kinds, { ...KIND, ...over }] });
  }

  loseAfter(kind: string, count: number): this {
    return this.with({ lose_after: { kind, count } });
  }

  with(over: Partial<SchemeBody>): this {
    this.body = { ...this.body, ...over };
    return this;
  }

  build(): SchemeBody {
    return this.body;
  }

  private part(part: SchemePart): this {
    return this.with({ parts: [...this.body.parts, part] });
  }
}

export const aScheme = (): SchemeBuilder => new SchemeBuilder();
