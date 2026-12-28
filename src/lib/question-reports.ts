import { randomUUID } from "node:crypto";
import { firestore } from "./admin-firestore";
import { managedQuestions } from "./question-store";

export const REPORT_REASONS = ["wrong-answer", "unclear", "bad-reference", "other"] as const;
export type ReportReason = typeof REPORT_REASONS[number];
export type QuestionReport = {
  id: string;
  questionId: string;
  question: string;
  reference: string;
  answer: string;
  reason: ReportReason;
  note: string;
  status: "open" | "resolved";
  createdAt: string;
  revision: string;
};

type Value = { stringValue?: string; timestampValue?: string };
type Document = { name: string; fields: Record<string, Value>; updateTime: string };

function decode(doc: Document): QuestionReport {
  const f = doc.fields ?? {};
  return {
    id: doc.name.split("/").at(-1)!, questionId: f.questionId?.stringValue ?? "",
    question: f.question?.stringValue ?? "", reference: f.reference?.stringValue ?? "",
    answer: f.answer?.stringValue ?? "", reason: (f.reason?.stringValue ?? "other") as ReportReason,
    note: f.note?.stringValue ?? "", status: (f.status?.stringValue ?? "open") as QuestionReport["status"],
    createdAt: f.createdAt?.timestampValue ?? "", revision: doc.updateTime,
  };
}

export async function createQuestionReport(input: { questionId: string; reason: ReportReason; note: string }) {
  const question = (await managedQuestions()).find(q => q.id === input.questionId);
  if (!question) throw new Error("Question not found.");
  const id = randomUUID();
  const fields = {
    questionId: { stringValue: question.id }, question: { stringValue: question.question },
    reference: { stringValue: question.reference }, answer: { stringValue: question.options[0] },
    reason: { stringValue: input.reason }, note: { stringValue: input.note }, status: { stringValue: "open" },
  };
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Question reports are not configured.");
  await firestore(":commit", {
    method: "POST", body: JSON.stringify({ writes: [{
      update: { name: `projects/${projectId}/databases/(default)/documents/questionReports/${id}`, fields },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    }] }),
  }, true, false);
  return { id };
}

export async function listQuestionReports(pageToken = "") {
  const params = new URLSearchParams({ pageSize: "100", orderBy: "createdAt desc" });
  if (pageToken) params.set("pageToken", pageToken);
  const page = await firestore(`/questionReports?${params}`, {}, false) as { documents?: Document[]; nextPageToken?: string };
  return { reports: (page.documents ?? []).map(decode), nextPageToken: page.nextPageToken ?? "" };
}

export async function setQuestionReportStatus(id: string, revision: string, status: "open" | "resolved") {
  if (!/^[a-f0-9-]{36}$/i.test(id)) throw new Error("Invalid report ID.");
  if (!revision) throw new Error("This report changed. Refresh and try again.");
  const params = new URLSearchParams({ "updateMask.fieldPaths": "status", "currentDocument.updateTime": revision });
  await firestore(`/questionReports/${id}?${params}`, {
    method: "PATCH", body: JSON.stringify({ fields: { status: { stringValue: status } } }),
  }, true, false);
}
