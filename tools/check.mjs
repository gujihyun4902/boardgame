// 게임 파일 점검: 설치 없이 node만으로 돌아가요.  node tools/check.mjs [./내게임.js ...]
// 목록(src/games/index.js)의 게임과 견본, 그리고 인자로 준 파일을 불러와서 꼭 있어야 할 값이 있는지 봐요.
// 실제로 두어 보는 확인은 브라우저에서 해요 (docs/게임-만들기.md의 "확인하기").
import { pathToFileURL } from 'url';
import { resolve } from 'path';

const ID_RULE = /^[a-z0-9][a-z0-9-]{1,29}$/;
const root = resolve(import.meta.dirname, '..');
const { GAME_FILES } = await import(pathToFileURL(resolve(root, 'src/games/index.js')));
const files = [...new Set([...GAME_FILES, './_sample.js', ...process.argv.slice(2)])];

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
  if (typeof g.start !== 'function') bad('start(ctx) 함수가 없어요');
  if (!g.score || !['high', 'low'].includes(g.score.order)) bad("score.order는 'high'나 'low'여야 해요");
  else if (g.score.format && typeof g.score.format(1) !== 'string') bad('score.format은 글자를 돌려줘야 해요');
  if (g.thumb && typeof g.thumb !== 'function') bad('thumb은 함수여야 해요');
  if (problems === before) console.log(`✓ ${f} (${g.id} · ${g.name})`);
}
console.log(problems ? `문제 ${problems}개` : '문제 0개');
process.exit(problems ? 1 : 0);
