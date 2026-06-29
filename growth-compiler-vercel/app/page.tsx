"use client";

import {
  Activity,
  Archive,
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  BriefcaseBusiness,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock3,
  Database,
  Download,
  FileJson,
  FileText,
  ImagePlus,
  Lightbulb,
  Menu,
  Plus,
  RefreshCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  Upload,
  UserRoundCheck,
  X,
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  categories,
  emptyDraft,
  ownerships,
  sensitivities,
  statuses,
  WorkRecord,
  WorkRecordDraft,
} from "@/lib/types";
import { downloadCsv, downloadJson, loadRecords, saveRecords } from "@/lib/storage";

type Tab = "home" | "capture" | "records" | "report";
type Period = "7" | "30" | "year" | "all";

const navItems: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "home", label: "홈", icon: Activity },
  { id: "capture", label: "기록 추가", icon: Plus },
  { id: "records", label: "저장 기록", icon: Archive },
  { id: "report", label: "성장 리포트", icon: BarChart3 },
];

const sampleRecords: WorkRecord[] = [
  {
    id: "sample-1",
    recordDate: new Date().toISOString().slice(0, 10),
    title: "시험 항목 우선순위 정리",
    project: "품질 데이터 분석",
    category: "분석·검증",
    instructedTask: "시험 데이터에서 우선 검토해야 할 항목을 정리",
    objective: "분석 범위를 줄이고 후속 검토 순서를 명확히 하기 위함",
    approach: "기준값과 정상·이상 데이터 분포를 비교해 후보 항목을 선별",
    actions: ["데이터 컬럼 정리", "기준값 초과 여부 비교", "분포 차이가 큰 후보 선별"],
    status: "완료",
    outcome: "우선 검토 항목 목록을 작성하고 회의 자료에 반영",
    quantitativeEvidence: "검토 후보 20개를 5개로 축소",
    issue: "일부 항목의 측정 조건이 달라 직접 비교에 제약이 있었음",
    learning: "비교 전 측정 조건과 규격을 먼저 일치시켜야 함을 확인",
    skillTags: ["데이터 분석", "문제 해결", "기준 수립"],
    nextAction: "시제별 추이와 이상 항목 간 연관성 확인",
    memo: "다음 분석부터 비교 조건 체크리스트를 적용",
    ownership: "주도",
    complexity: 4,
    timeSpentMinutes: 180,
    reusableAsset: true,
    sensitivity: "일반",
    createdAt: new Date().toISOString(),
    sourceType: "manual",
  },
  {
    id: "sample-2",
    recordDate: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
    title: "주간 결과 보고서 작성",
    project: "품질 데이터 분석",
    category: "문서·보고",
    instructedTask: "분석 결과를 회의용 자료로 정리",
    objective: "의사결정자가 핵심 결과를 빠르게 파악하도록 구성",
    approach: "문제-분석 방법-결과-후속 조치 순서로 한 페이지에 요약",
    actions: ["핵심 그래프 선정", "결과 문장 정리", "후속 조치 명시"],
    status: "완료",
    outcome: "한 페이지 요약 자료를 제출하고 회의에서 사용",
    quantitativeEvidence: "1페이지 요약본 1건 작성",
    issue: "분석 근거를 짧은 문장으로 줄이는 데 시간이 소요됨",
    learning: "그래프마다 결론 문장을 하나씩 연결하면 전달력이 높아짐",
    skillTags: ["문서화", "커뮤니케이션"],
    nextAction: "반복 사용 가능한 보고서 템플릿으로 정리",
    memo: "",
    ownership: "공동",
    complexity: 3,
    timeSpentMinutes: 90,
    reusableAsset: true,
    sensitivity: "일반",
    createdAt: new Date().toISOString(),
    sourceType: "manual",
  },
];

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatMinutes(minutes: number) {
  if (!minutes) return "0시간";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}분`;
  return rest ? `${hours}시간 ${rest}분` : `${hours}시간`;
}

function isWithinPeriod(dateString: string, period: Period) {
  if (period === "all") return true;
  const dateValue = new Date(`${dateString}T00:00:00`).getTime();
  const now = new Date();
  if (period === "year") return new Date(dateString).getFullYear() === now.getFullYear();
  const days = Number(period);
  const threshold = Date.now() - days * 86400000;
  return dateValue >= threshold;
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="field-label">
      {children} {required && <span className="required">*</span>}
    </label>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-icon"><Icon size={19} /></div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <span>{hint}</span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: WorkRecord["status"] }) {
  return <span className={`status-pill status-${status}`}>{status}</span>;
}

export default function GrowthCompilerPage() {
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [records, setRecords] = useState<WorkRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draft, setDraft] = useState<WorkRecordDraft>(emptyDraft());
  const [entryMode, setEntryMode] = useState<"ai" | "manual">("ai");
  const [rawText, setRawText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("전체");
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);
  const [reportPeriod, setReportPeriod] = useState<Period>("30");
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecords(loadRecords());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveRecords(records);
  }, [records, hydrated]);

  const filteredRecords = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    return records.filter((record) => {
      const matchesCategory = categoryFilter === "전체" || record.category === categoryFilter;
      if (!matchesCategory) return false;
      if (!needle) return true;
      const haystack = [
        record.title,
        record.project,
        record.instructedTask,
        record.objective,
        record.approach,
        record.outcome,
        record.quantitativeEvidence,
        record.issue,
        record.learning,
        record.nextAction,
        record.memo,
        ...record.actions,
        ...record.skillTags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [records, searchText, categoryFilter]);

  const reportRecords = useMemo(
    () => records.filter((record) => isWithinPeriod(record.recordDate, reportPeriod)),
    [records, reportPeriod],
  );

  const metrics = useMemo(() => {
    const total = reportRecords.length;
    const completed = reportRecords.filter((item) => item.status === "완료").length;
    const evidence = reportRecords.filter((item) => item.quantitativeEvidence.trim()).length;
    const lead = reportRecords.filter((item) => item.ownership === "주도").length;
    const assets = reportRecords.filter((item) => item.reusableAsset).length;
    const minutes = reportRecords.reduce((sum, item) => sum + Number(item.timeSpentMinutes || 0), 0);
    return {
      total,
      completed,
      evidence,
      lead,
      assets,
      minutes,
      completionRate: total ? Math.round((completed / total) * 100) : 0,
      evidenceRate: total ? Math.round((evidence / total) * 100) : 0,
      leadRate: total ? Math.round((lead / total) * 100) : 0,
    };
  }, [reportRecords]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    reportRecords.forEach((record) => counts.set(record.category, (counts.get(record.category) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [reportRecords]);

  const skillCounts = useMemo(() => {
    const counts = new Map<string, number>();
    reportRecords.forEach((record) =>
      record.skillTags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1)),
    );
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [reportRecords]);

  const recentRecords = [...records]
    .sort((a, b) => `${b.recordDate}${b.createdAt}`.localeCompare(`${a.recordDate}${a.createdAt}`))
    .slice(0, 4);

  function changeDraft<K extends keyof WorkRecordDraft>(key: K, value: WorkRecordDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function resetCapture() {
    setDraft(emptyDraft());
    setRawText("");
    setImageDataUrl("");
    setImageName("");
    setMessage(null);
  }

  async function onImageSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "이미지 파일만 업로드할 수 있습니다." });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage({ type: "error", text: "Vercel 전송 제한을 고려해 4MB 이하 이미지를 사용하세요." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result || ""));
      setImageName(file.name);
      setMessage(null);
    };
    reader.onerror = () => setMessage({ type: "error", text: "이미지를 읽지 못했습니다." });
    reader.readAsDataURL(file);
  }

  async function extractWithAI() {
    if (!rawText.trim() && !imageDataUrl) {
      setMessage({ type: "error", text: "메모 또는 기록지 이미지를 입력하세요." });
      return;
    }

    setIsExtracting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, imageDataUrl }),
      });
      const data = (await response.json()) as { record?: Partial<WorkRecordDraft>; error?: string };
      if (!response.ok || !data.record) throw new Error(data.error || "AI 분석에 실패했습니다.");

      setDraft({
        ...emptyDraft(),
        ...data.record,
        recordDate: data.record.recordDate || new Date().toISOString().slice(0, 10),
        complexity: 3,
        timeSpentMinutes: 0,
        reusableAsset: false,
        sourceType: imageDataUrl && rawText ? "image+text" : imageDataUrl ? "image" : "text",
      });
      setEntryMode("manual");
      setMessage({ type: "success", text: "AI 초안을 만들었습니다. 사실과 수치를 확인한 뒤 저장하세요." });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "AI 분석 중 오류가 발생했습니다." });
    } finally {
      setIsExtracting(false);
    }
  }

  function saveDraft(event: FormEvent) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.instructedTask.trim() || !draft.approach.trim() || !draft.outcome.trim()) {
      setMessage({ type: "error", text: "활동 제목, 지시·과제, 처리 방향, 결과·성과를 입력하세요." });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const record: WorkRecord = {
      ...draft,
      id: uid(),
      createdAt: new Date().toISOString(),
      title: draft.title.trim(),
      project: draft.project.trim(),
      instructedTask: draft.instructedTask.trim(),
      objective: draft.objective.trim(),
      approach: draft.approach.trim(),
      actions: draft.actions.filter(Boolean),
      outcome: draft.outcome.trim(),
      quantitativeEvidence: draft.quantitativeEvidence.trim(),
      issue: draft.issue.trim(),
      learning: draft.learning.trim(),
      skillTags: draft.skillTags.filter(Boolean),
      nextAction: draft.nextAction.trim(),
      memo: draft.memo.trim(),
    };
    const { missingInformation: _missing, ...storedRecord } = record as WorkRecord & { missingInformation?: string[] };
    setRecords((current) => [storedRecord, ...current]);
    resetCapture();
    setActiveTab("records");
    setMessage({ type: "success", text: "확인한 기록을 브라우저에 저장했습니다." });
  }

  function deleteRecord(id: string) {
    if (!window.confirm("이 기록을 삭제할까요?")) return;
    setRecords((current) => current.filter((item) => item.id !== id));
  }

  function addSamples() {
    const existing = new Set(records.map((item) => item.id));
    setRecords((current) => [...sampleRecords.filter((item) => !existing.has(item.id)), ...current]);
  }

  function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("배열 형식이 아닙니다.");
        const valid = parsed.filter((item) => item && typeof item.id === "string" && typeof item.title === "string");
        setRecords(valid);
        setMessage({ type: "success", text: `${valid.length}건의 백업을 복원했습니다.` });
      } catch {
        setMessage({ type: "error", text: "올바른 Growth Compiler JSON 백업 파일이 아닙니다." });
      } finally {
        if (importRef.current) importRef.current.value = "";
      }
    };
    reader.readAsText(file);
  }

  function navigate(tab: Tab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")} aria-label="홈으로">
          <span className="brand-mark"><BrainCircuit size={24} /></span>
          <span>
            <strong>Growth Compiler</strong>
            <small>Work memory → Growth evidence</small>
          </span>
        </button>
        <nav className="desktop-nav" aria-label="주요 메뉴">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={activeTab === id ? "active" : ""} onClick={() => navigate(id)}>
              <Icon size={17} /> {label}
            </button>
          ))}
        </nav>
        <button className="mobile-menu-button" onClick={() => setMobileMenuOpen((value) => !value)}>
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-menu">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={activeTab === id ? "active" : ""} onClick={() => navigate(id)}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>
      )}

      <main>
        {message && (
          <div className={`notice notice-${message.type}`}>
            {message.type === "success" ? <CheckCircle2 size={19} /> : <CircleAlert size={19} />}
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} aria-label="알림 닫기"><X size={17} /></button>
          </div>
        )}

        {activeTab === "home" && (
          <section className="page home-page">
            <div className="hero">
              <div className="hero-copy">
                <span className="eyebrow"><Sparkles size={15} /> 개인 성장 기록 AI Agent</span>
                <h1>기억에서 사라지는 업무를<br /><em>성장 증거</em>로 남기세요.</h1>
                <p>
                  사진 한 장이나 짧은 메모를 올리면 AI가 지시·판단·행동·성과 구조로 정리합니다.
                  사용자가 확인한 기록만 저장해 주간·월간·연간 활동 지표로 전환합니다.
                </p>
                <div className="hero-actions">
                  <button className="primary-button" onClick={() => navigate("capture")}>
                    첫 기록 만들기 <ArrowRight size={18} />
                  </button>
                  <button className="secondary-button" onClick={() => navigate("report")}>
                    리포트 보기
                  </button>
                </div>
                <div className="privacy-line">
                  <ShieldAlert size={16} /> 이 데모의 기록은 현재 브라우저에만 저장됩니다.
                </div>
              </div>
              <div className="hero-visual">
                <div className="compiler-card source-card">
                  <span><Camera size={17} /> INPUT</span>
                  <p>“시험 데이터 후보를 비교해<br />20개 중 5개를 선별함”</p>
                  <div className="source-lines"><i /><i /><i /></div>
                </div>
                <div className="flow-arrow"><Sparkles size={20} /></div>
                <div className="compiler-card result-card">
                  <span><Database size={17} /> COMPILED</span>
                  <div><small>처리 방향</small><b>기준값·분포 비교</b></div>
                  <div><small>정량 근거</small><b>20개 → 5개 축소</b></div>
                  <div><small>역량</small><b>분석 · 문제 해결</b></div>
                </div>
              </div>
            </div>

            <div className="metric-grid">
              <MetricCard icon={FileText} label="누적 기록" value={`${records.length}건`} hint="사용자가 확인한 활동" />
              <MetricCard icon={CheckCircle2} label="완료 기록" value={`${records.filter((r) => r.status === "완료").length}건`} hint="결과가 확인된 활동" />
              <MetricCard icon={Target} label="정량 근거" value={`${records.filter((r) => r.quantitativeEvidence.trim()).length}건`} hint="수치가 남은 성과" />
              <MetricCard icon={Lightbulb} label="재사용 자산" value={`${records.filter((r) => r.reusableAsset).length}건`} hint="코드·템플릿·체크리스트" />
            </div>

            <div className="section-grid">
              <section className="panel process-panel">
                <div className="section-heading">
                  <div><span className="section-kicker">AGENT FLOW</span><h2>기록이 데이터가 되는 과정</h2></div>
                </div>
                <ol className="process-list">
                  <li><span>01</span><div><b>Capture</b><p>사진 또는 짧은 메모로 업무 경험 입력</p></div></li>
                  <li><span>02</span><div><b>Compile</b><p>AI가 과제·판단·행동·성과로 구조화</p></div></li>
                  <li><span>03</span><div><b>Verify</b><p>사용자가 사실·수치·기여도를 직접 확인</p></div></li>
                  <li><span>04</span><div><b>Measure</b><p>검증된 기록만 기간별 객관 지표로 집계</p></div></li>
                </ol>
              </section>

              <section className="panel recent-panel">
                <div className="section-heading">
                  <div><span className="section-kicker">RECENT MEMORY</span><h2>최근 기록</h2></div>
                  <button className="text-button" onClick={() => navigate("records")}>전체 보기 <ArrowRight size={15} /></button>
                </div>
                {recentRecords.length ? (
                  <div className="recent-list">
                    {recentRecords.map((record) => (
                      <button key={record.id} onClick={() => { setExpandedRecord(record.id); navigate("records"); }}>
                        <span className="record-category-icon"><BriefcaseBusiness size={18} /></span>
                        <span className="recent-main"><b>{record.title}</b><small>{record.project || record.category} · {record.recordDate}</small></span>
                        <StatusPill status={record.status} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="empty-mini">
                    <BookOpen size={28} />
                    <p>아직 저장된 기록이 없습니다.</p>
                    <button onClick={addSamples}>예시 기록 불러오기</button>
                  </div>
                )}
              </section>
            </div>
          </section>
        )}

        {activeTab === "capture" && (
          <section className="page capture-page">
            <div className="page-heading">
              <div><span className="eyebrow"><ImagePlus size={15} /> CAPTURE & COMPILE</span><h1>새로운 활동 기록</h1><p>AI가 만든 내용은 초안입니다. 저장 전 사실과 수치를 직접 확인하세요.</p></div>
              <button className="secondary-button compact" onClick={resetCapture}><RefreshCcw size={16} /> 초기화</button>
            </div>

            <div className="mode-switch">
              <button className={entryMode === "ai" ? "active" : ""} onClick={() => setEntryMode("ai")}><Sparkles size={17} /> 사진·메모 AI 변환</button>
              <button className={entryMode === "manual" ? "active" : ""} onClick={() => setEntryMode("manual")}><FileText size={17} /> 정형 기록 직접 작성</button>
            </div>

            {entryMode === "ai" && (
              <div className="panel ai-capture-panel">
                <div className="ai-input-grid">
                  <div>
                    <FieldLabel>자유 메모</FieldLabel>
                    <textarea
                      className="large-textarea"
                      value={rawText}
                      onChange={(event) => setRawText(event.target.value)}
                      placeholder="예: 팀장님이 시험 데이터에서 우선 검토 항목을 정리해달라고 요청했다. 기준값과 분포를 비교해 20개 후보 중 5개를 선별했고..."
                    />
                    <span className="field-hint">완성된 문장이 아니어도 됩니다. 기억나는 핵심 사실만 적으세요.</span>
                  </div>
                  <div>
                    <FieldLabel>기록지 사진 또는 캡처</FieldLabel>
                    <label className={`image-dropzone ${imageDataUrl ? "has-image" : ""}`}>
                      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onImageSelected} />
                      {imageDataUrl ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imageDataUrl} alt="업로드 미리보기" />
                          <span className="image-name">{imageName}</span>
                        </>
                      ) : (
                        <>
                          <Camera size={32} />
                          <b>이미지를 선택하세요</b>
                          <span>JPG, PNG, WEBP · 최대 4MB</span>
                        </>
                      )}
                    </label>
                    {imageDataUrl && <button className="remove-image" onClick={() => { setImageDataUrl(""); setImageName(""); }}><Trash2 size={14} /> 이미지 제거</button>}
                  </div>
                </div>
                <div className="security-note"><ShieldAlert size={18} /><p><b>보안 확인</b> 회사 기밀, 고객정보, 개인정보, 상세 설계 및 미공개 수치는 외부 API로 전송하지 마세요.</p></div>
                <button className="primary-button analyze-button" onClick={extractWithAI} disabled={isExtracting}>
                  {isExtracting ? <><span className="spinner" /> 기록을 구조화하는 중</> : <><Sparkles size={18} /> AI 기록 초안 만들기</>}
                </button>
              </div>
            )}

            {entryMode === "manual" && (
              <form className="record-form" onSubmit={saveDraft}>
                <div className="panel form-section">
                  <div className="form-section-title"><span>01</span><div><h2>기본 정보</h2><p>활동을 나중에 찾을 수 있는 기준 정보입니다.</p></div></div>
                  <div className="form-grid three">
                    <div><FieldLabel required>활동 제목</FieldLabel><input value={draft.title} onChange={(e) => changeDraft("title", e.target.value)} placeholder="핵심 활동을 한 문장으로" /></div>
                    <div><FieldLabel>프로젝트·업무 영역</FieldLabel><input value={draft.project} onChange={(e) => changeDraft("project", e.target.value)} placeholder="예: 품질 데이터 분석" /></div>
                    <div><FieldLabel>활동 날짜</FieldLabel><input type="date" value={draft.recordDate} onChange={(e) => changeDraft("recordDate", e.target.value)} /></div>
                    <div><FieldLabel>카테고리</FieldLabel><select value={draft.category} onChange={(e) => changeDraft("category", e.target.value as WorkRecordDraft["category"])}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
                    <div><FieldLabel>진행 상태</FieldLabel><select value={draft.status} onChange={(e) => changeDraft("status", e.target.value as WorkRecordDraft["status"])}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></div>
                    <div><FieldLabel>내 역할</FieldLabel><select value={draft.ownership} onChange={(e) => changeDraft("ownership", e.target.value as WorkRecordDraft["ownership"])}>{ownerships.map((item) => <option key={item}>{item}</option>)}</select></div>
                  </div>
                </div>

                <div className="panel form-section">
                  <div className="form-section-title"><span>02</span><div><h2>업무 맥락과 판단</h2><p>무엇을 왜 했고, 어떤 기준으로 접근했는지 남깁니다.</p></div></div>
                  <div className="form-grid two">
                    <div><FieldLabel required>지시받은 내용 · 스스로 설정한 과제</FieldLabel><textarea value={draft.instructedTask} onChange={(e) => changeDraft("instructedTask", e.target.value)} placeholder="누가 무엇을 요청했거나, 내가 어떤 과제를 설정했는가?" /></div>
                    <div><FieldLabel>목적 · 해결하려던 문제</FieldLabel><textarea value={draft.objective} onChange={(e) => changeDraft("objective", e.target.value)} placeholder="왜 이 일을 했는가?" /></div>
                    <div className="full"><FieldLabel required>처리 방향 · 판단 근거</FieldLabel><textarea value={draft.approach} onChange={(e) => changeDraft("approach", e.target.value)} placeholder="어떤 기준과 방법을 선택했는가?" /></div>
                    <div className="full"><FieldLabel>실제 수행 내용</FieldLabel><textarea value={draft.actions.join("\n")} onChange={(e) => changeDraft("actions", e.target.value.split("\n").map((item) => item.replace(/^[-•]\s*/, "")).filter(Boolean))} placeholder={'한 줄에 하나씩 작성하세요.\n- 데이터 조건 확인\n- 비교 기준 설정\n- 후보 항목 선별'} /></div>
                  </div>
                </div>

                <div className="panel form-section">
                  <div className="form-section-title"><span>03</span><div><h2>결과와 성장 증거</h2><p>나중에 성과로 활용할 수 있도록 결과와 근거를 분리합니다.</p></div></div>
                  <div className="form-grid two">
                    <div><FieldLabel required>결과 · 성과</FieldLabel><textarea value={draft.outcome} onChange={(e) => changeDraft("outcome", e.target.value)} placeholder="무엇이 완료·변경·해결되었는가?" /></div>
                    <div><FieldLabel>정량 근거</FieldLabel><textarea value={draft.quantitativeEvidence} onChange={(e) => changeDraft("quantitativeEvidence", e.target.value)} placeholder="예: 후보 20개→5개, 작성 시간 2시간 단축" /></div>
                    <div><FieldLabel>문제점 · 제약 · 시행착오</FieldLabel><textarea value={draft.issue} onChange={(e) => changeDraft("issue", e.target.value)} /></div>
                    <div><FieldLabel>배운 점 · 확보한 역량</FieldLabel><textarea value={draft.learning} onChange={(e) => changeDraft("learning", e.target.value)} /></div>
                    <div><FieldLabel>역량 태그</FieldLabel><input value={draft.skillTags.join(", ")} onChange={(e) => changeDraft("skillTags", e.target.value.split(",").map((item) => item.trim()).filter(Boolean))} placeholder="데이터 분석, 문제 해결, 협업" /></div>
                    <div><FieldLabel>후속 조치</FieldLabel><input value={draft.nextAction} onChange={(e) => changeDraft("nextAction", e.target.value)} placeholder="다음에 해야 할 일" /></div>
                  </div>
                </div>

                <div className="panel form-section">
                  <div className="form-section-title"><span>04</span><div><h2>객관 지표와 보안</h2><p>AI 능력 점수가 아닌, 기록에서 직접 계산 가능한 값만 사용합니다.</p></div></div>
                  <div className="form-grid four">
                    <div><FieldLabel>투입 시간(분)</FieldLabel><input type="number" min="0" value={draft.timeSpentMinutes} onChange={(e) => changeDraft("timeSpentMinutes", Math.max(0, Number(e.target.value)))} /></div>
                    <div><FieldLabel>난이도(본인 기준)</FieldLabel><select value={draft.complexity} onChange={(e) => changeDraft("complexity", Number(e.target.value))}>{[1, 2, 3, 4, 5].map((item) => <option key={item} value={item}>{item} / 5</option>)}</select></div>
                    <div><FieldLabel>정보 등급</FieldLabel><select value={draft.sensitivity} onChange={(e) => changeDraft("sensitivity", e.target.value as WorkRecordDraft["sensitivity"])}>{sensitivities.map((item) => <option key={item}>{item}</option>)}</select></div>
                    <label className="checkbox-card"><input type="checkbox" checked={draft.reusableAsset} onChange={(e) => changeDraft("reusableAsset", e.target.checked)} /><span><Check size={17} /><b>재사용 자산 생성</b><small>코드·템플릿·체크리스트 등</small></span></label>
                    <div className="full"><FieldLabel>추가 메모</FieldLabel><textarea className="small-textarea" value={draft.memo} onChange={(e) => changeDraft("memo", e.target.value)} placeholder="추후 다시 볼 때 필요한 맥락" /></div>
                  </div>
                  {draft.missingInformation.length > 0 && (
                    <div className="missing-box"><CircleAlert size={19} /><div><b>더 객관적인 기록을 위해 확인할 내용</b>{draft.missingInformation.map((item) => <p key={item}>• {item}</p>)}</div></div>
                  )}
                </div>

                <div className="form-footer">
                  <p><UserRoundCheck size={18} /> AI 초안의 사실·수치·기여 수준을 확인한 뒤 저장하세요.</p>
                  <button type="submit" className="primary-button"><Database size={18} /> 확인한 기록 저장</button>
                </div>
              </form>
            )}
          </section>
        )}

        {activeTab === "records" && (
          <section className="page records-page">
            <div className="page-heading">
              <div><span className="eyebrow"><Archive size={15} /> VERIFIED MEMORY</span><h1>저장 기록</h1><p>검색 가능한 업무 경험 데이터베이스입니다.</p></div>
              <button className="primary-button compact" onClick={() => navigate("capture")}><Plus size={17} /> 기록 추가</button>
            </div>

            <div className="record-toolbar panel">
              <div className="search-box"><Search size={18} /><input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="프로젝트, 성과, 역량으로 검색" /></div>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option>전체</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
              <span className="result-count">{filteredRecords.length}건</span>
            </div>

            {filteredRecords.length ? (
              <div className="records-list">
                {filteredRecords.map((record) => {
                  const expanded = expandedRecord === record.id;
                  return (
                    <article className={`record-card ${expanded ? "expanded" : ""}`} key={record.id}>
                      <button className="record-card-head" onClick={() => setExpandedRecord(expanded ? null : record.id)}>
                        <div className="record-date"><b>{record.recordDate.slice(5)}</b><span>{record.recordDate.slice(0, 4)}</span></div>
                        <div className="record-title-block"><div><span className="category-tag">{record.category}</span><StatusPill status={record.status} /></div><h2>{record.title}</h2><p>{record.project || "프로젝트 미분류"} · {record.ownership} · {formatMinutes(record.timeSpentMinutes)}</p></div>
                        <div className="record-highlights">
                          {record.quantitativeEvidence && <span><Target size={15} /> 정량 근거</span>}
                          {record.reusableAsset && <span><Lightbulb size={15} /> 재사용 자산</span>}
                        </div>
                        {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </button>
                      {expanded && (
                        <div className="record-detail">
                          <div className="detail-grid">
                            <div><span>지시·과제</span><p>{record.instructedTask}</p></div>
                            <div><span>목적</span><p>{record.objective || "기록 없음"}</p></div>
                            <div className="full"><span>처리 방향·판단 근거</span><p>{record.approach}</p></div>
                            <div className="full"><span>실제 수행</span>{record.actions.length ? <ul>{record.actions.map((action) => <li key={action}>{action}</li>)}</ul> : <p>기록 없음</p>}</div>
                            <div className="accent-detail"><span>결과·성과</span><p>{record.outcome}</p></div>
                            <div className="accent-detail"><span>정량 근거</span><p>{record.quantitativeEvidence || "정량 근거 미기록"}</p></div>
                            <div><span>문제·제약</span><p>{record.issue || "기록 없음"}</p></div>
                            <div><span>학습·역량</span><p>{record.learning || "기록 없음"}</p></div>
                          </div>
                          <div className="record-meta-row">
                            <div className="skill-tags">{record.skillTags.length ? record.skillTags.map((tag) => <span key={tag}>#{tag}</span>) : <span>#역량태그없음</span>}</div>
                            <div><span>난이도 {record.complexity}/5</span><span>정보 등급 {record.sensitivity}</span></div>
                          </div>
                          {record.nextAction && <div className="next-action"><ArrowRight size={17} /><b>다음 행동</b><span>{record.nextAction}</span></div>}
                          <div className="record-actions"><button className="danger-button" onClick={() => deleteRecord(record.id)}><Trash2 size={15} /> 삭제</button></div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state panel"><Archive size={42} /><h2>표시할 기록이 없습니다.</h2><p>첫 활동을 기록하거나 검색 조건을 변경하세요.</p><button className="primary-button" onClick={() => navigate("capture")}>기록 시작하기</button></div>
            )}
          </section>
        )}

        {activeTab === "report" && (
          <section className="page report-page">
            <div className="page-heading">
              <div><span className="eyebrow"><BarChart3 size={15} /> EVIDENCE REPORT</span><h1>성장 리포트</h1><p>LLM의 임의 점수가 아니라 검증된 기록에서 직접 계산합니다.</p></div>
              <div className="period-switch">
                {(["7", "30", "year", "all"] as Period[]).map((period) => (
                  <button key={period} className={reportPeriod === period ? "active" : ""} onClick={() => setReportPeriod(period)}>{period === "7" ? "7일" : period === "30" ? "30일" : period === "year" ? "올해" : "전체"}</button>
                ))}
              </div>
            </div>

            <div className="metric-grid report-metrics">
              <MetricCard icon={FileText} label="활동 기록" value={`${metrics.total}건`} hint="선택 기간의 검증된 기록" />
              <MetricCard icon={CheckCircle2} label="완료율" value={`${metrics.completionRate}%`} hint={`${metrics.completed}건 완료`} />
              <MetricCard icon={Target} label="정량 근거 기록률" value={`${metrics.evidenceRate}%`} hint={`${metrics.evidence}건에 수치 포함`} />
              <MetricCard icon={UserRoundCheck} label="주도 수행 비율" value={`${metrics.leadRate}%`} hint={`${metrics.lead}건 주도 수행`} />
              <MetricCard icon={Clock3} label="기록된 투입시간" value={formatMinutes(metrics.minutes)} hint="직접 입력한 시간 합계" />
              <MetricCard icon={Lightbulb} label="재사용 자산" value={`${metrics.assets}건`} hint="코드·템플릿·체크리스트" />
            </div>

            <div className="report-grid">
              <section className="panel chart-panel">
                <div className="section-heading"><div><span className="section-kicker">ACTIVITY MIX</span><h2>카테고리별 활동</h2></div></div>
                {categoryCounts.length ? (
                  <div className="bar-list">
                    {categoryCounts.map(([label, count]) => {
                      const max = Math.max(...categoryCounts.map((item) => item[1]));
                      return <div key={label}><span>{label}</span><div><i style={{ width: `${(count / max) * 100}%` }} /></div><b>{count}</b></div>;
                    })}
                  </div>
                ) : <div className="empty-chart">기간 내 기록이 없습니다.</div>}
              </section>

              <section className="panel chart-panel">
                <div className="section-heading"><div><span className="section-kicker">SKILL SIGNALS</span><h2>반복 사용한 역량</h2></div></div>
                {skillCounts.length ? (
                  <div className="skill-cloud">{skillCounts.map(([skill, count], index) => <span key={skill} className={`skill-size-${Math.min(index, 4)}`}>{skill}<b>{count}</b></span>)}</div>
                ) : <div className="empty-chart">역량 태그가 아직 없습니다.</div>}
              </section>

              <section className="panel narrative-panel">
                <div className="section-heading"><div><span className="section-kicker">AUTO SUMMARY</span><h2>기록 기반 요약</h2></div></div>
                {metrics.total ? (
                  <div className="narrative-content">
                    <p>
                      선택 기간 동안 <b>{metrics.total}건</b>의 활동을 기록했고, 그중 <b>{metrics.completed}건</b>을 완료했습니다.
                      가장 많이 수행한 영역은 <b>{categoryCounts[0]?.[0] || "미분류"}</b>이며,
                      정량 근거가 포함된 기록은 <b>{metrics.evidence}건</b>입니다.
                    </p>
                    <div className="insight-list">
                      <div><CheckCircle2 size={18} /><span><b>증거 수준</b>{metrics.evidenceRate >= 60 ? "성과를 뒷받침할 수치가 비교적 잘 축적되고 있습니다." : "성과 기록 시 전후 변화·수량·시간을 조금 더 남기는 것이 좋습니다."}</span></div>
                      <div><UserRoundCheck size={18} /><span><b>기여도 기록</b>{metrics.leadRate >= 40 ? "주도적으로 수행한 경험이 꾸준히 축적되고 있습니다." : "본인이 판단하거나 결정한 부분을 구체적으로 구분해 기록해보세요."}</span></div>
                      <div><Lightbulb size={18} /><span><b>재사용성</b>{metrics.assets ? `${metrics.assets}건의 재사용 자산이 기록되었습니다.` : "코드·템플릿·체크리스트로 남길 수 있는 결과물을 표시해보세요."}</span></div>
                    </div>
                  </div>
                ) : <div className="empty-chart">기록을 추가하면 자동 요약이 나타납니다.</div>}
              </section>
            </div>
          </section>
        )}
      </main>

      <aside className="data-dock">
        <div><Database size={18} /><span><b>브라우저 저장 모드</b><small>현재 기기·브라우저에서만 유지</small></span></div>
        <div className="data-buttons">
          <button onClick={() => downloadJson(records)} disabled={!records.length}><FileJson size={15} /> JSON 백업</button>
          <button onClick={() => downloadCsv(records)} disabled={!records.length}><Download size={15} /> CSV</button>
          <button onClick={() => importRef.current?.click()}><Upload size={15} /> 복원</button>
          <input ref={importRef} type="file" accept="application/json" onChange={importBackup} hidden />
        </div>
      </aside>

      <nav className="bottom-nav" aria-label="모바일 메뉴">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={activeTab === id ? "active" : ""} onClick={() => navigate(id)}><Icon size={20} /><span>{label}</span></button>
        ))}
      </nav>
    </div>
  );
}
