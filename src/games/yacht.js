// 데구리 요트: 주사위 5개를 한 차례에 세 번까지 굴려 족보를 맞추고, 점수 칸 12개를 채워 총점을 겨루는 주사위 게임이에요.
// 들어온 사람 수만큼(2~6명) 하고, 빈자리는 데구리로 채울 수 있어요.
// 친구랑 하는 게임이라 규칙은 화면과 상관없는 순수 함수로 써요(docs/게임-만들기.md 6번).
// 주사위 눈은 상태에 넣어 둔 씨앗(seed)으로 정해요. 그래서 모든 폰이 같은 수 목록으로 같은 눈을 만들어요.

const ROUNDS = 12, BONUS_AT = 63, BONUS = 35;
const NAME = ['1', '2', '3', '4', '5', '6', '초이스', '포카드', '풀하우스', 'S. 스트레이트', 'L. 스트레이트', '요트'];
const LONG = ['1', '2', '3', '4', '5', '6', '초이스', '포카드', '풀하우스', '스몰 스트레이트', '라지 스트레이트', '요트'];
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 칸 색과 같아요

// ---------- 규칙 (순수 함수) ----------
// 씨앗 하나로 0~1 수를 만들어요 (src/rng.js와 같은 방식)
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function counts(d) { const c = [0, 0, 0, 0, 0, 0, 0]; for (const v of d) c[v]++; return c; }
function run(c) { let best = 0, cur = 0; for (let v = 1; v <= 6; v++) { cur = c[v] ? cur + 1 : 0; if (cur > best) best = cur; } return best; }
// 칸 cat(0~11)에 주사위 d를 적으면 몇 점인지
function scoreOf(cat, d) {
  const c = counts(d), sum = d.reduce((a, b) => a + b, 0), mx = Math.max(...c);
  if (cat < 6) return c[cat + 1] * (cat + 1);
  switch (cat) {
    case 6: return sum;                                       // 초이스
    case 7: return mx >= 4 ? sum : 0;                         // 포카드
    case 8: return c.includes(3) && c.includes(2) ? sum : 0;  // 풀하우스 (3개 + 2개)
    case 9: return run(c) >= 4 ? 15 : 0;                      // 스몰 스트레이트
    case 10: return run(c) >= 5 ? 30 : 0;                     // 라지 스트레이트
    default: return mx === 5 ? 50 : 0;                       // 요트
  }
}
const upperSum = (row) => row.slice(0, 6).reduce((a, v) => a + (v || 0), 0);
const totalOf = (row) => row.reduce((a, v) => a + (v || 0), 0) + (upperSum(row) >= BONUS_AT ? BONUS : 0);
// 화면에 띄울 족보 이름 (가장 좋은 것 하나)
function combo(d) {
  if (!d || d.some((v) => !v)) return '';
  const c = counts(d), mx = Math.max(...c), r = run(c);
  if (mx === 5) return '요트!!';
  if (r >= 5) return '라지 스트레이트!';
  if (mx === 4) return '포카드!';
  if (c.includes(3) && c.includes(2)) return '풀하우스!';
  if (r >= 4) return '스몰 스트레이트!';
  return '';
}

// ---------- 데구리 (컴퓨터) ----------
// 다시 굴릴 주사위 k개에서 나올 수 있는 눈 묶음과 그 확률 (k = 0~5)
const OUT = (() => {
  const fact = [1, 1, 2, 6, 24, 120];
  const all = [];
  for (let k = 0; k <= 5; k++) {
    const list = [];
    const rec = (from, arr) => {
      if (arr.length === k) {
        const c = counts(arr);
        list.push({ d: arr.slice(), p: fact[k] / c.reduce((a, x) => a * fact[x], 1) / 6 ** k });
        return;
      }
      for (let v = from; v <= 6; v++) { arr.push(v); rec(v, arr); arr.pop(); }
    };
    rec(1, []);
    all.push(list);
  }
  return all;
})();
// 칸마다 "보통 이 정도는 받는다" 점수. 이보다 얼마나 더 받는지로 칸을 골라요(아래 1~6칸은 따로 계산)
const PAR = [0, 0, 0, 0, 0, 0, 22, 13, 15, 9, 15, 12];
function catVal(row, cat, d) {
  const sc = scoreOf(cat, d);
  if (cat >= 6) return sc - PAR[cat];
  const v = cat + 1, bonusOpen = upperSum(row) < BONUS_AT;
  return sc - 2.55 * v + (bonusOpen ? (sc - 3 * v) * 0.5 : 0);
}
function bestVal(row, d) {
  let best = -Infinity;
  for (let c = 0; c < 12; c++) if (row[c] === null) { const v = catVal(row, c, d); if (v > best) best = v; }
  return best;
}

