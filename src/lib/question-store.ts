import { randomUUID } from "node:crypto";
import { firestore } from "./admin-firestore";
import { validQuestion, type ManagedQuestion } from "./question-bank";
import { QUESTIONS } from "./question-data";
import { LEVELS, QUESTIONS_PER_GAME, type Question } from "./questions";

function mergeQuestionBank(overrides: ManagedQuestion[]): ManagedQuestion[] {
  const bank = new Map<string, ManagedQuestion>(QUESTIONS.map(q => [q.id, { ...q, deleted: false, revision: "", source: "built-in" }]));
  for (const q of overrides) bank.set(q.id, q);
  return [...bank.values()];
}

type Field = { stringValue?: string; booleanValue?: boolean; arrayValue?: { values?: Field[] } };
type Doc = { name: string; fields: Record<string, Field>; updateTime: string };

export async function managedQuestions(): Promise<ManagedQuestion[]> {
  const overrides: ManagedQuestion[] = [];
  let token = "";
  do {
    const params = new URLSearchParams({ pageSize: "300" });
    if (token) params.set("pageToken", token);
    const page = await firestore(`/questionOverrides?${params}`) as { documents?: Doc[]; nextPageToken?: string };
    for (const doc of page.documents ?? []) {
      const f = doc.fields;
      const q = {
        id: doc.name.split("/").at(-1)!, difficulty: f.difficulty?.stringValue,
        question: f.question?.stringValue, reference: f.reference?.stringValue,
        options: f.options?.arrayValue?.values?.map(v => v.stringValue ?? ""),
      };
      if (!validQuestion(q)) throw new Error("A saved question is invalid. Check the question store.");
      overrides.push({ ...q, deleted: f.deleted?.booleanValue ?? false, revision: doc.updateTime,
        source: QUESTIONS.some(b => b.id === q.id) ? "built-in" : "custom" });
    }
    token = page.nextPageToken ?? "";
  } while (token);
  return mergeQuestionBank(overrides);
}

export async function saveManagedQuestion(input: {
  question?: unknown; id?: string; revision?: string; action: "create" | "edit" | "delete" | "restore";
}) {
  const bank = await managedQuestions();
  const existing = bank.find(q => q.id === input.id);
  if (input.action !== "create" && !existing) throw new Error("Question not found.");
  if (existing && input.revision !== existing.revision) throw new Error("This question changed. Refresh and try again.");
  if (input.action === "create" && input.id) throw new Error("Invalid question ID.");
  const id = existing?.id ?? `custom-${randomUUID()}`;
  let q: Question;
  if (input.action === "create" || input.action === "edit") {
    const raw = input.question as Partial<Question> | undefined;
    const candidate = { ...raw, id };
    if (!validQuestion(candidate)) throw new Error("Enter a question, reference and four distinct answers.");
    q = { ...candidate, question: candidate.question.trim(), reference: candidate.reference.trim(),
      options: candidate.options.map(o => o.trim()) as Question["options"] };
  } else {
    q = existing!;
  }
  const deleted = input.action === "delete" ? true : input.action === "restore" ? false : existing?.deleted ?? false;
  if (input.action === "edit" && existing?.deleted) throw new Error("Restore this question before editing.");
  for (const level of LEVELS) {
    const before = bank.filter(item => !item.deleted && item.difficulty === level).length;
    const after = before - (existing && !existing.deleted && existing.difficulty === level ? 1 : 0)
      + (!deleted && q.difficulty === level ? 1 : 0);
    if (after < QUESTIONS_PER_GAME && after < before) throw new Error("Each level needs at least five active questions.");
  }
  const fields = {
    difficulty: { stringValue: q.difficulty }, question: { stringValue: q.question },
    reference: { stringValue: q.reference }, options: { arrayValue: { values: q.options.map(stringValue => ({ stringValue })) } },
    deleted: { booleanValue: deleted },
  };
  const params = new URLSearchParams(existing?.revision
    ? { "currentDocument.updateTime": existing.revision } : { "currentDocument.exists": "false" });
  await firestore(`/questionOverrides/${id}?${params}`, { method: "PATCH", body: JSON.stringify({ fields }) });
  return { id };
}
