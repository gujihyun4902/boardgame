// 아슬아슬 한계선: 숨긴 카드 두 장과 깔아 둔 카드로 한계 숫자에 가까이 가면서 칩을 거는 2~6명 블러핑 카드 게임이에요.
//  - 한 판: 참가비 → 한계 숫자(5~12) → 3장(2장은 나만) → 베팅 → 한 장 더/그만 → 베팅 → 공개
//  - 모든 수에 s.k(몇 번째 수인지)를 같이 보내서, 늦게 도착한 옛날 버튼은 저절로 버려져요.
import { rng } from '../rng.js';

const START = 30, MAX_ROUND = 15;
const COUNTS = [[-1, 7], [1, 7], [2, 6], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1]];
const DECK = COUNTS.flatMap(([v, c]) => Array(c).fill(v));
const anteOf = (rnd) => 1 + Math.floor((rnd - 1) / 2);          // 2판마다 참가비가 1개씩 올라요
const sum = (a) => a.reduce((t, v) => t + v, 0);
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 규칙 (순수 함수) ----------
const live = (s, i) => !s.out[i] && !s.fold[i];
const liveList = (s) => s.chips.map((_, i) => i).filter((i) => live(s, i));
// 남은 사람 중 칩이 가장 적은 사람이 따라올 수 있는 데까지만 걸 수 있어요
const capOf = (s) => Math.min(...liveList(s).map((i) => s.chips[i] + s.put[i]));
function after(s, from, ok) {
  for (let d = 1; d <= s.n; d++) { const i = (from + d) % s.n; if (ok(i)) return i; }
  return -1;
}
function setup(n, r) {
  const z = (v) => Array(n).fill(v);
  const s = { n, seed: Math.floor(r() * 2 ** 31), rnd: 0, first: Math.floor(r() * n), k: 0, chips: z(START), out: z(false), outAt: z(0) };
  s.first = (s.first + n - 1) % n;
  return deal(s);
}
function deal(s) {
  s.rnd++;
  const r = rng((s.seed + s.rnd * 7919) >>> 0), z = (v) => Array(s.n).fill(v);
  s.first = after(s, s.first, (i) => !s.out[i]);
  s.deck = shuffle([...DECK], r);
  s.limit = 5 + Math.floor(r() * 8);
  s.ante = anteOf(s.rnd);
  s.fold = z(false); s.stay = z(false); s.pot = 0; s.show = null;
  s.hand = s.out.map((o) => (o ? [] : s.deck.splice(0, 3)));     // 앞의 두 장이 숨긴 카드예요
  s.paid = s.out.map((o, i) => { const v = o ? 0 : Math.min(s.ante, s.chips[i]); s.chips[i] -= v; s.pot += v; return v; });
  return street(s, 'bet1');
}
// 베팅 한 바퀴 시작
function street(s, phase) {
  s.phase = phase; s.level = 0; s.raises = 0;
  s.put = Array(s.n).fill(0); s.acted = Array(s.n).fill(false); s.did = Array(s.n).fill('');
  s.turn = s.first - 1 + s.n;
  return stepBet(s);
}
function stepBet(s) {
  const L = liveList(s);
  if (L.length === 1) return finishRound(s, false);
  const c = capOf(s);
  s.turn = after(s, s.turn, (i) => live(s, i) && (s.put[i] < s.level || (!s.acted[i] && c > s.level)));
  if (s.turn >= 0) return s;
  if (s.phase === 'bet2') return finishRound(s, true);
  s.phase = 'hit'; s.did = Array(s.n).fill(''); s.turn = s.first - 1 + s.n;
  return stepHit(s);
}
function stepHit(s) {
  s.turn = s.deck.length ? after(s, s.turn, (i) => live(s, i) && !s.stay[i]) : -1;
  return s.turn >= 0 ? s : street(s, 'bet2');
}
function finishRound(s, open) {
  let win = liveList(s);
  if (open) {
    const ok = win.filter((i) => sum(s.hand[i]) <= s.limit);
    if (ok.length) {                                             // 모두 넘었으면 다 같이 나눠요
      const best = Math.max(...ok.map((i) => sum(s.hand[i])));
      const near = ok.filter((i) => sum(s.hand[i]) === best);
      const many = Math.max(...near.map((i) => s.hand[i].length));
      win = near.filter((i) => s.hand[i].length === many);
    }
  }
  const got = Array(s.n).fill(0), each = Math.floor(s.pot / win.length);
  let rest = s.pot - each * win.length;
  for (let d = 0; d < s.n; d++) { const i = (s.first + d) % s.n; if (win.includes(i)) { got[i] = each + (rest > 0 ? 1 : 0); rest--; } }
  got.forEach((g, i) => { s.chips[i] += g; });
  s.show = { open, win, got };
  s.phase = 'show'; s.turn = -1;
  return s;
}
function play(state, p, a) {
  if (!a || a.k !== state.k || !(p >= 0 && p < state.n)) return null;
  const s = structuredClone(state);
  s.k++;
  if (s.phase === 'show') {
    if (a.t !== 'next') return null;
    s.chips.forEach((c, i) => { if (!s.out[i] && c <= 0) { s.out[i] = true; s.outAt[i] = s.rnd; } });
    if (s.out.filter((o) => !o).length <= 1 || s.rnd >= MAX_ROUND) { s.phase = 'end'; return s; }
    return deal(s);
  }
  if (s.phase === 'end') return null;
  // 너무 오래 멈춘 사람은 아무 폰이나 대신 넘겨 줄 수 있어요 (체크, 안 되면 포기 / 그만 받기)
  if (a.t === 'late') { p = s.turn; a = { t: s.phase === 'hit' ? 'stay' : s.put[p] < s.level ? 'fold' : 'call' }; }
  if (p !== s.turn) return null;
  if (s.phase === 'hit') {
    if (a.t === 'hit') { s.hand[p].push(s.deck.shift()); s.did[p] = 'hit'; }
    else if (a.t === 'stay') { s.stay[p] = true; s.did[p] = 'stay'; }
    else return null;
    return stepHit(s);
  }
  if (a.t === 'fold') { s.fold[p] = true; s.did[p] = 'fold'; }
  else if (a.t === 'call') { s.did[p] = pay(s, p, s.level) ? 'call' : 'check'; }
  else if (a.t === 'raise') {
    if (!Number.isInteger(a.v) || a.v < 1 || s.level + a.v > capOf(s)) return null;
    s.level += a.v; pay(s, p, s.level); s.raises++;
    s.did[p] = 'raise' + a.v; s.acted.fill(false);
  } else return null;
  s.acted[p] = true;
  return stepBet(s);
}
function pay(s, p, to) { const v = to - s.put[p]; s.chips[p] -= v; s.put[p] = to; s.paid[p] += v; s.pot += v; return v; }
function result(s) {
  if (s.phase !== 'end') return null;
  const top = Math.max(...s.chips);
  return { winners: s.chips.map((_, i) => i).filter((i) => s.chips[i] === top), scores: s.chips.map((c, i) => (s.out[i] ? s.outAt[i] - 100 : c)) };
}

