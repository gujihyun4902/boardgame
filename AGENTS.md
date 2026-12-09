# AGENTS.md

AI 코딩 도구(Codex, Cursor 등)가 이 저장소에서 일할 때 읽는 안내예요. 내용은 GEMINI.md와 같아요.

## 새 게임을 만들 때

1. **먼저 `docs/게임-만들기.md`를 처음부터 끝까지 읽고 그대로 따르세요.** 엔진이 주는 도구, 지킬 규칙, 점검 방법이 모두 있어요.
2. `src/games/_sample.js`를 복사해서 시작하세요. 게임은 `src/games/<id>.js` 파일 하나예요.
3. **고칠 수 있는 파일은 내 게임 파일과 `src/games/index.js`의 목록 한 줄뿐이에요.** 공용 파일(`index.html`, `style.css`, `src/main.js`, `src/kit.js`, `src/sound.js`, `src/leaderboard.js`, `src/config.js`)과 다른 사람의 게임 파일은 고치지 마세요. 공용 파일이 고장 나면 모든 게임이 한꺼번에 멈춰요.
4. 올리기 전에 반드시 점검하고 결과를 사용자에게 그대로 보고하세요.
   - `node --check src/games/<id>.js`
   - `node tools/check.mjs ./<id>.js`: `문제 0개`여야 해요.
   - 브라우저에서 `?test&game=./<id>.js`로 열어 한 판을 끝까지 해 봐야 해요. 직접 못 했다면 사용자에게 해 봐 달라고 말하세요.
5. 화면 문구와 주석은 한국어 해요체로 쓰세요(데구리 대사는 반말). 실제 동료 이름, 회사 내부 정보, 다른 회사 보드게임의 이름·그림은 넣지 마세요.
