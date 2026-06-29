# Growth Compiler — Vercel Edition

사진이나 짧은 업무 메모를 `지시·과제 → 목적 → 처리 방향 → 실제 수행 → 결과·성과 → 정량 근거 → 학습·역량` 구조로 변환하고, 주·월·연 단위 지표를 제공하는 Next.js 기반 AI Agent MVP입니다.

## 포함 기능

- 모바일·PC 반응형 웹 화면
- 사진(JPG/PNG/WEBP) 또는 자유 메모 입력
- OpenAI Vision + Structured Outputs 기반 정형 기록 초안
- 사용자의 검토 후 저장
- 프로젝트·성과·역량 검색
- 완료율, 정량 근거 기록률, 주도 수행 비율, 투입시간 집계
- JSON 백업·복원
- CSV 내보내기
- 예시 데이터

## 중요한 데이터 저장 방식

현재 버전은 별도 데이터베이스 없이 **브라우저 localStorage**에 기록합니다.

- 같은 기기·같은 브라우저에서는 계속 유지됩니다.
- 다른 휴대폰이나 PC와 자동 동기화되지 않습니다.
- 브라우저 데이터를 지우면 기록도 삭제될 수 있습니다.
- `JSON 백업` 버튼으로 주기적으로 백업할 수 있습니다.
- 실제 다기기 동기화가 필요하면 Neon·Supabase 같은 외부 DB를 연결해야 합니다.

## 로컬 실행

Node.js 22를 권장합니다.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local`:

```env
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-5.5
```

브라우저에서 `http://localhost:3000`을 엽니다.

## Vercel 배포

자세한 단계는 [`DEPLOY_GUIDE_KO.md`](./DEPLOY_GUIDE_KO.md)를 참고하세요.

핵심 순서:

1. 이 폴더 안의 파일을 GitHub 저장소에 업로드
2. Vercel에서 `Add New → Project`
3. GitHub 저장소 Import
4. Environment Variables에 `OPENAI_API_KEY`, `OPENAI_MODEL` 등록
5. Deploy

Next.js 프로젝트이므로 Framework Preset과 Build Command는 Vercel이 자동 감지합니다.

## 보안 주의

AI 분석을 실행하면 입력한 텍스트와 이미지가 OpenAI API로 전송됩니다.
회사 기밀, 고객정보, 개인정보, 상세 설계, 미공개 수치는 회사 승인 없이 입력하지 마세요.
실제 현업 사용 시 회사 승인 API, 사내 모델, 접근권한, 암호화, 감사 로그 및 민감정보 마스킹이 필요합니다.