// 지금 둘 수 있는 사람 번호. 끝났으면 -1
const current = (s) => (s.over ? -1 : s.turn);

export default {
  id: 'yacht',
  name: '데구리 요트',
  desc: '주사위 5개를 세 번까지 굴려 족보를 맞춰요. 점수 칸 12개를 채워 총점이 높으면 이겨요!',
  author: '지닝',
  minutes: '10~15분',
  players: { min: 2, max: 6 },
  rules: [
    '들어온 사람만큼(2~6명) 해요. 방을 만들어 방 번호를 알려 주거나, 데구리들이랑 연습해요. 빈자리는 데구리로 채울 수 있어요.',
    '내 차례에는 주사위 5개를 세 번까지 굴려요. 남기고 싶은 주사위를 누르면 "킵"이 돼서, 다시 굴릴 때 나머지만 굴러가요.',
    '다 굴렸으면(중간에 멈춰도 돼요) 점수판의 빈칸 하나를 눌러 점수를 적어요. 빨간 숫자가 적힐 점수예요. 맞는 족보가 없으면 0점이라도 한 칸은 채워야 해요.',
    '1~6 칸: 그 숫자가 나온 주사위의 합이에요. 1~6 칸을 합쳐 63점 이상이면 보너스 35점을 더 받아요.',
    '초이스: 다섯 개의 합 · 포카드(같은 눈 4개 이상): 다섯 개의 합 · 풀하우스(같은 눈 3개 + 다른 같은 눈 2개): 다섯 개의 합',
    '스몰 스트레이트(이어지는 수 4개): 15점 · 라지 스트레이트(이어지는 수 5개): 30점 · 요트(5개 모두 같은 눈): 50점',
    '12라운드가 지나 모든 칸이 차면 총점이 가장 높은 사람이 이겨요.',
  ],
  score: { label: '이긴 판 점수', order: 'high', format: (v) => v + '점' },
  thumb() {
    const d = (n, rot) => `<div style="width:24px;height:24px;border-radius:6px;background:linear-gradient(160deg,#fff,#e6e0d2);box-shadow:0 2px 0 #b9b2a3,0 3px 5px rgba(0,0,0,.4);transform:rotate(${rot}deg)">${pips(n)}</div>`;
    return `<div style="width:66px;height:66px;background:radial-gradient(120% 90% at 50% 0%,#2a5288,#132b4d);display:flex;align-items:center;justify-content:center;gap:5px">${d(5, -10)}${d(6, 8)}</div>`;
  },

  // 첫 상태: 사람마다 빈 점수판, 씨앗은 방의 무작위 수에서 받아요
  setup(n, rng) {
    return {
      n, seed: Math.floor(rng() * 4294967296) >>> 0,
      turn: 0, round: 1, dice: [0, 0, 0, 0, 0], rolls: 0, keep: 0, rid: 0,
      sheet: Array.from({ length: n }, () => Array(12).fill(null)),
      log: null, over: false,
    };
  },
  current,

  // action: { t: 'r', k: 킵한 주사위(비트 5개, 0~30) } 굴리기 · { t: 's', c: 칸 0~11 } 점수 적기
  play(s, p, a) {
    if (!s || s.over || !a || typeof a !== 'object' || p !== s.turn) return null;
    if (a.t === 'r') {
      if (s.rolls >= 3 || !Number.isInteger(a.k) || a.k < 0 || a.k > 31) return null;
      const k = s.rolls ? a.k : 0;   // 첫 굴림은 다섯 개 다 굴려요
      if (k === 31) return null;      // 다 킵했으면 굴릴 게 없어요
      const t = structuredClone(s);
      const r = prng(t.seed);
      t.dice = t.dice.map((v, i) => ((k >> i) & 1 ? v : 1 + Math.floor(r() * 6)));
      t.seed = Math.floor(r() * 4294967296) >>> 0;
      t.rolls++;
      t.keep = k;
      t.rid++;
      t.log = { t: 'r', p };
      return t;
    }
    if (a.t === 's') {
      const c = a.c;
      if (!s.rolls || !Number.isInteger(c) || c < 0 || c > 11 || s.sheet[p][c] !== null) return null;
      const t = structuredClone(s);
      const v = scoreOf(c, t.dice);
      t.sheet[p][c] = v;
      t.log = { t: 's', p, c, v };
      t.dice = [0, 0, 0, 0, 0];
      t.rolls = 0;
      t.keep = 0;
      t.turn = (p + 1) % t.n;
      if (t.turn === 0) t.round++;
      if (t.round > ROUNDS) t.over = true;
      return t;
    }
    return null;
  },
  // 총점이 가장 높은 사람이 이겨요(같으면 같이 이겨요)
  result(s) {
    if (!s.over) return null;
    const scores = s.sheet.map(totalOf), top = Math.max(...scores);
    return { winners: scores.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0), scores };
  },
  // 위쪽 사람 칸: 사람이 많으면 칸이 좁아서 숫자만, 5명부터는 비워요(점수판 맨 아래 총점에 다 나와요)
  points(s, i) { return s.n >= 5 ? '' : totalOf(s.sheet[i]) + (s.n === 4 ? '' : '점'); },
  detail(s, i) {
    const row = s.sheet[i], up = upperSum(row);
    return `<div style="font-size:13px;line-height:1.9">${row.map((v, c) => `<div style="display:flex;justify-content:space-between;border-bottom:1px dashed var(--line)"><span>${LONG[c]}</span><b>${v === null ? '-' : v}</b></div>`).join('')}
      <div style="display:flex;justify-content:space-between"><span>보너스 (1~6 합 ${up}/63)</span><b>${up >= BONUS_AT ? '+35' : '-'}</b></div>
      <div style="display:flex;justify-content:space-between;font-size:16px"><span>총점</span><b>${totalOf(row)}</b></div></div>`;
  },

  // 데구리: 남길 주사위를 바꿔 가며 다음 굴림의 기대 점수를 비교해요. 너무 세지 않게 조금 흔들어요
  bot(s, p, rng) {
    if (!s.rolls) return { t: 'r', k: 0 };
    const row = s.sheet[p];
    if (s.rolls < 3) {
      let bestK = 31, bestEv = bestVal(row, s.dice) + (rng() - 0.5) * 2;
      const seen = new Set();
      for (let k = 0; k < 31; k++) {
        const kept = s.dice.filter((_, i) => (k >> i) & 1).sort((a, b) => a - b);
        const key = kept.join('');
        if (seen.has(key)) continue;
        seen.add(key);
        let ev = 0;
        for (const o of OUT[5 - kept.length]) ev += o.p * bestVal(row, kept.concat(o.d));
        if (s.rolls === 1) ev += 3;    // 한 번 더 굴릴 기회가 남은 만큼 쳐 줘요
        ev += (rng() - 0.5) * 2;
        if (ev > bestEv) { bestEv = ev; bestK = k; }
      }
      if (bestK !== 31) return { t: 'r', k: bestK };
    }
    let best = -1, bv = -Infinity;
    for (let c = 0; c < 12; c++) if (row[c] === null) { const v = catVal(row, c, s.dice) + rng() * 1.5; if (v > bv) { bv = v; best = c; } }
    return { t: 's', c: best };
  },
  botDelay(s, p, rng) { return s.rolls ? 1100 + Math.floor(rng() * 500) : 650 + Math.floor(rng() * 300); },

  // ---------- 화면 ----------
  view(ctx) {
    const { kit } = ctx;
    const me = ctx.me, n = ctx.names.length;
    ctx.theme(THEME);
    ctx.board.innerHTML = `<style>${CSS}</style><div class="yt">
      <div class="pb yt-msg"><div class="m"></div><div class="t"><b></b><span></span></div></div>
      <div class="yt-tray">
        <div class="yt-dice">${[0, 1, 2, 3, 4].map((i) => `<button type="button" class="yt-d" data-a="die" data-i="${i}"><span class="c"><span class="f"></span><span class="p"></span></span></button>`).join('')}</div>
        <div class="yt-ctl"><div class="yt-info"></div><button type="button" class="yt-roll" data-a="roll"></button></div>
        <div class="yt-ban"></div>
      </div>
      <div class="pb yt-sheet" style="--n:${n}"></div></div>`;
    const wrap = ctx.board.querySelector('.yt');
    const $ = (sel) => wrap.querySelector(sel);
    const dieEls = [...wrap.querySelectorAll('.yt-d')];
    let S = null, hold = 0, sel = null, busy = false, remote = null, lastMsg = '';
    let rolling = new Set(), animTok = 0;
    const tilt = [0, 0, 0, 0, 0];

    wrap.addEventListener('click', (e) => {
      if (!S || me < 0) return;
      const el = e.target.closest('[data-a]');
      if (!el) return;
      const a = el.dataset.a;
      if (a === 'die') tapDie(+el.dataset.i);
      else if (a === 'roll') roll();
      else if (a === 'cell') tapCell(+el.dataset.c);
    });

    const myTurn = () => S && !S.over && S.turn === me;
    function notMine() { if (S.over) return true; if (S.turn !== me) { ctx.toast(`지금은 ${ctx.names[S.turn]} 차례야`); return true; } return false; }
    function tapDie(i) {
      if (notMine()) return;
      if (!S.rolls) { pulse(); return; }
      if (S.rolls >= 3) { ctx.toast('세 번 다 굴렸어. 점수 칸을 골라 줘'); return; }
      if (rolling.size || busy) return;
      hold ^= 1 << i;
      ctx.sound('tap');
      share();
      paint();
    }
    async function roll() {
      if (notMine() || busy || rolling.size) return;
      if (S.rolls >= 3) { ctx.toast('세 번 다 굴렸어. 점수 칸을 골라 줘'); return; }
      if (S.rolls && hold === 31) { ctx.toast('다 킵했어. 다시 굴리려면 킵을 풀어 줘'); return; }
      sel = null;
      busy = true;
      paint();
      await ctx.send({ t: 'r', k: S.rolls ? hold : 0 });
      busy = false;
      paint();
    }
    async function tapCell(c) {
      if (notMine() || busy || rolling.size || !S.rolls || S.sheet[me][c] !== null) return;
      if (sel !== c) { sel = c; ctx.sound('tap'); share(); paint(); return; }
      busy = true;
      const ok = await ctx.send({ t: 's', c });
      busy = false;
      if (!ok) paint();
    }
    function pulse() { const b = $('.yt-roll'); b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); }

    // 친구 폰에 지금 킵한 주사위와 고른 칸을 잠깐 보여 줘요(저장 안 해요)
    function share() { if (ctx.peek) ctx.peek({ r: S.rid, h: hold, c: sel == null ? -1 : sel }); }
    function received(p, d) {
      if (!S || !Number.isInteger(p) || p === me || p < 0 || p >= n || !d) return;
      if (!Number.isInteger(d.r) || !Number.isInteger(d.h) || d.h < 0 || d.h > 31 || !Number.isInteger(d.c) || d.c < -1 || d.c > 11) return;
      remote = { p, r: d.r, h: d.h, c: d.c };
      paint();
    }
    const remoteNow = () => (remote && S && remote.p === S.turn && remote.r === S.rid ? remote : null);
    const shownHold = () => (S.turn === me ? hold : remoteNow() ? remoteNow().h : S.keep);

    // 굴러가는 모습: 다시 굴린 주사위만 0.45초 동안 눈이 바뀌며 굴러요
    function animateRoll(old, s) {
      const ids = [0, 1, 2, 3, 4].filter((i) => !((s.keep >> i) & 1));
      const tok = ++animTok;
      rolling = new Set(ids);
      ctx.sound('roll');
      for (let f = 1; f <= 5; f++) ctx.later(f * 75, () => { if (tok === animTok) ids.forEach((i) => setFace(i, 1 + Math.floor(Math.random() * 6))); });
      ctx.later(450, () => {
        if (tok !== animTok) return;
        rolling = new Set();
        ids.forEach((i) => { tilt[i] = Math.round(Math.random() * 16 - 8); });
        paint();
        const cb = combo(s.dice), was = old.rolls ? combo(old.dice) : '';
        if (cb && cb !== was) banner(cb, cb === '요트!!');
      });
    }
    function banner(text, big) {
      const b = $('.yt-ban');
      b.textContent = text;
      b.classList.remove('on', 'big');
      void b.offsetWidth;
      b.classList.add('on');
      if (big) b.classList.add('big');
      ctx.sound(big ? 'win' : 'good');
    }
    function setFace(i, v) { dieEls[i].querySelector('.p').innerHTML = pips(v); }

    // 데구리 쪽지에 쓸 말
    const lastText = (L) => `방금 ${L.p === me ? '나' : ctx.names[L.p]}: ${LONG[L.c]}${L.c < 6 ? ' 칸' : ''} ${L.v}점`;
    function message() {
      const s = S;
      if (s.over) {
        const tot = s.sheet.map(totalOf), top = Math.max(...tot), win = tot.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0);
        const names = win.map((i) => ctx.names[i]).join(', ');
        return [win.includes(me) ? `이겼다! ${top}점이야` : `${josa(names, '이', '가')} 이겼어! ${top}점`, me >= 0 ? `내 점수 ${tot[me]}점 · ${win.length > 1 ? '공동 1등이야' : '한 판 더 해 볼까?'}` : '구경 고마워!', win.includes(me) ? 'wow' : 'sad'];
      }
      const cur = s.turn, row = s.sheet[cur];
      if (cur === me) {
        if (!s.rolls) {
          const L = s.log;
          return ['네 차례야! 주사위를 굴려', L && L.t === 's' && L.p !== me ? lastText(L) : '한 차례에 세 번까지 굴릴 수 있어', 'wow'];
        }
        if (sel != null) {
          const v = scoreOf(sel, s.dice);
          return [`${LONG[sel]}에 ${v}점 적을까?`, v ? '한 번 더 누르면 적혀' : '0점이야. 그래도 한 번 더 누르면 적혀', v ? 'smile' : 'sad'];
        }
        const cb = combo(s.dice).replace(/!+$/, '');
        if (s.rolls >= 3) return [cb ? `${cb}! 점수 칸을 골라` : '점수 칸을 골라 적어', '빨간 숫자가 적힐 점수야', 'smile'];
        return [cb ? `${cb} 나왔다!` : `남길 주사위를 눌러 킵해`, `킵 안 한 것만 다시 굴러가 · 바로 적어도 돼`, cb ? 'wow' : 'smile'];
      }
      const who = ctx.names[cur];
      if (!s.rolls) {
        const L = s.log;
        return [`${who} 차례야`, L && L.t === 's' ? lastText(L) : '주사위 굴리기를 기다리는 중', 'wink'];
      }
      const cb = combo(s.dice).replace(/!+$/, '');
      return [`${who} 차례야`, `${s.rolls}번 굴렸어${cb ? ' · ' + cb + '!' : ''} · 남은 칸 ${row.filter((v) => v === null).length}개`, cb ? 'wow' : 'wink'];
    }

    function paintDice() {
      const s = S, h = shownHold(), mine = myTurn();
      dieEls.forEach((el, i) => {
        const v = s.dice[i], spin = rolling.has(i);
        el.classList.toggle('empty', !v && !spin);
        el.classList.toggle('keep', !!v && !spin && s.rolls > 0 && !!((h >> i) & 1));
        el.classList.toggle('spin', spin);
        el.classList.toggle('can', mine && s.rolls > 0 && s.rolls < 3 && !spin);
        el.style.setProperty('--t', (v ? tilt[i] : 0) + 'deg');
        if (!spin) el.querySelector('.p').innerHTML = v ? pips(v) : '';
      });
      const btn = $('.yt-roll'), left = 3 - s.rolls;
      const dots = `<span class="dots">${[0, 1, 2].map((k) => `<i class="${k < left ? 'on' : ''}"></i>`).join('')}</span>`;
      if (s.over) { btn.textContent = '끝!'; btn.disabled = true; }
      else if (!mine) { btn.textContent = me < 0 ? '구경 중' : '기다리는 중'; btn.disabled = true; }
      else if (!s.rolls) { btn.textContent = '🎲 굴리기'; btn.disabled = busy; }
      else if (s.rolls >= 3) { btn.textContent = '점수를 적어'; btn.disabled = true; }
      else if (hold === 31) { btn.textContent = '다 킵했어'; btn.disabled = true; }
      else { btn.textContent = '🎲 다시 굴리기'; btn.disabled = busy || rolling.size > 0; }
      $('.yt-info').innerHTML = s.over ? '<b>모든 칸을 채웠어!</b>'
        : `<b>${mine ? '내 차례' : esc(ctx.names[s.turn]) + ' 차례'}</b><span>남은 굴림 ${dots}</span>`;
    }

    function paintSheet() {
      const s = S, cur = s.over ? -1 : s.turn, pre = myTurn() && s.rolls > 0 && !rolling.size;
      const rn = remoteNow(), L = s.log && s.log.t === 's' ? s.log : null;
      const out = [`<div class="h r"><b>${s.over ? '끝' : `${s.round}/${ROUNDS}`}</b><small>라운드</small></div>`];
      for (let i = 0; i < n; i++) out.push(`<div class="h${i === cur ? ' cur' : ''}" style="--pc:${FACES[i % 6]}"><i></i><span>${esc(ctx.names[i])}</span></div>`);
      const cell = (i, c) => {
        const v = s.sheet[i][c];
        let cls = 'v' + (i === cur ? ' cur' : ''), txt = '', attr = '';
        if (v !== null) {
          txt = v;
          if (!v) cls += ' z';
          if (L && L.p === i && L.c === c) cls += ' last';
        } else if (pre && i === me) {
          const pv = scoreOf(c, s.dice);
          txt = pv;
          cls += ' pre' + (pv ? '' : ' z') + (sel === c ? ' sel' : '');
          attr = ` data-a="cell" data-c="${c}"`;
        } else if (rn && i === rn.p && rn.c === c) {
          txt = scoreOf(c, s.dice);
          cls += ' peek';
        }
        return `<div class="${cls}"${attr} style="--pc:${FACES[i % 6]}">${txt}</div>`;
      };
      const name = (c) => `<div class="nm">${c < 6 ? `<span class="md">${pips(c + 1)}</span>` : ''}<span>${NAME[c]}</span></div>`;
      for (let c = 0; c < 6; c++) { out.push(name(c)); for (let i = 0; i < n; i++) out.push(cell(i, c)); }
      out.push(`<div class="nm sub"><span>보너스</span><small>63↑ +35</small></div>`);
      for (let i = 0; i < n; i++) {
        const up = upperSum(s.sheet[i]);
        out.push(up >= BONUS_AT ? `<div class="v sub ok${i === cur ? ' cur' : ''}">+35</div>` : `<div class="v sub${i === cur ? ' cur' : ''}">${up}<small>/63</small></div>`);
      }
      for (let c = 6; c < 12; c++) { out.push(name(c)); for (let i = 0; i < n; i++) out.push(cell(i, c)); }
      out.push(`<div class="nm tot"><span>총점</span></div>`);
      for (let i = 0; i < n; i++) out.push(`<div class="v tot${i === cur ? ' cur' : ''}">${totalOf(s.sheet[i])}</div>`);
      $('.yt-sheet').innerHTML = out.join('');
    }

    function paint() {
      const [t, sub, mood] = message();
      if (t + sub + mood !== lastMsg) {
        lastMsg = t + sub + mood;
        $('.yt-msg .m').innerHTML = kit.mascot(3, mood);
        $('.yt-msg b').textContent = t;
        $('.yt-msg span').textContent = sub;
      }
      paintDice();
      paintSheet();
    }

    return {
      draw(s) {
        const old = S;
        S = s;
        if (!old || s.turn !== old.turn || s.rid !== old.rid) { sel = null; if (s.turn === me) hold = s.keep; }
        if (old && s.rid !== old.rid && s.rolls > 0) animateRoll(old, s);
        if (old && s.log && s.log.t === 's' && s.log !== old.log && s.log.c === 11 && s.log.v) ctx.sound('win');
        paint();
      },
      peek: received,
    };
  },
};

