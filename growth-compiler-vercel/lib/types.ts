export const categories = [
  "문제 해결",
  "분석·검증",
  "설계·개발",
  "문서·보고",
  "협업·회의",
  "학습·교육",
  "개선·자동화",
  "기타",
] as const;

export const statuses = ["계획", "진행", "완료", "보류"] as const;
export const ownerships = ["지원", "공동", "주도", "미확인"] as const;
export const sensitivities = ["일반", "사내", "민감"] as const;

export type Category = (typeof categories)[number];
export type Status = (typeof statuses)[number];
export type Ownership = (typeof ownerships)[number];
export type Sensitivity = (typeof sensitivities)[number];

export interface WorkRecord {
  id: string;
  recordDate: string;
  title: string;
  project: string;
  category: Category;
  instructedTask: string;
  objective: string;
  approach: string;
  actions: string[];
  status: Status;
  outcome: string;
  quantitativeEvidence: string;
  issue: string;
  learning: string;
  skillTags: string[];
  nextAction: string;
  memo: string;
  ownership: Ownership;
  complexity: number;
  timeSpentMinutes: number;
  reusableAsset: boolean;
  sensitivity: Sensitivity;
  createdAt: string;
  sourceType: "manual" | "text" | "image" | "image+text";
}

export interface WorkRecordDraft extends Omit<WorkRecord, "id" | "createdAt"> {
  missingInformation: string[];
}

export const emptyDraft = (): WorkRecordDraft => ({
  recordDate: new Date().toISOString().slice(0, 10),
  title: "",
  project: "",
  category: "기타",
  instructedTask: "",
  objective: "",
  approach: "",
  actions: [],
  status: "진행",
  outcome: "",
  quantitativeEvidence: "",
  issue: "",
  learning: "",
  skillTags: [],
  nextAction: "",
  memo: "",
  ownership: "미확인",
  complexity: 3,
  timeSpentMinutes: 0,
  reusableAsset: false,
  sensitivity: "일반",
  sourceType: "manual",
  missingInformation: [],
});
