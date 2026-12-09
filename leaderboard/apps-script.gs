// 보드게임 방 순위표 — 구글 Apps Script
// 구글 스프레드시트 → 확장 프로그램 → Apps Script에 이 내용을 그대로 붙여넣고
// "배포 → 새 배포 → 웹 앱"으로 배포해요. 자세한 순서는 README.md에 있어요.

const SHEET_NAME = '기록';
const HEADER = ['시각', '게임', '닉네임', '점수', '시간(초)'];
// 게임 id: 영어 소문자·숫자·- 로 된 2~30자 (새 게임도 따로 등록하지 않아도 받아요)
const GAME_ID = /^[a-z0-9][a-z0-9-]{1,29}$/;

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADER);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 순위표 읽기: ?game=flip&order=high
// 사람마다 가장 좋은 기록 하나와 기록 횟수(count)를 돌려줘요. 점수가 같으면 시간이 짧은 쪽이 위예요.
function doGet(e) {
  const p = (e && e.parameter) || {};
  const game = String(p.game || '');
  const sign = p.order === 'low' ? 1 : -1;
  const best = {};
  sheet_().getDataRange().getValues().slice(1).forEach(function (v) {
    if (v[1] !== game) return;
    const row = { name: String(v[2]), score: Number(v[3]), time: Number(v[4]), count: 1 };
    const had = best[row.name];
    if (!had) { best[row.name] = row; return; }
    const better = sign * (row.score - had.score) || row.time - had.time;
    const count = had.count + 1;
    best[row.name] = better < 0 ? row : had;
    best[row.name].count = count;
  });
  const rows = Object.keys(best).map(function (k) { return best[k]; })
    .sort(function (a, b) { return sign * (a.score - b.score) || a.time - b.time; })
    .slice(0, 50);
  return json_({ rows: rows });
}

// 기록 저장
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  const game = String(d.game || '');
  const name = String(d.name || '').trim().slice(0, 12);
  const score = Number(d.score);
  const time = Math.round(Number(d.time));
  // 너무 이상한 기록은 받지 않아요 (점수 ±100만 넘음, 2초 미만, 3시간 초과)
  if (!GAME_ID.test(game) || !name || !isFinite(score) || Math.abs(score) > 1e6 || !(time >= 2 && time <= 3 * 60 * 60)) {
    return json_({ ok: false, error: 'invalid' });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    sheet_().appendRow([new Date(), game, name, score, time]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}
