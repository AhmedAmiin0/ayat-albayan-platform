import { AyahRun } from '@ab/web-kit/classroom/room/mushaf/stage/AyahRun';
import { SurahTitle } from '@ab/web-kit/classroom/room/mushaf/stage/SurahTitle';
import { cn } from '@ab/web-kit/lib/utils';
import type { PageTextProps } from './PageText.types';
import { usePageText } from './use-page-text';

/** The page as flowing, justified right-to-left text in the mushaf font. */
export function PageText(props: PageTextProps) {
  const { sections, slide } = usePageText(props);
  return (
    <div
      {...slide}
      lang="ar"
      dir="rtl"
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-4', slide.className)}
    >
      {sections.map((section) => (
        <section key={section.key} className="flex flex-col gap-3">
          {section.surah !== null && <SurahTitle surah={section.surah} />}
          {section.basmala !== null && (
            <p className="text-center font-mushaf text-h2 leading-loose text-ink">
              {section.basmala}
            </p>
          )}
          <p className="text-justify font-mushaf text-h2 leading-loose text-ink sm:text-h1">
            {section.ayat.map((ayah) => (
              <AyahRun key={`${ayah.s}:${ayah.a}`} room={props.room} pen={props.pen} ayah={ayah} />
            ))}
          </p>
        </section>
      ))}
    </div>
  );
}
