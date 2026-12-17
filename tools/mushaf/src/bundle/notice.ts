const PREAMBLE = [
  'The page files in this folder are derived from the Tanzil Quran Text (Uthmani, Version 1.1),',
  'https://tanzil.net, under the publisher notice below. The fonts amiri-quran.woff2 and',
  'amiri-quran.ttf are Amiri Quran (The Amiri Project Authors) under the SIL Open Font License',
  '1.1, in OFL.txt.',
].join('\n');

/** NOTICE.txt: the publisher's notice in full, as its terms ask of files derived from the text. */
export const noticeFile = (notice: string): string => `${PREAMBLE}\n\n${notice}`;