// ---------- 데구리 ----------
// 남의 숨긴 카드는 안 봐요. 안 보이는 카드를 아무렇게나 나눠 보고 이길 확률을 어림해요
function chance(s, p, r, force, N = 90) {
  const pool = [...DECK], drop = (v) => pool.splice(pool.indexOf(v), 1);
  s.hand.forEach((h, i) => h.forEach((v, j) => { if (i === p || j >= 2) drop(v); }));
  const foes = liveList(s).filter((i) => i !== p), more = s.phase !== 'bet2';
  let w = 0;
  for (let t = 0; t < N; t++) {
    const d = shuffle([...pool], r);
    const run = (h, stop) => { let v = sum(h), c = h.length; while (!stop && s.limit - v >= 3 && c < 12 && d.length) { v += d.pop(); c++; } return v > s.limit ? -99 : v * 20 + c; };
    const mine = [...s.hand[p]];
    if (force === 'hit' && d.length) mine.push(d.pop());
    const me = run(mine, !more || force === 'stay' || s.stay[p]);
    let win = 1;
    for (const i of foes) { const f = run([d.pop() ?? 1, d.pop() ?? 1, ...s.hand[i].slice(2)], !more || s.stay[i]); if (f > me) { win = 0; break; } if (f === me) win *= 0.5; }
    w += win;
  }
  return w / N;
}
function bot(s, p, r) {
  const k = s.k;
  if (s.phase === 'show') return { t: 'next', k };
  if (s.phase === 'hit') {
    const v = sum(s.hand[p]);
    if (v >= s.limit) return { t: v > s.limit && s.limit - v >= -1 && r() < 0.6 ? 'hit' : 'stay', k };   // 살짝 넘었으면 -1을 노려요
    return { t: chance(s, p, r, 'hit') > chance(s, p, r, 'stay') ? 'hit' : 'stay', k };
  }
  const foes = liveList(s).length - 1, w = chance(s, p, r), need = s.level - s.put[p], room = capOf(s) - s.level;
  const odds = need / (s.pot + need), fair = 1 / (foes + 1);
  const bluff = s.raises < 2 && r() < 0.09;
  if (room > 0 && s.raises < 4 && (bluff || (w > fair * 1.35 + s.raises * 0.12 && r() < 0.7))) {
    const v = Math.max(1, Math.round(s.pot * (0.15 + r() * 0.4) * (w > 0.75 ? 1.4 : 1)));
    return { t: 'raise', v: Math.min(room, v, w > 0.85 ? 3 + s.ante : 1 + s.ante), k };   // 웬만하면 한 번에 다 걸진 않아요
  }
  if (!need) return { t: 'call', k };
  return { t: w * 0.92 + r() * 0.08 > odds + s.raises * 0.04 ? 'call' : 'fold', k };
}

