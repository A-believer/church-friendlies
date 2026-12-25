# Scripture sources

The passage viewer uses canon-only, chapter-and-verse JSON generated from these public-domain editions:

- English: King James Version, standardized 1769 text, from [eBible.org](https://ebible.org/details.php?id=eng-kjv). The KJV is public domain outside the United Kingdom; its historic UK printing patent is noted on the source page.
- Spanish: Reina-Valera 1909, from [eBible.org](https://ebible.org/bible/details.php?id=spaRV1909). eBible.org identifies this edition as public domain.
- French: Louis Segond 1910, from [eBible.org](https://www.ebible.org/details.php?id=fraLSG). eBible.org identifies this edition as public domain.

The source archives are USFM. `scripts/import-bible-usfm.cjs` imports the 66-book Protestant canon, removes USFM annotations and footnotes, and writes split testament files so the passage viewer only loads the selected language and testament on demand. Apocryphal books in the English source archive are not included in Scripture Trails.

To regenerate a corpus, download and extract the matching `*_usfm.zip` archive from each edition page into its own directory, then run `node scripts/import-bible-usfm.cjs <extracted-directory> src/lib/bible/<language>` for `en`, `es`, or `fr`.
