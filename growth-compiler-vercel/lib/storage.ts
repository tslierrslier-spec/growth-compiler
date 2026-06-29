import { WorkRecord } from "./types";

const STORAGE_KEY = "growth-compiler-records-v1";

export function loadRecords(): WorkRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecords(records: WorkRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function downloadJson(records: WorkRecord[]): void {
  const blob = new Blob([JSON.stringify(records, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `growth-compiler-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(records: WorkRecord[]): void {
  const headers = [
    "날짜",
    "제목",
    "프로젝트",
    "카테고리",
    "상태",
    "지시·과제",
    "목적",
    "처리 방향",
    "실제 수행",
    "결과·성과",
    "정량 근거",
    "문제·제약",
    "학습·역량",
    "역량 태그",
    "역할",
    "투입시간(분)",
    "재사용 자산",
    "후속 조치",
    "정보 등급",
  ];

  const escapeCell = (value: unknown) => {
    const text = String(value ?? "").replaceAll('"', '""');
    return `"${text}"`;
  };

  const rows = records.map((record) => [
    record.recordDate,
    record.title,
    record.project,
    record.category,
    record.status,
    record.instructedTask,
    record.objective,
    record.approach,
    record.actions.join(" / "),
    record.outcome,
    record.quantitativeEvidence,
    record.issue,
    record.learning,
    record.skillTags.join(", "),
    record.ownership,
    record.timeSpentMinutes,
    record.reusableAsset ? "예" : "아니오",
    record.nextAction,
    record.sensitivity,
  ]);

  const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `growth-compiler-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