// ---------- 화면 ----------
const FACES = ['#ff7a59', '#5b7cff', '#2fae86', '#e39512', '#9a70ee', '#f0587f'];
const THEME = {
  '--bg': '#e3f0e2', '--check': '#d2e5d199', '--card': '#fffdf5', '--ink': '#1f3b36', '--soft': '#6d837b', '--shade': '#b3cdb8',
  '--chip': '#ffe7a6', '--line': '#d8e2d3', '--accent': '#d8452f', '--on': '#fff1bd',
};
const SHOW_MS = 7000, FOLD_MS = 3200, TURN_MS = 40000;
const TONE = { '-1': '#6a4bc4', 1: '#2c7be0', 2: '#1c93a8', 3: '#2b8a5e', 4: '#8a8a12', 5: '#d07b12', 6: '#dd5a24', 7: '#c92f3f' };
const DID = { check: '체크', call: '콜', fold: '포기', hit: '한 장 더!', stay: '그만!' };
const didText = (d) => (d.startsWith('raise') ? `+${d.slice(5)} 올려!` : DID[d] || '');
const CSS = `
.ll{flex:1;min-height:0;display:flex;flex-direction:column;gap:9px;color:var(--ink)}
.ll-top{flex:none;display:flex;gap:10px;margin:0 3px}
.ll-lim{flex:none;width:104px;height:92px;text-align:center;background:var(--accent);color:#fff;box-shadow:0 0 0 3px var(--ink);padding-top:6px}
.ll-lim small{display:block;font-size:12px;line-height:1.3}.ll-lim b{display:block;font:700 54px/1.1 var(--font)}
.ll-lim.roll b{animation:llroll .12s infinite}
.ll-info{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.ll-pot{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;background:var(--chip);box-shadow:0 0 0 3px var(--ink)}
.ll-pot i{width:22px;height:22px}.ll-pot span{font-size:13px}.ll-pot b{margin-left:auto;font-size:26px}
.ll-say{height:38px;font-size:13px;font-weight:700;line-height:1.35;display:flex;align-items:center}
.ll-tb{flex:1;min-height:0;margin:3px;padding:6px;background:#2f7a62;box-shadow:0 0 0 3px var(--ink),6px 6px 0 3px var(--shade);display:flex;flex-direction:column;gap:5px;justify-content:center}
.ll-r{flex:1 1 0;min-height:44px;max-height:92px;display:flex;align-items:center;gap:8px;padding:0 8px;background:#276a55;color:#fff;box-shadow:inset 5px 0 0 var(--c)}
.ll-r .who{flex:none;width:76px;padding-left:5px;min-width:0}.ll-r .who b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ll-r .who span{display:flex;align-items:center;gap:4px;font-size:14px;font-weight:700;color:#ffe08a}.ll-r .who i{width:13px;height:13px}
.ll-r .st{flex:none;width:74px;text-align:right;font-size:12px;line-height:1.35}.ll-r .st b{display:block;font-size:13px;color:#ffe9a8;white-space:nowrap}
.ll-r.turn{background:#3b8f74;box-shadow:inset 5px 0 0 var(--c),0 0 0 3px #ffe08a}
.ll-r.off{opacity:.45}.ll-r.win{background:#c98a12;box-shadow:inset 5px 0 0 var(--c),0 0 0 3px #fff1bd}
.ll-r.win .st b,.ll-r.win .who span{color:#fff}
.ll-cs{flex:1;min-width:0;display:flex;align-items:center}
.ll-slot{flex:0 1 calc(var(--w) + 4px);min-width:0}.ll-slot:last-child{flex-shrink:0}
.ll-c{width:var(--w);height:calc(var(--w)*1.38);border-radius:5px;background:#fffdf5;color:var(--t);box-shadow:0 0 0 2px var(--ink);display:grid;place-items:center;font:700 calc(var(--w)*.56)/1 var(--font);position:relative}
.ll-c.back{background:repeating-linear-gradient(45deg,#e8604a 0 5px,#d8452f 5px 10px);border:3px solid #fffdf5}
.ll-c.new{animation:llnew .32s ease-out backwards;animation-delay:var(--d,0s)}
.ll-c .lock{position:absolute;left:0;right:0;bottom:3px;font-size:9px;text-align:center;color:var(--soft);font-weight:400}
.ll-me{flex:none;margin:3px;padding:9px 11px;background:var(--card);box-shadow:0 0 0 3px var(--ink);display:flex;align-items:center;gap:10px;height:104px}
.ll-me.turn{background:#fff1bd}.ll-me.off .ll-cs{opacity:.4}
.ll-sum{flex:none;width:96px;text-align:center}.ll-sum small{display:block;font-size:11px;color:var(--soft)}.ll-sum b{display:block;font:700 34px/1.15 var(--font)}
.ll-sum em{display:inline-block;font-style:normal;font-size:12px;font-weight:700;color:#fff;background:#2b8a5e;padding:2px 7px;white-space:nowrap}
.ll-sum.over em{background:var(--accent)}.ll-sum.hit em{background:#c98a12}
.ll-mid{flex:none;height:44px;margin:0 3px}
.ll-left{height:44px;display:grid;grid-template-columns:auto repeat(8,1fr);align-items:center;gap:3px;text-align:center;font-size:11px}
.ll-left>small{font-size:11px;line-height:1.25;color:var(--soft);text-align:left;padding-right:4px}
.ll-left div{background:var(--card);height:40px;padding-top:3px;box-shadow:inset 0 0 0 2px var(--line);line-height:1.3}.ll-left div b{display:block;font-size:14px;color:var(--t)}.ll-left .z{opacity:.35}
.ll-step{display:grid;grid-template-columns:52px 1fr 52px 74px;gap:8px;height:44px}
.ll-step button{font:700 22px var(--font);background:var(--card);box-shadow:inset 0 0 0 2px var(--ink)}.ll-step button:last-child{font-size:14px;background:var(--chip)}
.ll-step div{display:grid;place-items:center;font-size:15px;font-weight:700}
.ll-act{flex:none;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:11px;height:64px;margin:3px 3px 8px}
.ll-act button{margin:0;font:700 18px/1.25 var(--font);background:var(--accent);color:#fff}.ll-act button small{display:block;font-size:11px;font-weight:400}
.ll-act .w{background:var(--card);color:var(--ink)}.ll-act .g{background:#2b8a5e}
.ll-act button:disabled,.ll-step button:disabled{opacity:.4;cursor:default}
.ll-act p{margin:0;display:grid;place-items:center;text-align:center;font-size:14px;font-weight:700;color:var(--soft)}
@keyframes llnew{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.12);opacity:1}100%{transform:none}}
@keyframes llroll{50%{transform:translateY(-4px)}}
@media (max-height:760px){.ll{gap:6px}.ll-me{height:86px;padding:4px 10px}.ll-lim{height:78px}.ll-lim b{font-size:42px}.ll-pot{height:36px}.ll-say{height:34px}.ll-act{height:54px}.ll-r{min-height:38px}}
`;
const CHIP = '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><circle cx="12" cy="12" r="11" fill="#d8452f" stroke="#1f3b36" stroke-width="1.6"/><circle cx="12" cy="12" r="8.4" fill="none" stroke="#fffdf5" stroke-width="3.4" stroke-dasharray="4.4 4.4"/><circle cx="12" cy="12" r="5" fill="#fffdf5"/></svg>';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let fast = false;      // 사람이 모두 탈락하고 데구리만 남으면 빨리 넘겨요 (화면이 정해요)

