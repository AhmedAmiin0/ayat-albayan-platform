import type { GirlsAnswer, GirlsLineView, GirlsWords } from './girls-with-man.types';

/** The line over the whole list; absent with nobody to show and while the filter shows them. */
export function girlsLine(
  answer: GirlsAnswer,
  { isFilterOn, words }: GirlsLineView,
): string | undefined {
  const girls = isFilterOn ? 0 : (answer?.girls_with_man ?? 0);
  return girls > 0 ? words.withMan.replace('{n}', String(girls)) : undefined;
}

/** Men may teach girls too since the link was kept: the page then shows the whole list. */
export const isWomanFilterGone = (answer: GirlsAnswer, isFilterOn: boolean): boolean =>
  isFilterOn && answer?.girls_with_man === null;

/** Some teachers carry the title in their name already. */
const withoutTitle = (name: string): string => name.replace(/^أ[./]\s*/u, '');

export const manLine = (
  man: string | null | undefined,
  { hersNow }: Pick<GirlsWords, 'hersNow'>,
): string | undefined => (man ? hersNow.replace('{name}', withoutTitle(man)) : undefined);
