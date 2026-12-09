// 게임 파일 점검: 설치 없이 node만으로 돌아가요.  node tools/check.mjs [./내게임.js ...]
// 목록(src/games/index.js)의 게임과 견본, 그리고 인자로 준 파일을 불러와서 꼭 있어야 할 값이 있는지 봐요.
// 실제로 두어 보는 확인은 브라우저에서 해요 (docs/게임-만들기.md의 "확인하기").
import { pathToFileURL } from 'url';
import { resolve } from 'path';

const ID_RULE = /^[a-z0-9][a-z0-9-]{1,29}$/;
const root = resolve(import.meta.dirname, '..');
const { GAME_FILES } = await import(pathToFileURL(resolve(root, 'src/games/index.js')));
const files = [...new Set([...GAME_FILES, './_sample.js', './_sample-online.js', ...process.argv.slice(2)])];
const { rng } = await import(pathToFileURL(resolve(root, 'src/rng.js')));

// 친구랑 하는 게임: 필요한 함수가 있는지 보고, 데구리끼리 끝까지 둬 봐요
function checkMulti(g, bad) {
  const p = g.players;
  if (!Number.isInteger(p.min) || !Number.isInteger(p.max) || p.min < 2 || p.max > 6 || p.min > p.max) return bad('players는 { min, max } (2~6명)이어야 해요');
  for (const f of ['setup', 'current', 'play', 'result', 'bot', 'view']) if (typeof g[f] !== 'function') return bad(f + ' 함수가 없어요');
  for (let n = p.min; n <= p.max; n++) {
    for (const seed of [1, 42, 2026]) {
      let s = g.setup(n, rng(seed)), moves = 0;
      const first = JSON.stringify(g.setup(n, rng(seed)));
      if (JSON.stringify(s) !== first) return bad('setup이 같은 씨앗에서 다른 상태를 만들어요 (Math.random을 쓰면 안 돼요)');
      while (!g.result(s)) {
        // 동시에 하는 게임은 actors 중 데구리 수가 있는 사람이 둬요
        let cur = g.current(s), a = null;
        if (g.actors) {
          for (const p of g.actors(s)) { a = g.bot(s, p, rng(seed * 1000 + moves + p)); if (a) { cur = p; break; } }
          if (!a) return bad('actors 중 아무도 데구리 수(bot)를 내지 않아서 판이 멈춰요');
        } else {
          if (!Number.isInteger(cur) || cur < 0 || cur >= n) return bad(`current가 0~${n - 1} 사이 번호를 돌려주지 않아요 (끝나지 않았는데 ${cur})`);
          a = g.bot(s, cur, rng(seed * 1000 + moves));
        }
        if (JSON.stringify(a).length > 2000) return bad('action이 너무 커요 (2000자 이하)');
        const before = JSON.stringify(s);
        const next = g.play(s, cur, JSON.parse(JSON.stringify(a)));
        if (JSON.stringify(s) !== before) return bad('play가 원래 상태를 바꿨어요 (새 상태를 만들어 돌려줘야 해요)');
        if (!next) return bad(`데구리(bot)의 수를 play가 받아 주지 않아요: ${JSON.stringify(a)}`);
        s = JSON.parse(JSON.stringify(next));
        if (++moves > 3000) return bad(`${n}명 판이 3000수가 넘도록 안 끝나요`);
      }
      const r = g.result(s);
      if (!Array.isArray(r.winners)) return bad('result에 winners 배열이 없어요');
      if (!g.actors && g.current(s) !== -1) return bad('끝났는데 current가 -1이 아니에요');
    }
  }
}

let problems = 0;
const seen = new Map();
for (const f of files) {
  const before = problems;
  const bad = (msg) => { problems++; console.log(`✗ ${f}: ${msg}`); };
  let g;
  try {
    g = (await import(pathToFileURL(resolve(root, 'src/games', f)))).default;
  } catch (e) { bad('불러오지 못했어요 — ' + e.message); continue; }
  if (!g) { bad('export default가 없어요'); continue; }
  if (!ID_RULE.test(g.id || '')) bad(`id "${g.id}"가 규칙(영어 소문자·숫자·-, 2~30자)에 안 맞아요`);
  if (seen.has(g.id)) bad(`id "${g.id}"가 ${seen.get(g.id)}와 겹쳐요`);
  seen.set(g.id, f);
  if (!g.name) bad('name이 없어요');
  if (!g.desc) bad('desc가 없어요');
  if (!Array.isArray(g.rules) || !g.rules.length) bad('rules(규칙 목록)가 없어요');
  if (g.players) checkMulti(g, bad);
  else if (typeof g.start !== 'function') bad('start(ctx) 함수가 없어요');
  if (!g.score || !['high', 'low'].includes(g.score.order)) bad("score.order는 'high'나 'low'여야 해요");
  else if (g.score.format && typeof g.score.format(1) !== 'string') bad('score.format은 글자를 돌려줘야 해요');
  if (g.thumb && typeof g.thumb !== 'function') bad('thumb은 함수여야 해요');
  if (problems === before) console.log(`✓ ${f} (${g.id} · ${g.name})`);
}
console.log(problems ? `문제 ${problems}개` : '문제 0개');
process.exit(problems ? 1 : 0);
