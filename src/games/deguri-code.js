// 데구리 코드: 검정·하양 숫자 타일을 작은 수부터 세워 두고, 서로의 숨긴 숫자를 추리해 맞히는 게임이에요.
// 친구랑 하는 게임이라 규칙은 화면과 상관없는 순수 함수로 써요(docs/게임-만들기.md 6번).
// 타일: { c: 0 검정 | 1 하양, v: 0~11 숫자 | 12 조커, o: 공개했으면 1, x: 이 타일에 틀리게 부른 수들 }

const JOKER = 12;
const COLOR = ['검정', '하양'];
const face = (v) => (v === JOKER ? '★' : String(v));
const call = (v) => (v === JOKER ? '조커' : String(v));

// ---------- 규칙 (순수 함수) ----------
const keyOf = (t) => t.v * 2 + t.c;   // 작은 수가 왼쪽, 같은 수면 검정이 왼쪽
const hidden = (rack) => rack.filter((t) => !t.o).length;
const decksLeft = (s) => s.deck[0].length + s.deck[1].length;

// 새 타일을 꽂을 수 있는 자리 [처음, 끝]. 조커는 아무 데나, 숫자는 조커 옆일 때만 자리가 여럿이에요
function slots(rack, t) {
  if (t.v === JOKER) return [0, rack.length];
  let lo = 0, hi = rack.length;
  rack.forEach((r, i) => { if (r.v !== JOKER && keyOf(r) < keyOf(t)) lo = i + 1; });
  for (let i = rack.length - 1; i >= 0; i--) if (rack[i].v !== JOKER && keyOf(rack[i]) > keyOf(t)) hi = i;
  return [lo, hi];
}
function slotOk(s, p, j) {
  if (!s.drawn) return true;
  const [lo, hi] = slots(s.racks[p], s.drawn);
  return Number.isInteger(j) && j >= lo && j <= hi;
}
// 뽑은 타일을 줄에 꽂아요 (s를 바로 고쳐요. 복사본에만 써요)
function insert(s, p, j, open) {
  if (!s.drawn) return;
  s.racks[p].splice(j, 0, { ...s.drawn, o: open ? 1 : 0 });
  s.drawn = null;
  s.fresh = { p, i: j };
}
function nextTurn(s) {
  do { s.turn = (s.turn + 1) % s.n; } while (!hidden(s.racks[s.turn]));
  s.phase = decksLeft(s) ? 'draw' : 'guess';
}
function checkOver(s) {
  if (s.racks.filter((r) => hidden(r)).length > 1) return false;
  s.over = true;
  return true;
}
const current = (s) => (s.over ? -1 : s.turn);

// ---------- 데구리 (컴퓨터) ----------
// p번이 볼 수 있는 것만으로, 상대 줄의 숨긴 타일마다 숫자별 확률을 세요
function odds(s, p, q) {
  const seen = [new Set(), new Set()];
  s.racks.forEach((r, i) => r.forEach((t) => { if (t.o || i === p) seen[t.c].add(t.v); }));
  if (s.drawn && s.turn === p) seen[s.drawn.c].add(s.drawn.v);
  const rack = s.racks[q], memo = new Map();
  // i번째 타일에 올 수 있는 값과 그다음 상태(마지막 숫자, 쓴 조커)
  const opts = (i, last, jm) => {
    const t = rack[i], out = [];
    for (let v = 0; v <= JOKER; v++) {
      if (t.o ? v !== t.v : seen[t.c].has(v) || t.x.includes(v)) continue;
      if (v === JOKER) { if (!((jm >> t.c) & 1)) out.push([v, last, jm | (1 << t.c)]); }
      else if (v * 2 + t.c > last) out.push([v, v * 2 + t.c, jm]);
    }
    return out;
  };
  const ways = (i, last, jm) => {
    if (i === rack.length) return 1;
    const k = i + '/' + last + '/' + jm;
    if (!memo.has(k)) memo.set(k, opts(i, last, jm).reduce((a, [, l, m]) => a + ways(i + 1, l, m), 0));
    return memo.get(k);
  };
  const total = ways(0, -1, 0), list = [];
  let layer = new Map([['-1/0', [-1, 0, 1]]]);
  rack.forEach((t, i) => {
    const sum = Array(JOKER + 1).fill(0), next = new Map();
    for (const [last, jm, w] of layer.values()) for (const [v, l, m] of opts(i, last, jm)) {
      sum[v] += w * ways(i + 1, l, m);
      const k = l + '/' + m, had = next.get(k);
      if (had) had[2] += w; else next.set(k, [l, m, w]);
    }
    if (!t.o) sum.forEach((x, v) => { if (x && total) list.push({ q, i, v, pr: x / total }); });
    layer = next;
  });
  return list;
}

