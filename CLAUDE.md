# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

회사 사람들이 각자 한 판씩 하고 순위표에 기록을 남기는 픽셀 보드게임 모음 웹앱이에요. 빌드 도구와 패키지 매니저 없이 정적 파일(`index.html` + ES 모듈)을 그대로 GitHub Pages에 올려요. 휴대폰(주로 아이폰 17 Plus, 402×874)과 컴퓨터 모두에서 돌아가야 해요. 화면 문구와 코드 주석은 한국어 해요체로 쓰고, 마스코트 데구리의 대사는 친근한 반말이에요.

## 다른 사람이 게임을 만들 때

회사 동료들이 협업자로 이 저장소에 직접 올려요. **새 게임을 만들어 달라는 요청을 받으면 `docs/게임-만들기.md`를 먼저 읽고 그대로 따르세요.** 고칠 수 있는 파일은 그 사람의 게임 파일(`src/games/<id>.js`)과 `src/games/index.js`의 목록 한 줄뿐이에요. 공용 파일과 다른 사람 게임은 저장소 주인이 요청할 때만 고쳐요. 제미나이용은 `GEMINI.md`, 다른 AI 도구용은 `AGENTS.md`에 같은 안내가 있어요.

## 실행과 확인

```sh
python -m http.server 8765            # file://로는 모듈이 안 열려요
for f in src/*.js src/games/*.js; do node --check "$f"; done
node tools/check.mjs [./추가파일.js]   # 게임 파일 필수 값 점검 (설치 없음, GitHub Actions도 이걸 돌려요)
```

- `?test`: 순위표를 이 브라우저(localStorage)에만 저장하고 `window.__test`(`games`, `start(id)`, `run`)를 만들어요.
- `?game=./파일.js`: 목록에 없는 게임도 불러와요(견본 `_sample.js`, 만드는 중인 게임). `?play=<id>`는 바로 그 게임을 시작해요.
- 자동으로 끝까지 둬 보려면 puppeteer-core로 Edge(`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`)를 띄워 `.cell.can`/`.cell`, 결과 창의 `[data-home]`/`[data-again]`, 고르기 창의 `[data-c]`를 눌러요. 끝났는지는 `__test.run.ended`로 봐요. 이 저장소에는 puppeteer가 없어서, `../escape/tools/playtest/node_modules/puppeteer-core`를 빌려 썼어요.

## 구조

- **엔진 (`src/main.js`)**: 첫 화면(게임 카드 목록 + 게임별 순위표 ◀▶), 닉네임(`bg_nick`, 처음 게임할 때 물어요), 게임 화면(타이머, 점수판, 판, 내 기록 줄, 데구리 말풍선, 규칙 보기/처음부터), 창(`openDialog`)을 맡아요. 판 하나는 `run` 객체 하나예요. `stopRun()`이 `run.alive = false`로 만들고 타이머를 지우면, `ctx.wait`가 다시 깨어나지 않아서 게임 코드가 저절로 멈춰요. `ctx`의 모든 함수는 `r.alive`를 확인해요.
- **게임 (`src/games/*.js`)**: `{ id, name, desc, author, mode, minutes, solo?, rules[], score: { label, order: 'high'|'low', format? }, thumb?(kit), start(ctx) }`. `start`는 `{ dispose() }`를 돌려줄 수 있어요. `ctx`의 내용은 `docs/게임-만들기.md` 4번 표에 있어요. 문서와 엔진을 함께 바꿔요.
- **불러오기 (`src/games/index.js`)**: `GAME_FILES`를 파일마다 따로 `import`해서, 하나가 깨져도 그 게임만 "오류로 쉬는 중" 카드가 돼요. id 규칙(`^[a-z0-9][a-z0-9-]{1,29}$`)이 틀리거나 겹쳐도 쉬어요. `start`에서 오류가 나면 첫 화면으로 돌아가 알림만 떠요.
- **그림 (`src/kit.js`)**: 모두 글자 격자로 그린 픽셀 SVG예요(`px`). 데구리(`mascot`, 표정 4개), 돌(`stone`), 말(`pawn`), 주사위(`die`), 작은 그림(`icon`), 판(`grid`).
- **소리 (`src/sound.js`)**: 파일 없이 WebAudio 사각파로 만들어요. 첫 터치 때 `unlock()`.
- **순위표 (`src/leaderboard.js`, `leaderboard/apps-script.gs`)**: `config.js`의 `SHEET_URL`이 비어 있으면 localStorage, 있으면 구글 Apps Script 웹 앱에 저장해요. POST는 `Content-Type: text/plain`(CORS 사전 확인을 피하려고). 사람마다 최고 기록 하나 + 기록 횟수(`count`)로 묶고, 점수가 같으면 시간이 짧은 쪽이 위예요. 이 묶기 규칙은 `rankRows`와 Apps Script `doGet` 두 곳에 있어서 함께 고쳐요. Apps Script를 고치면 사용자가 새 버전으로 다시 배포해야 해요. 이 기기 기록(`bg_best_<id>`, `bg_today_<id>`)은 게임 화면의 "내 최고 / 오늘" 칸에 써요.

## 디자인

픽셀 테마 **소다 하늘**에 게임판만 매끈한 그림이에요(사용자가 시안 A를 골랐어요. 처음 골랐던 분홍 '딸기우유'에서 바꿨어요). 하늘 바탕 `#eaf6ff`에 32px 하늘색 체크, 노란 판 `#ffd15c`/칸 `#ffe08a`(둥근 모서리), 글자·테두리 `#2f3e66`, 주황 `#ff7a59`, 노랑 `#fff1a8`, 갈무리 도트 글꼴(`Galmuri11`, jsdelivr의 galmuri@2.40.3). 화면 테두리는 네 방향 `box-shadow`로 각지게 만들고(`.pb`), 오른쪽 아래에 하늘색 그림자를 둬요. **판 위의 돌·말·주사위·칸 그림(`kit.js`의 `stone`, `pawn`, `die`, `icon`)은 픽셀이 아닌 매끈한 SVG예요.** 사용자가 "게임 부분은 픽셀 아닌 게 맞다"고 했어요. 데구리(`mascot`)와 화면 꾸밈은 픽셀이에요. SVG 그라데이션 id는 그림마다 달라야 해요(`gid`). 같은 id가 숨겨진 첫 화면에 먼저 있으면 색이 안 나와요. 첫 화면과 게임 화면은 스크롤 없이 한 화면을 채워요. 판은 `container-type:size`로 남는 공간에 맞는 정사각형이 돼요. 테마를 바꾸면 데구리와 아이콘(`icon/`, 주소의 `?v=` 숫자도 올려요)도 같이 바꿔요.

화면을 바꾸기 전에는 402×874 시안을 먼저 보여 주고 사용자가 고른 뒤에 적용해요.
