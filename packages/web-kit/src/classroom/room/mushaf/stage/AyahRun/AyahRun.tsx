import { ayahWords } from '@ab/client-core/mushaf';
import { AyahEnd } from '@ab/web-kit/classroom/room/mushaf/stage/AyahEnd';
import { PageWord } from '@ab/web-kit/classroom/room/mushaf/stage/PageWord';
import type { AyahRunProps } from './AyahRun.types';

/** One verse in the flowing text: its words, then its end mark. */
export function AyahRun({ room, pen, ayah }: AyahRunProps) {
  return (
    <>
      {ayahWords(ayah).map((w) => (
        <PageWord key={w.key} room={room} pen={pen} word={w.key} text={w.text} />
      ))}
      <AyahEnd room={room} pen={pen} surah={ayah.s} ayah={ayah.a} />
    </>
  );
}