function botMove(s, p, rng) {
  if (s.phase === 'draw') {
    const c = rng() < 0.5 ? 0 : 1;
    return { t: 'd', c: s.deck[c].length ? c : 1 - c };
  }
  if (s.phase === 'open') {
    const mine = s.racks[p].map((t, i) => (t.o ? -1 : i)).filter((i) => i >= 0);
    return { t: 'o', i: mine[Math.floor(rng() * mine.length)] };
  }
  let j = 0;
  if (s.drawn) { const [lo, hi] = slots(s.racks[p], s.drawn); j = lo + Math.floor(rng() * (hi - lo + 1)); }
  let best = null, bv = -1;
  s.racks.forEach((r, q) => {
    if (q === p || !hidden(r)) return;
    for (const o of odds(s, p, q)) { const v = o.pr + rng() * 0.25; if (v > bv) { bv = v; best = o; } }  // 조금 흔들어서 너무 세지 않게
  });
  if (s.phase === 'more' && best.pr < 0.5) return { t: 's', j };
  return { t: 'g', q: best.q, i: best.i, v: best.v, j };
}

export default {
  id: 'deguri-code',
  name: '데구리 코드',
  desc: '작은 수부터 세워 둔 검정·하양 타일! 서로의 숨긴 숫자를 추리해서 먼저 다 밝혀내요.',
  author: '지닝',
  minutes: '10분',
  players: { min: 2, max: 4 },
  rules: [
    '검정 0~11, 하양 0~11, 색마다 조커(★) 한 장씩 모두 26장이에요. 2~3명은 4장, 4명은 3장으로 시작하고 처음 받는 타일에는 조커가 없어요.',
    '타일은 왼쪽부터 작은 수 순서로 서요. 같은 수면 검정이 왼쪽이에요. 조커는 아무 자리에나 꽂을 수 있어요.',
    '내 차례에는 검정이나 하양 더미에서 한 장을 뽑고, 상대의 숨긴 타일 하나를 골라 숫자를 맞혀요.',
    '맞히면 그 타일이 공개돼요. 이어서 더 맞혀도 되고, 멈추면 뽑은 타일을 숨긴 채로 내 줄에 꽂아요.',
    '틀리면 뽑은 타일을 공개한 채로 꽂고 차례가 넘어가요. 더미가 다 떨어진 뒤에 틀리면 내 숨긴 타일 하나를 골라 공개해요.',
    '조커를 뽑았거나 조커 옆에 꽂을 때는 ◀ ▶로 자리를 고를 수 있어요. 상대에게는 보이지 않아요.',
    '타일이 모두 공개되면 탈락! 마지막까지 숨긴 타일이 남은 사람이 이겨요.',
  ],
  score: { label: '끝까지 숨긴 타일', order: 'high', format: (v) => v + '장' },
  thumb() {
    const t = (c, x, rot) => `<div style="width:22px;height:32px;border-radius:5px;display:grid;place-items:center;font:700 15px var(--font);transform:rotate(${rot}deg);${c ? 'background:#fffdf5;color:#26352f' : 'background:#2b3337;color:#fff'};box-shadow:0 2px 0 rgba(0,0,0,.35)">${x}</div>`;
    return `<div style="width:66px;height:66px;background:#3f8069;display:flex;align-items:center;justify-content:center;gap:5px">${t(0, '7', -6)}${t(1, '?', 6)}</div>`;
  },

  setup(n, rng) {
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
    const all = [];
    for (let v = 0; v < JOKER; v++) for (let c = 0; c < 2; c++) all.push({ c, v, o: 0, x: [] });
    shuffle(all);
    const each = n === 4 ? 3 : 4;
    const racks = Array.from({ length: n }, () => all.splice(0, each).sort((a, b) => keyOf(a) - keyOf(b)));
    const deck = [0, 1].map((c) => shuffle([...all.filter((t) => t.c === c).map((t) => t.v), JOKER]));
    // phase: draw 뽑기 · guess 맞히기 · more 맞힌 뒤(더 하거나 멈추기) · open 내 타일 공개하기
    return { n, racks, deck, turn: Math.floor(rng() * n), phase: 'draw', drawn: null, fresh: null, log: null, mv: 0, over: false };
  },
  current,

  // action: { t:'d', c } 뽑기 · { t:'g', q, i, v, j } q번의 i번째를 v로 부르기(j: 뽑은 타일 자리) · { t:'s', j } 멈추기 · { t:'o', i } 내 타일 공개
  play(s0, p, a) {
    if (!s0 || s0.over || !a || typeof a !== 'object' || p !== s0.turn) return null;
    const s = structuredClone(s0);
    s.mv++;
    if (a.t === 'd') {
      if (s.phase !== 'draw' || (a.c !== 0 && a.c !== 1) || !s.deck[a.c].length) return null;
      s.drawn = { c: a.c, v: s.deck[a.c].pop(), o: 0, x: [] };
      s.phase = 'guess';
      s.fresh = null;
      return s;
    }
    if (a.t === 'g') {
      if (s.phase !== 'guess' && s.phase !== 'more') return null;
      if (!Number.isInteger(a.q) || a.q < 0 || a.q >= s.n || a.q === p || !Number.isInteger(a.i)) return null;
      const t = s.racks[a.q][a.i];
      if (!t || t.o || !Number.isInteger(a.v) || a.v < 0 || a.v > JOKER || !slotOk(s, p, a.j)) return null;
      const ok = t.v === a.v;
      s.log = { p, q: a.q, i: a.i, v: a.v, c: t.c, ok, out: false, mv: s.mv };
      if (ok) {
        t.o = 1;
        s.log.out = !hidden(s.racks[a.q]);
        if (checkOver(s)) insert(s, p, a.j, false);
        else s.phase = 'more';
        return s;
      }
      if (!t.x.includes(a.v)) t.x.push(a.v);
      if (s.drawn) { insert(s, p, a.j, true); nextTurn(s); return s; }
      if (hidden(s.racks[p]) > 1) { s.phase = 'open'; return s; }
      s.racks[p].forEach((r) => { r.o = 1; });   // 마지막 한 장이면 고를 것 없이 공개 = 탈락
      if (!checkOver(s)) nextTurn(s);
      return s;
    }
    if (a.t === 's') {
      if (s.phase !== 'more' || !slotOk(s, p, a.j)) return null;
      insert(s, p, a.j, false);
      nextTurn(s);
      return s;
    }
    if (a.t === 'o') {
      const t = Number.isInteger(a.i) ? s.racks[p][a.i] : null;
      if (s.phase !== 'open' || !t || t.o) return null;
      t.o = 1;
      s.fresh = { p, i: a.i };
      nextTurn(s);
      return s;
    }
    return null;
  },
  result(s) {
    if (!s.over) return null;
    const scores = s.racks.map(hidden);
    return { winners: scores.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), scores };
  },
  points(s, i) { const h = hidden(s.racks[i]); return s.n === 4 ? String(h) : h ? h + '장' : '탈락'; },
  bot: botMove,
  botDelay(s, p, rng) { return (s.phase === 'draw' ? 1100 : s.phase === 'more' ? 2000 : 1700) + Math.floor(rng() * 500); },

  // ---------- 화면 ----------
  view(ctx) {
    const { kit, me } = ctx, n = ctx.names.length;
    ctx.theme(THEME);
    // 상대는 내 다음 차례부터 순서대로
    const foes = Array.from({ length: n }, (_, k) => (Math.max(me, 0) + (me < 0 ? k : k + 1)) % n).filter((i) => i !== me);
    ctx.board.innerHTML = `<style>${CSS}</style><div class="dc">
      <div class="pb dc-msg"><div class="m"></div><div class="t"><b></b><span></span></div></div>
      <div class="dc-foes f${foes.length}">${foes.map((i) => `<div class="dc-row" data-p="${i}"><div class="nm"></div><div class="tiles"></div></div>`).join('')}</div>
      <div class="pb dc-panel"></div>
      ${me < 0 ? '' : `<div class="dc-row mine" data-p="${me}"><div class="nm"></div><div class="tiles"></div></div>`}</div>`;
    const wrap = ctx.board.querySelector('.dc');
    const $ = (q) => wrap.querySelector(q);
    let S = null, sel = null, num = null, slot = 0, busy = false, remote = null, lastMsg = '';

    const mine = () => !!S && !S.over && S.turn === me;
    const guessing = () => mine() && (S.phase === 'guess' || S.phase === 'more');

    wrap.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el || !S || me < 0 || busy || S.over) return;
      const a = el.dataset.a;
      if (a === 'tile') return tapTile(+el.dataset.p, +el.dataset.i);
      if (!mine()) return ctx.toast(`지금은 ${ctx.names[S.turn]} 차례야`);
      if (a === 'deck') go({ t: 'd', c: +el.dataset.c });
      else if (a === 'num') { num = num === +el.dataset.v ? null : +el.dataset.v; ctx.sound('tap'); share(); paint(); }
      else if (a === 'ok' && sel && num !== null) go({ t: 'g', q: sel.q, i: sel.i, v: num, j: slot });
      else if (a === 'stop') go({ t: 's', j: slot });
      else if (a === 'move') { slot += +el.dataset.d; ctx.sound('tap'); paint(); }
    });

    async function go(action) {
      busy = true;
      paint();
      await ctx.send(action);
      busy = false;
      paint();
    }
    function tapTile(p, i) {
      if (!mine()) return ctx.toast(`지금은 ${ctx.names[S.turn]} 차례야`);
      const t = S.racks[p][i];
      if (!t || t.o) return;
      if (S.phase === 'open') return p === me ? go({ t: 'o', i }) : ctx.toast('내 타일을 하나 골라 공개해 줘');
      if (p === me) return;
      if (S.phase === 'draw') return ctx.toast('먼저 더미에서 한 장 뽑아 줘');
      sel = sel && sel.q === p && sel.i === i ? null : { q: p, i };
      num = null;
      ctx.sound('tap');
      share();
      paint();
    }
    // 친구 폰에 지금 고르는 타일과 숫자를 잠깐 보여 줘요(저장 안 해요)
    function share() { ctx.peek({ m: S.mv, q: sel ? sel.q : -1, i: sel ? sel.i : -1, v: num === null ? -1 : num }); }
    const remoteNow = () => (remote && S && !S.over && remote.p === S.turn && remote.m === S.mv ? remote : null);

    const nm = (i) => (i === me ? '나' : ctx.names[i]);
    function logText() {
      const L = S.log;
      if (!L) return '';
      return `${nm(L.p)} → ${nm(L.q)}의 ${COLOR[L.c]}은 ${call(L.v)}? ${L.ok ? '정답!' : '땡!'}${L.out ? ' 탈락!' : ''}`;
    }
    function message() {
      const s = S;
      if (s.over) {
        const w = s.racks.findIndex((r) => hidden(r));
        return [w === me ? '이겼다! 내 코드는 아무도 못 풀었어' : `${ctx.names[w]} 승리!`, logText(), w === me ? 'wow' : 'sad'];
      }
      const last = logText();
      if (!mine()) {
        const doing = { draw: '타일을 뽑는 중', guess: '누구 걸 맞힐까 고민 중', more: '맞혔어! 더 할지 고민 중', open: '공개할 타일을 고르는 중' }[s.phase];
        return [me >= 0 && !hidden(s.racks[me]) ? `탈락했어… ${ctx.names[s.turn]} 차례` : `${ctx.names[s.turn]} 차례야`, last || doing, me >= 0 && !hidden(s.racks[me]) ? 'sad' : 'wink'];
      }
      if (s.phase === 'draw') return ['네 차례야! 한 장 뽑아', last || '검정이랑 하양 중에 골라', 'wow'];
      if (s.phase === 'open') return ['땡! 내 타일 하나를 공개해', '더미가 없어서 내 줄에서 골라야 해', 'sad'];
      if (s.phase === 'more') return ['정답! 더 맞혀 볼래?', '멈추면 안전하게 숨길 수 있어', 'wow'];
      return ['맞힐 상대 타일을 골라', last || '왼쪽이 작은 수, 같은 수면 검정이 왼쪽', 'smile'];
    }

    function tileHtml(p, i, t) {
      const s = S, own = p === me, show = own || t.o || s.over;
      const L = s.log, rn = remoteNow();
      const picked = sel && sel.q === p && sel.i === i, watched = rn && rn.q === p && rn.i === i;
      const can = !t.o && (own ? mine() && s.phase === 'open' : guessing());
      const cls = ['dc-t', 'c' + t.c, t.o ? 'open' : 'hid', own ? 'own' : '', picked || watched ? 'sel' : '', can ? 'can' : '', s.fresh && s.fresh.p === p && s.fresh.i === i ? 'fresh' : ''].join(' ');
      let tag = '';
      if (picked && num !== null) tag = `<i class="tag">${face(num)}?</i>`;
      else if (watched && rn.v >= 0) tag = `<i class="tag">${face(rn.v)}?</i>`;
      else if (L && L.q === p && L.i === i && logFits(L, p, i)) tag = `<i class="tag ${L.ok ? 'ok' : 'no'}">${face(L.v)}${L.ok ? '○' : '✕'}</i>`;
      return `<button type="button" class="${cls}" data-a="tile" data-p="${p}" data-i="${i}" aria-label="${COLOR[t.c]} ${show ? call(t.v) : '숨긴 타일'}"><b>${show ? face(t.v) : '?'}</b>${tag}</button>`;
    }
    // 부른 뒤에 그 줄에 새 타일이 꽂히면 번호가 밀리니까, 그때는 표시를 떼요
    const logFits = (L, p) => !(S.fresh && S.fresh.p === p);

    function paintRows() {
      const s = S;
      wrap.querySelectorAll('.dc-row').forEach((row) => {
        const p = +row.dataset.p, rack = s.racks[p], h = hidden(rack);
        row.classList.toggle('cur', !s.over && s.turn === p);
        row.classList.toggle('out', !h);
        row.querySelector('.nm').innerHTML = `<b>${esc(ctx.names[p])}${p === me ? ' (나)' : ''}</b><span>${h ? `숨긴 타일 ${h}장` : '탈락'}</span>`;
        const cells = rack.map((t, i) => tileHtml(p, i, t));
        if (p === me && s.drawn && s.turn === me) cells.splice(slot, 0, `<div class="dc-t own hid new c${s.drawn.c}"><b>${face(s.drawn.v)}</b><i class="tag">새 타일</i></div>`);
        // 둘이 할 때 많아지면 두 줄로 나눠요 (순서는 왼쪽 위부터). 여럿이면 자리가 좁아서 한 줄에 작게 놓아요
        const per = n === 2 && cells.length > 8 ? Math.ceil(cells.length / 2) : cells.length;
        const el = row.querySelector('.tiles');
        el.style.setProperty('--k', Math.max(per, 4));
        el.innerHTML = cells.length > per ? `<div>${cells.slice(0, per).join('')}</div><div>${cells.slice(per).join('')}</div>` : `<div>${cells.join('')}</div>`;
      });
    }

    function paintPanel() {
      const s = S, el = $('.dc-panel'), dis = busy ? ' disabled' : '';
      const piles = (on) => `<div class="piles">${[0, 1].map((c) => `<button type="button" class="pile c${c}" data-a="deck" data-c="${c}"${on && s.deck[c].length && !busy ? '' : ' disabled'}><b>${COLOR[c]}</b><span>${s.deck[c].length}장</span></button>`).join('')}</div>`;
      if (s.over) { el.innerHTML = '<div class="cap"><b>모든 코드를 공개했어</b></div><p>노란 테두리는 게임 중에 들킨 타일이야</p>'; return; }
      if (!mine()) {
        const d = s.drawn ? `방금 ${COLOR[s.drawn.c]}을 뽑았어` : decksLeft(s) ? '남은 더미' : '더미가 다 떨어졌어';
        el.innerHTML = `<div class="cap"><b>${d}</b></div>${piles(false)}`;
        return;
      }
      if (s.phase === 'draw') { el.innerHTML = `<div class="cap"><b>어느 색을 뽑을까?</b></div>${piles(true)}`; return; }
      if (s.phase === 'open') { el.innerHTML = '<div class="cap"><b>아래 내 타일을 눌러 하나 공개해</b></div><p>이미 상대가 눈치챈 타일이 좋겠지?</p>'; return; }
      const stop = s.phase === 'more' ? `<button type="button" class="stop" data-a="stop"${dis}>멈추기</button>` : '';
      if (sel) {
        const t = s.racks[sel.q][sel.i];
        // 이미 보이는 수는 흐리게, 이 타일에 틀렸던 수는 줄을 그어요 (일부러 부를 수는 있어요)
        const seen = new Set();
        s.racks.forEach((r, q) => r.forEach((x) => { if (x.c === t.c && (x.o || q === me)) seen.add(x.v); }));
        if (s.drawn && s.drawn.c === t.c) seen.add(s.drawn.v);
        const keys = Array.from({ length: JOKER + 1 }, (_, v) => `<button type="button" class="k${num === v ? ' on' : ''}${t.x.includes(v) ? ' x' : seen.has(v) ? ' seen' : ''}" data-a="num" data-v="${v}"${dis}>${face(v)}</button>`).join('');
        el.innerHTML = `<div class="cap"><b>${esc(ctx.names[sel.q])}의 ${sel.i + 1}번째 ${COLOR[t.c]}</b>${stop}</div>
          <div class="pad">${keys}<button type="button" class="k go" data-a="ok"${num === null || busy ? ' disabled' : ''}>확인</button></div>`;
        return;
      }
      let move = '';
      if (s.drawn) {
        const [lo, hi] = slots(s.racks[me], s.drawn);
        if (hi > lo) move = `<div class="move"><button type="button" data-a="move" data-d="-1"${slot <= lo || busy ? ' disabled' : ''} aria-label="왼쪽으로">◀</button><span>새 타일 자리</span><button type="button" data-a="move" data-d="1"${slot >= hi || busy ? ' disabled' : ''} aria-label="오른쪽으로">▶</button></div>`;
      }
      const got = s.drawn ? `${COLOR[s.drawn.c]} ${call(s.drawn.v)}${[2, 4, 5, 9, JOKER].includes(s.drawn.v) ? '를' : '을'} 뽑았어` : '더미가 없어. 틀리면 내 타일 공개!';
      el.innerHTML = `<div class="cap"><b>${got}</b>${stop}</div><p>위에서 상대의 ? 타일을 눌러 봐</p>${move}`;
    }

    function paint() {
      if (!S) return;
      const [t, sub, mood] = message();
      if (t + sub + mood !== lastMsg) {
        lastMsg = t + sub + mood;
        $('.dc-msg .m').innerHTML = kit.mascot(3, mood);
        $('.dc-msg b').textContent = t;
        $('.dc-msg span').textContent = sub;
      }
      paintRows();
      paintPanel();
    }

    return {
      draw(s) {
        const old = S;
        S = s;
        if (!old || old.mv !== s.mv) {
          sel = null; num = null;
          // 새로 뽑았으면 꽂을 자리를 정해 둬요 (고를 수 있으면 아무 데나 하나)
          if (s.turn === me && s.drawn && !(old && old.drawn && old.turn === me)) { const [lo, hi] = slots(s.racks[me], s.drawn); slot = lo + Math.floor(Math.random() * (hi - lo + 1)); }
          if (old && s.log && s.log.mv === s.mv && !s.over) ctx.sound(s.log.ok ? 'good' : 'bad');
        }
        paint();
      },
      peek(p, d) {
        if (!S || !d || p === me || ![d.m, d.q, d.i, d.v].every(Number.isInteger) || d.v > JOKER) return;
        remote = { p, m: d.m, q: d.q, i: d.i, v: d.v };
        paint();
      },
    };
  },
};

