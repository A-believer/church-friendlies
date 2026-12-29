# Question quality review

## Review checklist

Review every active question against these points:

- The prompt asks one clear question and has one defensible correct answer.
- The cited passage supports the answer. For questions about a whole book or a passage range, the reference names the relevant range clearly.
- The three distractors are plausible, distinct, and wrong for a reason the player can learn.
- The wording fits the selected difficulty and does not rely on trick phrasing or obscure translation wording unless that is the stated skill being tested.
- Interpretive or denominational differences are framed accurately and do not imply consensus where there is none.
- Quotes and translation-specific wording are checked against an authorized source for that translation.
- A question-specific explanation is concise, supported by the citation, and useful after a wrong answer.

## Automated audit

Run `npm run audit:questions` to report templated prompts, exact duplicates, highly similar prompts, and numeric citations that do not resolve against the local public-domain KJV chapter and verse data. References the script cannot parse are listed separately for manual review. Similarity findings are review hints, not automatic failures. Citation matching does not prove that a reference supports an answer or that its wording is correct.

The full JSON report includes authored explanation coverage and a list of questions that still use the generic passage-reading fallback. Treat that list as an editorial work queue. Explanations must be checked against their cited passage and should not be generated from the answer key alone.

To write the full report to a file, run `node scripts/audit-question-bank.cjs question-audit.json`.

The existing `scripts/audit-nkjv.cjs` can check whether a citation exists and compare explicit fill-in quotations when given an authorized NKJV JSON file. It does not perform semantic review. Keep licensed text and generated review exports outside version control unless the license permits them.

## Review and correction workflow

1. Start with automated findings and player reports, then review each question with its answer choices and citation.
2. Record the decision: keep, revise, or retire, with a short reason for changes that affect meaning or difficulty.
3. Use Admin → Question bank to edit or retire a question. Preserve the ID when correcting an existing question so saved rounds can still resolve their question snapshot.
4. Add a replacement before retiring an item if that difficulty is close to the five-question minimum.
5. Mark player reports reviewed only after checking the question. A report itself never changes the playable bank.
