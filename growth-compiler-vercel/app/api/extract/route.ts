import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const Categories = z.enum([
  "문제 해결",
  "분석·검증",
  "설계·개발",
  "문서·보고",
  "협업·회의",
  "학습·교육",
  "개선·자동화",
  "기타",
]);

const Statuses = z.enum(["계획", "진행", "완료", "보류"]);
const Ownerships = z.enum(["지원", "공동", "주도", "미확인"]);
const Sensitivities = z.enum(["일반", "사내", "민감"]);

const WorkRecordExtraction = z.object({
  recordDate: z.string().describe("활동 날짜. 알 수 없으면 빈 문자열. YYYY-MM-DD 형식 우선"),
  title: z.string().describe("활동을 한 문장으로 나타내는 짧은 제목"),
  project: z.string().describe("프로젝트 또는 업무 영역. 알 수 없으면 빈 문자열"),
  category: Categories,
  instructedTask: z.string().describe("지시받은 내용 또는 스스로 설정한 과제"),
  objective: z.string().describe("업무 목적 또는 해결하려던 문제"),
  approach: z.string().describe("처리 방향, 판단 기준, 선택한 방법"),
  actions: z.array(z.string()).describe("실제로 수행한 행동을 순서대로 정리"),
  status: Statuses,
  outcome: z.string().describe("확인 가능한 결과. 입력에 없는 성과는 만들지 않음"),
  quantitativeEvidence: z
    .string()
    .describe("입력에 명시된 시간, 수량, 비율, 전후 변화. 없으면 빈 문자열"),
  issue: z.string().describe("문제점, 제약, 시행착오. 없으면 빈 문자열"),
  learning: z.string().describe("학습하거나 새롭게 알게 된 내용. 없으면 빈 문자열"),
  skillTags: z.array(z.string()).describe("기록에서 근거를 찾을 수 있는 역량 키워드 1~5개"),
  nextAction: z.string().describe("후속 조치. 없으면 빈 문자열"),
  memo: z.string().describe("분류되지 않은 추가 메모. 없으면 빈 문자열"),
  ownership: Ownerships,
  sensitivity: Sensitivities,
  missingInformation: z
    .array(z.string())
    .describe("더 객관적인 기록을 위해 추가로 확인하면 좋은 누락 정보"),
});

const SYSTEM_PROMPT = `
너는 Growth Compiler의 기록 구조화 Agent다.
사용자가 입력한 업무 메모 또는 기록지 사진을 사실에 근거해 정형화한다.

원칙:
1. 입력에 없는 성과, 수치, 원인, 날짜를 추측하거나 만들어내지 않는다.
2. 지시받은 내용, 실제 수행 내용, 결과를 명확히 구분한다.
3. 모호한 표현은 그대로 보존하고 missingInformation에 추가한다.
4. 정보 등급은 다음 기준으로 보수적으로 분류한다.
   - 일반: 외부 공개 가능한 일상적 내용
   - 사내: 회사 내부 업무 맥락이나 비공개 프로젝트가 포함됨
   - 민감: 고객 정보, 개인정보, 상세 설계, 보안 정보, 미공개 수치가 포함됨
5. skillTags는 기록에서 실제 사용 근거가 있는 역량만 작성한다.
6. 날짜를 알 수 없으면 빈 문자열로 둔다.
7. 반드시 한국어로 작성한다.
`;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Vercel 환경변수 OPENAI_API_KEY가 설정되지 않았습니다." },
        { status: 503 },
      );
    }

    const body = (await request.json()) as {
      rawText?: string;
      imageDataUrl?: string;
    };

    const rawText = body.rawText?.trim() ?? "";
    const imageDataUrl = body.imageDataUrl?.trim() ?? "";

    if (!rawText && !imageDataUrl) {
      return Response.json({ error: "메모 또는 이미지를 입력하세요." }, { status: 400 });
    }

    if (rawText.length > 12000) {
      return Response.json({ error: "메모는 12,000자 이하로 입력하세요." }, { status: 413 });
    }

    if (imageDataUrl.length > 5_500_000) {
      return Response.json({ error: "이미지가 너무 큽니다. 4MB 이하 이미지를 사용하세요." }, { status: 413 });
    }

    const content: OpenAI.Responses.ResponseInputContent[] = [
      {
        type: "input_text",
        text: `${SYSTEM_PROMPT}\n\n[사용자 입력 텍스트]\n${rawText || "(텍스트 없음)"}`,
      },
    ];

    if (imageDataUrl) {
      content.push({
        type: "input_image",
        image_url: imageDataUrl,
        detail: "auto",
      });
    }

    const openai = new OpenAI({ apiKey });
    const response = await openai.responses.parse({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      store: false,
      input: [{ role: "user", content }],
      text: {
        format: zodTextFormat(WorkRecordExtraction, "work_record_extraction"),
      },
    });

    if (!response.output_parsed) {
      return Response.json({ error: "AI가 구조화된 결과를 반환하지 못했습니다." }, { status: 502 });
    }

    return Response.json({ record: response.output_parsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    console.error("Growth Compiler extraction error:", error);
    return Response.json({ error: message }, { status: 500 });
  }
}