// ---------- 화면에서 쓰는 작은 도구 ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const THEME = {
  '--bg': '#dcebdf', '--check': '#d2e4d6', '--card': '#fffdf5', '--ink': '#26352f', '--soft': '#66786f', '--shade': '#a9c4b2',
  '--chip': '#fff3c4', '--line': '#cfdccf', '--accent': '#d9483b', '--on': '#fff0b8', '--felt': '#3f8069', '--cell': '#e9f1e4', '--cell2': '#dbe8d8', '--hint': '#d9483b',
};

const CSS = `
.dc{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px;padding:4px;font-family:var(--font);color:var(--ink);-webkit-user-select:none;user-select:none}
.dc button{font-family:inherit;border:0;margin:0;padding:0;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dc button:disabled{cursor:default}
.dc-msg{flex:none;display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--card)}
.dc-msg .m{flex:none;line-height:0}
.dc-msg .t{min-width:0;flex:1}
.dc-msg b,.dc-msg span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-msg b{font-size:15px;line-height:1.4}
.dc-msg span{font-size:12px;line-height:1.5;color:var(--soft);min-height:18px}
.dc-foes{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}
.dc-row{--w:44px;background:var(--felt);border-radius:12px;padding:8px 10px 10px;display:flex;flex-direction:column;box-shadow:inset 0 2px 0 rgba(0,0,0,.18)}
.dc-foes .dc-row{flex:1;min-height:0}
.dc-foes.f1 .dc-row{--w:56px}
.dc-foes.f1 .dc-t>b{font-size:24px}
.dc-foes.f3 .dc-row{--w:38px;padding:6px 10px 8px}
.dc-row.mine{flex:none;min-height:112px;--w:44px}
.dc-row.cur{outline:3px solid #ffd45e}
.dc-row .nm{display:flex;justify-content:space-between;gap:8px;font-size:12px;line-height:18px;color:#fff}
.dc-row .nm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-row .nm span{flex:none;color:#d9ece1}
.dc-row.out .tiles{opacity:.55}
.dc-row .tiles{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;padding-top:10px;container-type:inline-size}
.dc-row .tiles>div{display:flex;justify-content:center;gap:5px}
.dc-t{position:relative;flex:none;width:min(var(--w),calc((100cqw - (var(--k) - 1)*5px)/var(--k)));aspect-ratio:3/4;border-radius:7px;display:grid;place-items:center}
.dc-t>b{font-size:20px;line-height:1}
.dc .dc-t.c0{background:#2b3337;color:#fff;box-shadow:inset 0 0 0 1px #515c61,0 3px 0 #12181b}
.dc .dc-t.c1{background:#fffdf5;color:#26352f;box-shadow:inset 0 0 0 1px #d8d3c0,0 3px 0 #bdb7a2}
.dc-t.hid:not(.own)>b{opacity:.38}
.dc .dc-t.open{box-shadow:inset 0 0 0 2px #ffd45e;transform:translateY(3px)}
.dc .dc-t.own.open{opacity:.5}
.dc .dc-t.fresh::after{content:'';position:absolute;left:50%;bottom:-9px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#ffd45e}
.dc .dc-t.sel{outline:3px solid #ff8a5c;outline-offset:1px;transform:translateY(-3px)}
.dc .dc-t.own.can{outline:2px dashed #ffd45e;outline-offset:1px}
.dc .dc-t.new{outline:2px dashed #ffd45e;outline-offset:1px;transform:translateY(-3px)}
.dc-t .tag{position:absolute;top:-11px;left:50%;transform:translateX(-50%);z-index:2;padding:0 5px;border-radius:8px;background:#ffd45e;color:#26352f;font:700 11px/16px var(--font);white-space:nowrap}
.dc-t .tag.ok{background:#bff0cf}
.dc-t .tag.no{background:#d9483b;color:#fff}
.dc-panel{flex:none;height:144px;padding:10px 12px;background:var(--card);display:flex;flex-direction:column;gap:8px}
.dc-panel .cap{display:flex;align-items:center;justify-content:space-between;gap:8px;height:28px;font-size:14px}
.dc-panel .cap b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-panel p{margin:0;font-size:12px;line-height:1.5;color:var(--soft)}
.dc .stop{flex:none;height:28px;padding:0 14px;border-radius:8px;background:#26352f;color:#fff;font-size:13px;font-weight:700}
.dc .piles{flex:1;display:flex;gap:12px}
.dc .pile{flex:1;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.dc .pile b{font-size:17px}.dc .pile span{font-size:12px}
.dc .pile.c0{background:#2b3337;color:#fff;box-shadow:0 4px 0 #12181b}
.dc .pile.c1{background:#fffdf5;color:#26352f;box-shadow:inset 0 0 0 1px #cfc9b4,0 4px 0 #bdb7a2}
.dc .pile:disabled{opacity:.45}
.dc .pad{flex:1;display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.dc .k{border-radius:8px;background:var(--cell);font-size:16px;font-weight:700;min-width:0}
.dc .k.seen{color:#a3b1a8}
.dc .k.x{color:#d9483b;text-decoration:line-through;opacity:.6}
.dc .k.on{background:#ffd45e;color:#26352f;opacity:1}
.dc .k.go{background:var(--accent);color:#fff;font-size:13px}
.dc .k.go:disabled{background:#d5ddd5;color:#66786f}
.dc .move{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:auto;font-size:13px}
.dc .move button{width:52px;height:40px;border-radius:8px;background:var(--chip);font-size:15px}
.dc .move button:disabled{opacity:.35}
.dc button:not(:disabled):active{filter:brightness(.88)}
@media (hover:hover){.dc .dc-t.can:hover{outline:2px solid #ffd45e}}
@media (max-height:760px){.dc{gap:8px}.dc-row{--w:36px}.dc-foes.f2 .dc-row{--w:32px}.dc-foes.f3 .dc-row{--w:28px;padding:4px 8px 6px}.dc-row.mine{min-height:92px;--w:38px}.dc-row .tiles{padding-top:8px}.dc-panel{height:128px;padding:8px 10px}}
`;
