import type { markedPageView } from '../marked-page.helpers';

export type PageMarksProps = Pick<ReturnType<typeof markedPageView>, 'viewBox' | 'rings' | 'bands'>;
