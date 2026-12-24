# Localization review package

The English source corpus is exported under `source/`. It includes the 750 active built-in quiz questions, 474 story text fields, and app interface/error copy. `bible-book-names.csv` contains the reference-name translations. Spanish and French Bible passage texts are already in `src/lib/bible/`.

For each CSV, keep the `id` column unchanged and translate only `source`. Preserve every `{n}` placeholder exactly. Keep Bible references and numeric values intact. The JSON files are reference snapshots; the CSV files are the translation review/import format.

Spanish and French drafts are generated locally with the installed Argos models. App text is not sent to a translation service. Review the CSV drafts before publishing changes; the importer refuses incomplete or mismatched rows. Admin pages remain English. Non-English games use built-in questions so unlocalized admin-authored questions are never shown to those players.

Regenerate the source package after player-facing source changes with:

```sh
node scripts/export-localization-source.cjs
```

Translate the source CSVs locally with the workspace's offline environment:

```sh
.translation-venv/Scripts/python.exe -u scripts/translate-localization.py
```

After reviewing the Spanish and French draft CSVs, build the application locale packs with:

```sh
node scripts/import-localization-drafts.cjs
```