// ---------- 화면에서 쓰는 작은 도구 ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function josa(s, a, b) { // 받침이 있으면 a, 없으면 b (지닝이 / 민지가)
  s = String(s);
  const c = s.charCodeAt(s.length - 1);
  const jong = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678lmnr]$/i.test(s);
  return s + (jong ? a : b);
}
// 주사위 눈 (매끈한 그림, 1은 빨간 눈)
const PIPS = { 1: [[20, 20]], 2: [[12, 12], [28, 28]], 3: [[12, 12], [20, 20], [28, 28]], 4: [[12, 12], [28, 12], [12, 28], [28, 28]], 5: [[12, 12], [28, 12], [20, 20], [12, 28], [28, 28]], 6: [[12, 11], [28, 11], [12, 20], [28, 20], [12, 29], [28, 29]] };
function pips(v) {
  return `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true" style="display:block">${(PIPS[v] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${v === 1 ? 5.4 : 3.9}" fill="${v === 1 ? '#d64545' : '#1f3354'}"/>`).join('')}</svg>`;
}

// 바깥 화면 색 (게임 화면에 있는 동안만, 나가면 엔진이 되돌려요): 돛 같은 크림색 + 남색 글씨 + 빨간 포인트
const THEME = {
  '--bg': '#f3eddf', '--check': '#e9e0cb66', '--card': '#fffdf7', '--ink': '#1f3354', '--soft': '#7d8aa3',
  '--shade': '#cdbf9f', '--chip': '#efe6d2', '--line': '#e6dcc6', '--accent': '#d64545', '--on': '#ffe9a8',
};
// 판 안 모양 (yt- 로 시작하는 것만 꾸며요)
const CSS = `
.yt{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px;padding:0 0 4px;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:var(--ink)}
.yt button{font-family:inherit}
.yt-msg{flex:none;display:flex;align-items:center;gap:9px;padding:6px 10px 6px 7px}
.yt-msg .m{flex:none;width:36px;height:36px;display:grid;place-items:center}
.yt-msg .t{min-width:0}
.yt-msg b{display:block;font-size:14.5px;line-height:1.3;font-weight:800}
.yt-msg span{display:block;font-size:12px;line-height:1.35;color:var(--soft)}
.yt-tray{flex:none;position:relative;margin:4px 6px 2px;padding:14px 12px 10px;border-radius:18px;
  background:radial-gradient(120% 95% at 50% 0%,#2b5590 0%,#1b3a66 55%,#132b4d 100%);
  box-shadow:inset 0 0 0 2px #0e2140,inset 0 3px 16px rgba(0,0,0,.5),0 0 0 4px #efe3c8,0 0 0 6px #b99a66,0 7px 0 6px #d9ccb0}
.yt-tray::before{content:"";position:absolute;inset:0;border-radius:18px;pointer-events:none;opacity:.25;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.yt-dice{position:relative;display:flex;justify-content:center;gap:10px;padding-bottom:20px}
.yt-d{position:relative;flex:1;max-width:58px;aspect-ratio:1;cursor:default}
.yt-d.can{cursor:pointer}
.yt-d .c{position:absolute;inset:0;transform:rotate(var(--t,0deg));transition:transform .15s}
.yt-d .f{position:absolute;inset:0;border-radius:23%;background:linear-gradient(160deg,#ffffff 0%,#f4f0e6 55%,#e2dbcc 100%);
  box-shadow:inset 0 -3px 0 rgba(0,0,0,.1),inset 0 2px 0 #fff,0 4px 0 #b9b2a3,0 9px 12px rgba(0,0,0,.45)}
.yt-d .p{position:absolute;inset:4%}
.yt-d.empty .f{background:transparent;box-shadow:inset 0 0 0 2px rgba(255,255,255,.22)}
.yt-d.keep .c{transform:translateY(-4px) rotate(var(--t,0deg))}
.yt-d.keep .f{box-shadow:inset 0 -3px 0 rgba(0,0,0,.1),inset 0 2px 0 #fff,0 0 0 3px #ffcf4a,0 4px 0 3px #c99a1e,0 10px 14px rgba(0,0,0,.5)}
.yt-d.keep::after{content:"킵";position:absolute;left:50%;bottom:-21px;transform:translateX(-50%);font-size:11px;font-weight:900;line-height:1;
  color:#1b3a66;background:#ffcf4a;padding:3px 8px;border-radius:9px;letter-spacing:.5px}
.yt-d.spin .c{animation:ytspin .45s cubic-bezier(.2,.7,.3,1)}
@keyframes ytspin{0%{transform:translateY(-22px) rotate(-170deg) scale(.82)}55%{transform:translateY(3px) rotate(16deg) scale(1.05)}
  80%{transform:translateY(-2px) rotate(-5deg)}100%{transform:rotate(var(--t,0deg))}}
.yt-ctl{position:relative;display:flex;align-items:center;gap:10px}
.yt-info{flex:1;min-width:0;color:#e9eefb;font-size:12px;line-height:1.35}
.yt-info b{display:block;font-size:15px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.yt-info .dots{display:inline-flex;gap:4px;vertical-align:-1px;margin-left:3px}
.yt-info .dots i{width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6)}
.yt-info .dots i.on{background:#ffcf4a;box-shadow:none}
.yt-roll{flex:none;min-width:132px;padding:12px 16px;border-radius:24px;font-size:15px;font-weight:900;line-height:1;color:#fff;
  background:#d64545;box-shadow:0 4px 0 #9a2b2b,0 6px 10px rgba(0,0,0,.35);cursor:pointer}
.yt-roll:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 #9a2b2b}
.yt-roll:disabled{background:rgba(255,255,255,.14);color:rgba(255,255,255,.65);box-shadow:none;cursor:default}
.yt-roll.hint{animation:ythint .6s}
@keyframes ythint{30%,70%{transform:scale(1.08)}}
.yt-ban{position:absolute;left:50%;top:40%;z-index:5;pointer-events:none;white-space:nowrap;opacity:0;
  font-size:24px;font-weight:900;line-height:1;color:#fff;background:#d64545;padding:9px 18px 10px;border-radius:14px;
  box-shadow:0 0 0 3px #fff,0 8px 18px rgba(0,0,0,.45);transform:translate(-50%,-50%) rotate(-4deg)}
.yt-ban.on{animation:ytban 1.4s ease-out forwards}
.yt-ban.big{font-size:34px;background:#ffcf4a;color:#1b3a66}
@keyframes ytban{0%{opacity:0;transform:translate(-50%,-50%) rotate(-4deg) scale(1.6)}12%{opacity:1;transform:translate(-50%,-50%) rotate(-4deg) scale(.95)}
  20%{transform:translate(-50%,-50%) rotate(-4deg) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) rotate(-4deg) scale(1)}}
.yt-sheet{flex:1;min-height:0;display:grid;margin:3px 3px 6px;overflow:hidden;
  grid-template-columns:92px repeat(var(--n),minmax(0,1fr));grid-template-rows:30px repeat(14,minmax(0,1fr))}
.yt-sheet>div{position:relative;display:flex;align-items:center;justify-content:center;min-width:0;border-top:1px solid var(--line);
  font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
.yt-sheet>.h{border-top:0;background:var(--ink);color:#fff;font-size:11.5px;font-weight:700;gap:4px;padding:0 4px}
.yt-sheet>.h i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--pc);box-shadow:0 0 0 1.5px #fff}
.yt-sheet>.h span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.yt-sheet>.h.cur{background:#2d4c80;box-shadow:inset 0 -3px 0 #ffcf4a}
.yt-sheet>.h.r{flex-direction:column;gap:1px;line-height:1}
.yt-sheet>.h.r b{font-size:13px}
.yt-sheet>.h.r small{font-size:9px;opacity:.7}
.yt-sheet>.nm{justify-content:flex-start;gap:6px;padding-left:8px;font-size:12.5px;font-weight:700;background:#faf5ea;border-right:1px solid var(--line);white-space:nowrap}
.yt-sheet .md{flex:none;width:17px;height:17px;border-radius:4px;background:#fff;box-shadow:0 0 0 1.5px var(--ink)}
.yt-sheet>.v.cur{background:#fff3cf}
.yt-sheet>.v.z{color:#b4bccb;font-weight:600}
.yt-sheet>.v.pre{color:var(--accent);cursor:pointer}
.yt-sheet>.v.pre.z{color:#c3c9d4}
.yt-sheet>.v.sel{background:var(--accent);color:#fff}
.yt-sheet>.v.last::after,.yt-sheet>.v.peek::after{content:"";position:absolute;inset:3px;border-radius:7px;pointer-events:none}
.yt-sheet>.v.last::after{border:2px solid var(--pc)}
.yt-sheet>.v.peek{color:var(--pc)}
.yt-sheet>.v.peek::after{border:2px dashed var(--pc)}
.yt-sheet>.sub{background:#f2ebdb;font-size:12.5px;border-top:1.5px solid #d8ccb1;border-bottom:1.5px solid #d8ccb1}
.yt-sheet>.nm.sub{flex-direction:column;align-items:flex-start;justify-content:center;gap:0;line-height:1.15}
.yt-sheet>.sub small{font-size:9.5px;color:var(--soft);font-weight:600}
.yt-sheet>.v.sub.cur{background:#f7e7b8}
.yt-sheet>.v.sub.ok{color:#1d8a5a;font-weight:900}
.yt-sheet>.tot{background:var(--ink);color:#fff;font-size:16px;font-weight:900;border-top:0}
.yt-sheet>.nm.tot{background:var(--ink);border-right-color:#33496e}
.yt-sheet>.v.tot.cur{background:#2d4c80;color:#ffcf4a}
`;
