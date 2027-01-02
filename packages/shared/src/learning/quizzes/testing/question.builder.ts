import type { QuestionKind, QuestionOf, QuestionPart } from '../questions';

export const text = (typed: string): QuestionPart => ({ t: 'text', text: typed });

const SAMPLES: { readonly [K in QuestionKind]: QuestionOf<K> } = {
  choice: {
    kind: 'choice',
    stem: [text('ما معنى الفلق؟')],
    choices: [text('الصبح'), text('الليل'), text('البحر')],
    right: 0,
  },
  pairs: {
    kind: 'pairs',
    stem: [],
    pairs: [
      { left: text('واحد'), right: text('1') },
      { left: text('اثنان'), right: text('2') },
      { left: text('ثلاثة'), right: text('3') },
    ],
  },
  order: { kind: 'order', stem: [], items: [text('الفجر'), text('الظهر'), text('العصر')] },
  verse: {
    kind: 'verse',
    ayah: '1:2',
    gaps: [{ word: '1:2:4', options: ['1:2:4', '1:2:3', '1:4:3'] }],
  },
  text: { kind: 'text', stem: [text('ما أركان الإسلام؟')], model: 'خمسة أركان' },
};

export const aQuestion = <K extends QuestionKind>(kind: K): QuestionOf<K> => SAMPLES[kind];
