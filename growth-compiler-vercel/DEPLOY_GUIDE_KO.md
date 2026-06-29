# Growth Compiler를 Vercel URL로 배포하는 방법

## 0. 준비물

- GitHub 계정
- Vercel 계정
- AI 사진·메모 변환을 사용할 경우 OpenAI API Key

API Key가 없어도 화면, 수동 기록, 저장 기록, 리포트, JSON/CSV 기능은 동작합니다.

---

## 1. GitHub 저장소 만들기

1. GitHub에 로그인합니다.
2. 우측 상단 `+` → `New repository`를 선택합니다.
3. Repository name을 `growth-compiler`로 입력합니다.
4. 과제 시연용은 `Public`을 선택합니다.
5. `Create repository`를 누릅니다.

---

## 2. 소스 파일 업로드

GitHub 저장소 화면에서:

1. `Add file`
2. `Upload files`
3. 이 프로젝트 폴더 안의 파일을 모두 업로드
4. `Commit changes`

저장소 첫 화면에서 `app`, `lib`, `public`, `package.json`이 바로 보여야 합니다.

다음 폴더는 업로드하지 않습니다.

- `node_modules`
- `.next`
- `.env`
- `.env.local`

다운로드한 ZIP에는 위 불필요한 폴더가 포함되어 있지 않습니다.

---

## 3. Vercel에서 프로젝트 가져오기

1. Vercel에 GitHub 계정으로 로그인합니다.
2. Dashboard에서 `Add New...` → `Project`를 누릅니다.
3. `Import Git Repository`에서 `growth-compiler`를 선택합니다.
4. `Import`를 누릅니다.

설정은 다음처럼 확인합니다.

| 항목 | 값 |
|---|---|
| Framework Preset | Next.js |
| Root Directory | `./` |
| Build Command | 자동 설정 (`next build`) |
| Output Directory | 자동 설정 |
| Install Command | 자동 설정 (`npm install`) |

파일을 저장소 안의 하위 폴더에 올렸다면 Root Directory에서 그 폴더를 선택해야 합니다. 가장 쉬운 방법은 `package.json`이 저장소 첫 화면에 보이게 업로드하는 것입니다.

---

## 4. OpenAI API Key 등록

배포 설정 화면에서 `Environment Variables`를 펼칩니다.

다음 두 값을 추가합니다.

| Name | Value |
|---|---|
| `OPENAI_API_KEY` | 본인의 API Key |
| `OPENAI_MODEL` | `gpt-5.5` |

API Key는 코드나 GitHub에 직접 적지 않습니다.

API 계정에서 기본 모델을 사용할 수 없다는 오류가 발생하면 `OPENAI_MODEL`을 본인의 계정에서 이용 가능한 이미지 입력 및 Structured Outputs 지원 모델명으로 변경합니다.

---

## 5. Deploy

1. `Deploy` 버튼을 누릅니다.
2. 배포가 완료되면 `Continue to Dashboard` 또는 `Visit`를 누릅니다.
3. 다음과 같은 URL이 생성됩니다.

```text
https://growth-compiler-xxxx.vercel.app
```

이 URL을 휴대폰에 보내면 바로 접속할 수 있습니다.

---

## 6. URL 이름 변경

1. Vercel Dashboard에서 해당 Project 선택
2. `Settings`
3. `Domains`
4. 원하는 주소 입력

예:

```text
growth-compiler-jw.vercel.app
```

이미 다른 사람이 사용 중인 주소는 선택할 수 없습니다.

---

## 7. GitHub 수정 사항을 URL에 반영

GitHub의 `main` 브랜치에 파일을 수정하거나 새 Commit을 올리면 Vercel이 Production 배포를 자동 생성합니다.
다른 브랜치나 Pull Request는 별도의 Preview URL로 확인할 수 있습니다.

환경변수를 수정한 경우 기존 배포에는 바로 적용되지 않으므로 새로 Redeploy해야 합니다.

---

## 8. 모바일 사용 방법

1. 배포 URL을 휴대폰 브라우저에서 엽니다.
2. iPhone Safari: 공유 버튼 → `홈 화면에 추가`
3. Android Chrome: 메뉴 → `홈 화면에 추가` 또는 `앱 설치`

이렇게 하면 일반 앱 아이콘처럼 실행할 수 있습니다.

---

## 9. 데이터가 저장되는 위치

현재 MVP 기록은 Vercel 서버가 아니라 사용자의 브라우저에 저장됩니다.

- PC에서 작성한 기록은 휴대폰에 자동으로 나타나지 않습니다.
- 휴대폰에서 작성한 기록은 해당 휴대폰 브라우저에 저장됩니다.
- 기기를 이동할 때는 하단 `JSON 백업` → 다른 기기에서 `복원`을 사용합니다.

과제 시연에는 이 방식이 가장 빠르고 무료입니다.
실제 개인 기록 서비스로 발전시킬 때는 Neon 또는 Supabase DB, 사용자 로그인 기능을 연결해야 합니다.

---

## 10. 자주 발생하는 오류

### `404: NOT_FOUND`

Vercel의 Root Directory가 잘못 설정된 경우가 많습니다. `package.json`과 `app` 폴더가 있는 위치를 Root Directory로 지정합니다.

### `OPENAI_API_KEY가 설정되지 않았습니다`

Project → `Settings` → `Environment Variables`에서 키를 추가한 뒤 `Deployments` → 최신 배포 메뉴 → `Redeploy`를 실행합니다.

### AI 분석 시 `model not found` 또는 권한 오류

`OPENAI_MODEL` 값을 API 계정에서 이용 가능한 모델명으로 변경한 뒤 Redeploy합니다.

### 사진이 너무 크다는 오류

4MB 이하의 JPG, PNG 또는 WEBP 이미지를 사용합니다. 휴대폰 사진은 캡처하거나 이미지 크기를 줄인 뒤 업로드합니다.

### 다른 기기에서 기록이 보이지 않음

오류가 아니라 현재 브라우저 저장 방식의 특성입니다. JSON 백업·복원 또는 외부 데이터베이스 연결이 필요합니다.
