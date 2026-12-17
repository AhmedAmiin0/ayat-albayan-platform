# Mushaf sources

Nothing here is fetched at build or test time; `SHA256SUMS` pins every byte.

## Quran text: Tanzil Uthmani 1.1

- File: `tanzil-uthmani-1.1.txt`, one ayah per line (6236 lines), the publisher's notice at the end.
- Publisher: Tanzil Project, https://tanzil.net (download page https://tanzil.net/download/).
- Licence: Creative Commons Attribution 3.0 with the publisher's terms in the file: verbatim
  copies may be copied and distributed, the text may not be changed, the source (Tanzil Project)
  must be shown with a link to tanzil.net, and the notice stays in every verbatim copy and is
  reproduced in files derived from it. The generated page files carry the credit line; the apps
  show «نص المصحف: مشروع تنزيل tanzil.net» under the page.
- Bytes: 1334737, sha256 `ac0724796cbbda0f4801470fbbd11d0f3c5802067bae0493466d0128b0c667af`,
  the same hash the publisher's download returned (`quranType=uthmani&outType=txt`).
- This download carries no pause marks (waqf signs); the generator keeps any it meets attached to
  the word before them, so a later file with marks keeps every word key.
- The first line of every surah but 1 and 9 begins with the basmala; the generator shows it as a
  heading and counts words from the first word after it.

## Font: Amiri Quran 1.003

- File: `AmiriQuran-Regular.ttf` from Google Fonts (`ofl/amiriquran`), built from
  https://github.com/aliftype/amiri release 1.003.
- Licence: SIL Open Font License 1.1 (`AmiriQuran-OFL.txt`), no Reserved Font Name: use,
  redistribution and conversion (woff2) are allowed; the licence travels with the font.
- `amiri-quran.woff2` is that TTF re-wrapped as WOFF2 (fontTools, same glyphs, 62376 bytes);
  the web apps load it. The TTF itself is served too, as `amiri-quran.ttf` beside it: the phone
  apps' font loaders (Android Typeface, iOS CoreText through expo-font) read TrueType, not woff2.
- Credit: «Amiri Quran © The Amiri Project Authors, SIL OFL 1.1».
- Every code point of the text above has a glyph in it (checked by `tests/font-coverage`).

## Not used: KFGQPC Uthmanic Hafs

The KFGQPC font's licence (embedded in the font) allows use, copying and distribution but forbids
modifying or altering it, which rules out our woff2 conversion; its text files carry no licence.
Its word numbering is still the reference for word keys: Tanzil and KFGQPC agree on the word count
of 6233 ayahs, and the three where KFGQPC writes one word (15:7:1 لوما, 27:20:4 مالي, 36:22:1 ومالي)
are joined by the generator, so keys match.
