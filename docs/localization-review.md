# Spanish and French localization review

Status: Spanish and French are enabled in the preview. Players select their language from the preferences menu; the choice is saved on that device. Admin routes stay in English.

The interface, built-in quiz bank, story library, generated story challenges, and push reminders have local Spanish and French drafts. The importer verifies every source row and protects numbered placeholders. The locale files were created with offline machine translation and still need a fluent speaker's editorial review.

## Bible passages

The passage viewer's five books are present in `src/lib/bible/rv1909-law.json` and `src/lib/bible/lsg1910-law.json`. The sources are public-domain Reina-Valera 1909 and Louis Segond 1910 editions. Chapter and verse structure is kept aligned with the existing English viewer.

| Reference | English KJV | Spanish RV1909 | French LSG1910 |
| --- | --- | --- | --- |
| Genesis 1:1 | In the beginning God created the heaven and the earth. | En el principio crió Dios los cielos y la tierra. | Au commencement, Dieu créa les cieux et la terre. |

The Spanish USFM source had two empty verse placeholders. They are filled from the same public-domain RV1909 text: Numbers 12:16 and the RV1909 verse 40 at the end of Numbers 29. French verse labels are kept as printed because some verse boundaries differ from KJV.

## Interface sample

| English | Spanish draft | French draft |
| --- | --- | --- |
| Language | Idioma | Langue |
| Choose language | Elegir idioma | Choisir la langue |
| Privacy | Privacidad | Confidentialité |
| Daily challenge | Desafío diario | Défi quotidien |
| Weekly leaderboard | Clasificación semanal | Classement hebdomadaire |
| Correct! | ¡Correcto! | Correct ! |
| Time up. | Se acabó el tiempo. | Temps écoulé. |

## Coverage

- 1,958 player-facing interface phrases, including metadata, accessibility labels, loading/error states, and generated status text.
- 1,000 built-in questions, their answer options, and references.
- 5 story books with 75 chapters and 527 text fields.
- 1,875 generated story challenges with 11,250 prompts, answer options, and explanations.
- Daily, weekly, and encouragement push reminders.

Untranslated custom questions are left out of Spanish and French game rounds. User and church names remain as entered. Machine-generated copy should be reviewed before it is treated as final editorial translation.

Run `npm run audit:locales` to check every phrase in the interface source against both the locale interface file and the runtime dictionary. Pass a report filename to save the full list of gaps and unchanged strings, for example `npm run audit:locales -- locale-audit.json`. Unchanged strings can be proper names or intentional English; the report cannot judge fluency, biblical accuracy, or theological nuance.