function view(ctx) {
  const { me, names } = ctx, N = names.length;
  ctx.theme(THEME);
  const foes = names.map((_, i) => (me >= 0 ? (me + 1 + i) % N : i)).filter((i) => i !== me);
  ctx.board.innerHTML = `<style>${CSS}</style><div class="ll">
    <div class="ll-top"><div class="ll-lim"><small>한계 숫자</small><b></b></div>
      <div class="ll-info"><div class="ll-pot"><i>${CHIP}</i><span></span><b></b></div><div class="ll-say"></div></div></div>
    <div class="ll-tb">${foes.map((i) => `<div class="ll-r" data-p="${i}" style="--c:${FACES[i % 6]}"><div class="who"><b>${esc(names[i])}</b><span><i>${CHIP}</i><u style="text-decoration:none"></u></span></div><div class="ll-cs"></div><div class="st"></div></div>`).join('')}</div>
    <div class="ll-me"><div class="ll-cs"></div><div class="ll-sum"></div></div>
    <div class="ll-mid"></div><div class="ll-act"></div></div>`;
  const $ = (q) => ctx.board.querySelector(q);
  const limEl = $('.ll-lim'), act = $('.ll-act'), mid = $('.ll-mid'), mine = $('.ll-me');
  if (me < 0) mine.hidden = true;
  let S = null, rnd = 0, seen = names.map(() => 0), opened = false, bet = 1, turnAt = 0, lockUntil = 0, lastSec = -1, rolling = false;

  const card = (v, o = {}) => `<div class="ll-slot"><div class="ll-c${v === null ? ' back' : ''}${o.new ? ' new' : ''}" style="--t:${TONE[v] || ''};--d:${o.d || 0}s">${v === null ? '' : v}${o.lock && S.hand[me].length < 6 ? '<span class="lock">나만 봐</span>' : ''}</div></div>`;
  function cards(s, i, show) {
    const from = seen[i], flip = show && !opened && i !== me;
    return s.hand[i].map((v, j) => card(j < 2 && !show ? null : v, { new: j >= from || (flip && j < 2), d: flip ? 0.25 : from === 0 ? j * 0.12 : 0, lock: j < 2 && i === me && !(s.show && s.show.open) })).join('');
  }
  // 카드가 많아지면 겹치지 않게 조금씩 작아져요
  function fit(box, count, big) {
    const w = Math.max(14, Math.min(big, Math.floor(box.clientWidth / Math.max(1, count)) - 4));
    box.style.setProperty('--w', w + 'px');
  }
  const big = N > 5 ? (innerHeight < 760 ? 24 : 32) : N > 3 ? 32 : 42;
  function send(a) {
    if (Date.now() < lockUntil) return;       // 빠르게 두 번 눌러서 두 장 받는 일을 막아요
    lockUntil = Date.now() + 350;
    ctx.send({ ...a, k: S.k });
  }
  act.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    send(b.dataset.a === 'raise' ? { t: 'raise', v: bet } : { t: b.dataset.a });
  };
  mid.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const room = capOf(S) - S.level;
    bet = b.dataset.d === 'max' ? room : Math.max(1, Math.min(room, bet + +b.dataset.d));
    ctx.sound('tap'); drawMid(S);
  };

  // 멈춘 사람 대신 넘기기와 다음 판 넘기기. 앞 번호 폰이 먼저, 그 폰이 없으면 다른 폰이 조금 뒤에 해요
  function tick() {
    ctx.later(250, tick);
    if (!S || me < 0) return;
    const past = Date.now() - turnAt;
    if (S.phase === 'show') {
      if (past > (fast ? 1300 : S.show.open ? SHOW_MS : FOLD_MS) + me * 700) { turnAt = Date.now() - 4000; ctx.send({ t: 'next', k: S.k }, { quiet: true }); }
    } else if (S.turn >= 0 && !ctx.isBot(S.turn)) {
      const sec = Math.ceil((TURN_MS - past) / 1000);
      if (sec !== lastSec && sec <= 10) { lastSec = sec; if (sec > 0) { say(S.turn === me ? `빨리! ${sec}초 남았어` : `${names[S.turn]} ${sec}초 남음`); if (S.turn === me && sec <= 5) ctx.sound('step'); } }
      if (past > TURN_MS + (S.turn === me ? 0 : 1500 + me * 900)) { turnAt = Date.now() - TURN_MS + 1500; ctx.send({ t: 'late', k: S.k }, { quiet: true }); }
    }
  }
  tick();
  const say = (t) => { $('.ll-say').textContent = t; };

  function drawMid(s) {
    const my = s.turn === me, room = my ? capOf(s) - s.level : 0;
    if (my && s.phase !== 'hit' && room > 0) {
      bet = Math.max(1, Math.min(room, bet));
      mid.innerHTML = `<div class="ll-step"><button data-d="-1"${bet <= 1 ? ' disabled' : ''}>−</button><div>칩 ${bet}개 더 걸기</div><button data-d="1"${bet >= room ? ' disabled' : ''}>+</button><button data-d="max">최대 ${room}</button></div>`;
      const b = act.querySelector('[data-a=raise] small'); if (b) b.textContent = `모두 ${s.level - s.put[me] + bet}개 내기`;
      return;
    }
    // 아직 안 보이는 카드 (덱 + 남의 숨긴 카드)
    const left = Object.fromEntries(COUNTS);
    const all = s.show && s.show.open;
    s.hand.forEach((h, i) => h.forEach((v, j) => { if (j >= 2 || i === me || (all && !s.fold[i])) left[v]--; }));
    mid.innerHTML = `<div class="ll-left"><small>안 보이는<br>카드</small>${COUNTS.map(([v]) => `<div class="${left[v] ? '' : 'z'}" style="--t:${TONE[v]}"><b>${v}</b>${left[v]}장</div>`).join('')}</div>`;
  }
  function drawAct(s) {
    const need = me >= 0 ? s.level - s.put[me] : 0;
    if (s.turn !== me || me < 0) {
      const t = s.phase === 'end' ? '끝!' : me < 0 ? '구경하는 중이에요' : s.out[me] ? '탈락했어… 누가 이기나 구경하자!' : s.phase === 'show' ? '곧 다음 판이 시작돼' : s.fold[me] ? '이번 판은 쉬는 중' : `${names[s.turn]} 차례야`;
      act.innerHTML = `<p>${esc(t)}</p>`;
    } else if (s.phase === 'hit') {
      act.innerHTML = '<button class="pb g" data-a="stay">그만!<small>STAY</small></button><button class="pb" data-a="hit">한 장 더!<small>HIT · 모두에게 보여</small></button>';
    } else {
      const room = capOf(s) - s.level;
      act.innerHTML = `<button class="pb w" data-a="fold"${need ? '' : ' disabled'}>포기<small>낸 칩은 못 받아</small></button><button class="pb g" data-a="call">${need ? '콜' : '체크'}<small>${need ? `칩 ${need}개 내기` : '안 걸고 넘기기'}</small></button><button class="pb" data-a="raise"${room > 0 ? '' : ' disabled'}>올리기<small>${room > 0 ? '' : '더 못 걸어'}</small></button>`;
    }
  }
  function headline(s) {
    if (s.phase === 'show') {
      const w = s.show.win.map((i) => (i === me ? '나' : names[i])).join(', '), g = s.show.got[s.show.win[0]];
      if (!s.show.open) return `모두 포기! ${w} 칩 ${g}개 획득`;
      if (sum(s.hand[s.show.win[0]]) > s.limit) return '다 같이 넘었어! 판돈을 나눠 가져';
      return s.show.win.length > 1 ? `비겼어! ${w} 나눠 갖기` : `${w} 승리! 칩 ${g}개 획득`;
    }
    if (s.phase === 'end') return '마지막 판이 끝났어!';
    const step = { bet1: '첫 번째 베팅', hit: '더 받을까, 말까?', bet2: '마지막 베팅' }[s.phase];
    return `${s.rnd}/${MAX_ROUND}판 · 참가비 ${s.ante}개\n${step}`;
  }

  function draw(s) {
    const prev = S; S = s; turnAt = Date.now(); lastSec = -1;
    fast = names.every((_, i) => ctx.isBot(i) || s.out[i]);
    if (s.rnd !== rnd) {
      rnd = s.rnd; seen = names.map(() => 0); opened = false; rolling = true;
      limEl.classList.add('roll'); ctx.sound('roll');
      let c = 0; const spin = () => { if (!rolling) return; if (++c > 9 || fast) { rolling = false; limEl.classList.remove('roll'); $('.ll-lim b').textContent = S.limit; return; } $('.ll-lim b').textContent = 5 + (c * 5 + s.limit) % 8; ctx.later(80, spin); };
      spin();
    }
    if (!prev || prev.phase !== s.phase || prev.turn !== me) { if (s.turn === me && (!prev || prev.turn !== me)) bet = 1; }
    if (!rolling) $('.ll-lim b').textContent = s.limit;
    $('.ll-pot span').textContent = '판돈'; $('.ll-pot b').textContent = s.pot;
    const sayEl = $('.ll-say'); sayEl.style.whiteSpace = 'pre-line'; say(headline(s));
    const open = !!(s.show && s.show.open), done = s.phase === 'show' || s.phase === 'end';
    for (const i of foes) {
      const el = ctx.board.querySelector(`.ll-r[data-p="${i}"]`), show = open && !s.fold[i], h = s.hand[i], won = done && s.show.win.includes(i);
      el.className = 'll-r' + (s.out[i] || s.fold[i] ? ' off' : '') + (s.turn === i ? ' turn' : '') + (won ? ' win' : '');
      el.querySelector('u').textContent = s.chips[i];
      el.querySelector('.ll-cs').innerHTML = s.out[i] ? '' : cards(s, i, show);
      fit(el.querySelector('.ll-cs'), h.length, big);
      const v = sum(h), vis = sum(h.slice(2));
      let a = '', b = '';
      if (s.out[i]) a = '탈락';
      else if (done) { a = s.fold[i] ? '포기' : show ? (v > s.limit ? `${v} 넘음!` : `합 ${v}`) : ''; b = won ? `+${s.show.got[i]}` : `-${s.paid[i]}`; }
      else { a = s.fold[i] ? '포기' : didText(s.did[i]) || (s.stay[i] ? '그만' : s.turn === i ? '생각 중…' : ''); b = s.fold[i] ? '' : `보이는 합 ${vis}`; }
      el.querySelector('.st').innerHTML = `<b>${a}</b>${b}`;
    }
    if (me >= 0) {
      const v = sum(s.hand[me]), gap = s.limit - v, won = done && s.show.win.includes(me), gone = s.out[me];
      mine.className = 'll-me' + (s.turn === me ? ' turn' : '') + (gone || s.fold[me] ? ' off' : '');
      mine.querySelector('.ll-cs').innerHTML = gone ? '' : cards(s, me, true);
      fit(mine.querySelector('.ll-cs'), s.hand[me].length, 50);
      const box = $('.ll-sum');
      box.className = 'll-sum' + (gap < 0 ? ' over' : gap === 0 ? ' hit' : '');
      box.innerHTML = gone ? '<b>탈락</b>' : `<small>내 합 · 칩 ${s.chips[me]}개</small><b>${v}</b><em>${done ? (won ? `+${s.show.got[me]}개!` : `-${s.paid[me]}개`) : gap > 0 ? `${gap} 남았어` : gap === 0 ? '딱 맞아!' : `${-gap} 넘었어`}</em>`;
    }
    drawAct(s); drawMid(s);
    seen = s.hand.map((h) => h.length);
    if (done && !opened) { opened = true; if (s.phase === 'show' && me >= 0 && !s.out[me]) ctx.sound(s.show.win.includes(me) ? 'good' : s.fold[me] ? 'tap' : 'bad'); }
    else if (prev && prev.phase === 'hit' && s.k !== prev.k && s.did[prev.turn] === 'hit') ctx.sound('flip');
  }
  return { draw, dispose() { fast = false; } };
}

export default {
  id: 'limit-line',
  name: '아슬아슬 한계선',
  desc: '숨긴 카드 두 장! 한계 숫자에 바짝 붙거나, 넘어 놓고 안 넘은 척 칩을 걸어요',
  author: '지닝',
  minutes: '10~15분',
  players: { min: 2, max: 6 },
  rules: [
    '판마다 한계 숫자(5~12)가 새로 나와요. 내 카드 합이 한계를 넘지 않으면서 가장 가까운 사람이 판돈을 다 가져가요.',
    '3장씩 받아요. 2장은 나만 보고 1장은 모두에게 보여요.',
    '카드를 보고 칩을 걸어요. 체크(안 걸기), 콜(똑같이 내기), 올리기, 포기 중에 골라요.',
    '차례대로 한 장 더 받거나 그만해요. 더 받은 카드는 모두에게 보이고, 그만하면 그 판은 더 못 받아요.',
    '한 번 더 칩을 걸고 카드를 공개해요. 합이 같으면 카드가 많은 사람이 이겨요. 모두 넘었으면 판돈을 나눠요.',
    '한계를 넘었어도 안 넘은 척해도 돼요. 다른 사람이 모두 포기하면 카드를 안 보여 주고 이겨요!',
    '카드는 35장이고 -1도 있어요: -1 7장, 1 7장, 2 6장, 3 5장, 4 4장, 5 3장, 6 2장, 7 1장. 판마다 다시 섞어요.',
    '칩은 가장 적게 가진 사람이 따라올 수 있는 만큼만 걸 수 있어요. 참가비는 2판마다 1개씩 올라요.',
    `칩이 0개면 탈락! 마지막까지 남거나 ${MAX_ROUND}판 뒤에 칩이 가장 많으면 이겨요.`,
  ],
  score: { label: '남은 칩', order: 'high', format: (v) => (v < 0 ? `${v + 100}판째 탈락` : v + '개') },
  thumb() {
    return '<svg viewBox="0 0 64 64" width="64" height="64" stroke="#1f3b36" stroke-width="2.6" stroke-linejoin="round"><rect x="2" y="2" width="60" height="60" fill="#2f7a62" stroke="none"/><g transform="rotate(-13 22 38)"><rect x="8" y="19" width="25" height="35" rx="4" fill="#d8452f"/><rect x="12" y="23" width="17" height="27" rx="2" fill="none" stroke="#fffdf5" stroke-width="2"/></g><g transform="rotate(9 42 38)"><rect x="29" y="18" width="26" height="36" rx="4" fill="#fffdf5"/><path d="M35 28h13l-8 17" fill="none" stroke="#c92f3f" stroke-width="5" stroke-linecap="round"/></g><path d="M5 11h54" stroke="#ffe08a" stroke-width="4" stroke-dasharray="8 5"/></svg>';
  },
  setup, play, bot, result,
  current: (s) => (s.phase === 'end' ? -1 : s.phase === 'show' ? s.show.win[0] : s.turn),
  botDelay(s, p, r) {
    if (s.phase === 'show') return fast ? 1200 : (s.show.open ? SHOW_MS : FOLD_MS) + 600;
    if (fast) return 260;
    const start = s.phase === 'bet1' && s.did.every((d) => !d) ? 1100 : 0;      // 판이 시작되면 한계 숫자부터 볼 시간
    return start + 900 + r() * 900;
  },
  points: (s, i) => (s.n > 4 ? '' : s.out[i] ? '탈락' : String(s.chips[i])),
  detail: (s, i) => `<p class="small">${s.out[i] ? `${s.outAt[i]}판째에 탈락했어요` : `칩 ${s.chips[i]}개 · 이번 판에 ${s.paid[i]}개 냈어요`}</p>`,
  view,
};

export const _rules = { setup, play, bot, result, sum };
