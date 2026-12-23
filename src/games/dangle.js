// 대롱대롱 데구리: 줄로 한 줄에 묶인 2~4명이 탑을 올라가는 협동 액션이에요.
//
// - 서버에 저장하는 것(규칙, 순수 함수): 몇 구역까지 올라왔는지, 걸린 시간, 떨어진 횟수.
// - 실시간으로만 주고받는 것(ctx.peek): 위치·속도·버티기. 각자 자기 데구리만 자기 폰이 움직이고,
//   줄은 "내 데구리가 옆 친구에게 얼마나 끌려가나"만 각자 계산해요.
// - 움직이는 발판·바람·까마귀는 모두 같은 시계(T)로 계산해요. 시계는 가장 앞선 폰에 맞춰요.
// - 데구리 자리는 사람 중 가장 앞 번호 폰이 움직여요. 옆 친구를 알아서 따라가요.

const W = 360, CW = 24, CH = 24;
const GRAV = 1500, JUMP = 430, MOVE = 115;
const ROPE = 120, SHORT = 26;         // 줄 길이, 다 감았을 때 길이
const LOST = 240;                     // 이보다 멀면 줄이 풀린 걸로 봐요(다시 들어온 친구 등)
const SEND_MS = 150;
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91'];

// ---------- 탑 모양 ----------
// 발판 [x, 폭, 바로 아래 발판보다 얼마나 높은지, 종류]. 발판은 모두 아래에서 뚫고 올라갈 수 있어요.
// 점프는 약 60까지 올라가요. 74는 친구 머리를 밟아야 닿아요.
// 종류: 없음 = 보통, 'c' = 밟으면 부서짐, [흔들림 폭, 한 바퀴 초, 시작 각도] = 좌우로 움직임
const ZONES = [
  { name: '풀밭 언덕', tip: '높은 턱은 친구 머리를 밟고! 올라간 친구가 버티기로 끌어올려요', sky: ['#bfe6ff', '#e8f7ff'], top: '#8fd16a', body: '#c9926b',
    p: [[130, 100, 46], [30, 90, 48], [150, 90, 46], [260, 90, 48], [150, 80, 48], [40, 80, 48], [120, 110, 74], [250, 80, 46]], end: 48 },
  { name: '통나무 길', tip: '발판이 좁아져요. 친구가 뛸 때는 버텨 줘요', sky: ['#ffe3c2', '#fff4e2'], top: '#e0a868', body: '#a9713f',
    p: [[60, 60, 48], [160, 54, 50], [258, 60, 50], [180, 110, 74], [90, 60, 50], [10, 60, 50], [40, 120, 74], [200, 50, 50], [290, 60, 50], [180, 80, 50]], end: 50 },
  { name: '구름 열차', tip: '구름이 움직여요! 줄이 당겨지기 전에 다 같이 타요', sky: ['#a9c8ff', '#dfeaff'], top: '#ffffff', body: '#cfdcf5',
    p: [[140, 80, 48], [145, 70, 50, [80, 5, 0]], [20, 60, 50], [145, 70, 50, [85, 5, 2]], [270, 80, 50], [180, 80, 74], [148, 64, 50, [105, 6, 0]], [148, 64, 50, [105, 6, 3.14]], [145, 70, 50]], end: 50 },
  { name: '바삭 과자', tip: '과자는 밟으면 곧 부서져요. 머뭇거리지 말고 빠르게!', sky: ['#ffd3e2', '#fff0f5'], top: '#ffe2a8', body: '#d99a4e',
    p: [[50, 60, 48, 'c'], [140, 80, 50], [235, 60, 50, 'c'], [150, 110, 50], [60, 100, 74], [10, 50, 50, 'c'], [95, 80, 50], [190, 56, 50, 'c'], [100, 90, 50], [190, 100, 74], [296, 58, 48, 'c']], end: 48 },
  { name: '바람 골짜기', tip: '바람이 불면 밀려요. 버티기를 누르면 안 밀려요', sky: ['#b9e8dd', '#ebfaf5'], top: '#7ed0b2', body: '#4d9b86',
    p: [[150, 60, 48], [50, 74, 50], [155, 56, 50], [250, 60, 50], [170, 90, 74], [85, 50, 50], [10, 60, 50], [100, 50, 50], [190, 50, 50], [110, 90, 74], [225, 60, 50]], end: 50 },
  { name: '까마귀 하늘', tip: '까마귀에 부딪히면 튕겨 나가요. 버티면 덜 밀려요', sky: ['#8f9be8', '#ffd9c7'], top: '#c6b4ff', body: '#7a68c2',
    p: [[40, 70, 48], [145, 54, 50, 'c'], [200, 64, 50, [50, 5, 0]], [285, 70, 50], [170, 100, 74], [110, 58, 50, 'c'], [40, 70, 50], [135, 66, 50, [50, 5, 1]], [230, 100, 50], [130, 90, 74], [50, 54, 50, 'c'], [140, 80, 50]], end: 50,
    crows: [[2, 5, 0], [6, 4.4, 2], [10, 4.8, 4]] },
];
const ZN = ZONES.length;
// 전체 발판 목록과 구역 바닥(쉼터). 쉼터는 가로로 꽉 차서 한 번 올라오면 그 밑으로 안 떨어져요. 위로 갈수록 y가 작아요
const PLATS = [], CAMPS = [0], CROWS = [];
{
  let y = 0;
  PLATS.push({ x: 0, y: 0, w: W, z: 0, camp: true });
  ZONES.forEach((z, zi) => {
    const ys = [];
    for (const [x, w, dy, k] of z.p) {
      y -= dy; ys.push(y);
      PLATS.push({ x, y, w, z: zi, crumb: k === 'c', mv: Array.isArray(k) ? k : null });
    }
    (z.crows || []).forEach(([at, per, ph]) => CROWS.push({ y: ys[at] - 34, per, ph }));
    y -= z.end;
    CAMPS.push(y);
    PLATS.push({ x: 0, y, w: W, z: Math.min(ZN - 1, zi + 1), camp: true, top: zi === ZN - 1 });
  });
}
const TOP = -CAMPS[ZN];
const platX = (p, T) => (p.mv ? p.x + p.mv[0] * Math.sin((T / p.mv[1]) * Math.PI * 2 + p.mv[2]) : p.x);
const crowX = (c, T) => W / 2 + (W / 2 + 10) * Math.sin((T / c.per) * Math.PI + c.ph);
// 바람: 7초마다 2.4초씩, 번갈아 왼쪽·오른쪽. 불기 1초 전에 미리 알려 줘요
function windAt(T) {
  const k = Math.floor(T / 7), t = T - k * 7, dir = k % 2 ? -1 : 1;
  return { dir, on: t > 4.6, soon: t > 3.6 && t <= 4.6 };
}

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 그림 ----------
const MOODS = { smile: ['kwwkwwwwkwwk', 'kwwwkkkkwwwk'], wow: ['kwwwwkkwwwwk', 'kwwwwkkwwwwk'], mad: ['kwwkkkkkkwwk', 'kwwwwwwwwwwk'] };
function sprite(color, mood) {
  const f = MOODS[mood];
  const rows = ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwwwwwwwk', f[0], f[1], 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', '.kkkkkkkkkk.', '..kkk..kkk..', '..kkk..kkk..'];
  const c = document.createElement('canvas');
  c.width = 12; c.height = 12;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = ch === 'k' ? '#2f3e66' : color; g.fillRect(x, y, 1, 1); } }));
  g.fillStyle = '#ffffff66'; g.fillRect(2, 1, 3, 1);
  return c;
}
const STK = ['버텨!', '당겨 줘!', '나 밟아', '하나 둘 셋!', '기다려', '뛰지 마!', '살려 줘', '너 때문이야', 'ㅋㅋㅋ', '미안', '나이스', '😱', '😭', '🤬', '👍', '❤️'];

const CSS = `
#scorebar{display:none !important}
.dg{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;position:relative;margin-top:6px;user-select:none;-webkit-user-select:none}
.dg-stat{display:flex;align-items:center;gap:8px;padding:6px 10px;flex:none;font:700 13px var(--font);white-space:nowrap}
.dg-stat .r{margin-left:auto;display:flex;gap:12px}
.dg-stat .tm{color:var(--accent);min-width:38px;text-align:right}
.dg-stage{flex:1;min-height:200px;position:relative;display:flex;align-items:center;justify-content:center}
.dg-cv{position:relative;flex:none}
.dg-stage canvas{display:block;box-shadow:0 0 0 3px var(--ink);touch-action:none}
.dg-hint{position:absolute;left:10px;right:26px;top:10px;text-align:center;font:700 11px/1.4 var(--font);padding:5px 8px;background:#fffbe6e6;box-shadow:0 0 0 2px var(--ink);pointer-events:none;transition:opacity .5s}
.dg-hint b{color:var(--accent)}
.dg-hint.off{opacity:0}
.dg-tray{display:flex;gap:6px;padding:6px 8px;overflow-x:auto;scrollbar-width:none;flex:none;align-items:center}
.dg-tray::-webkit-scrollbar{display:none}
.dg-tray button{flex:none;height:32px;padding:0 9px;border-radius:9px;background:#f1f4fa;font:900 13px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:var(--ink)}
.dg-ctl{display:flex;gap:8px;flex:none;padding:0 2px 6px}
.dg-ctl button{height:78px;border-radius:14px;background:#fff;color:var(--ink);font:700 24px var(--font);box-shadow:0 0 0 3px var(--ink) inset,0 5px 0 var(--ink);touch-action:none;flex:1 1 0;min-width:0;padding:0}
.dg-ctl button.t{font-size:17px;line-height:1.25;flex-grow:1.25}
.dg-ctl button small{display:block;font-size:10px;opacity:.8}
.dg-ctl button.h{background:#4fcfa6}
.dg-ctl button.j{background:var(--accent);color:#fff}
.dg-ctl button.dn{transform:translateY(4px);box-shadow:0 0 0 3px var(--ink) inset,0 1px 0 var(--ink);filter:brightness(.88)}
`;

export default {
  id: 'dangle',
  name: '대롱대롱 데구리',
  desc: '줄로 묶인 채 다 같이 탑 오르기! 한 명이 떨어지면 버텨서 끌어올려요',
  author: '지닝',
  minutes: '15분',
  players: { min: 2, max: 4 },
  rules: [
    `2~4명이 줄로 묶여 있어요. ${ZN}구역을 지나 꼭대기 깃발에 다 같이 올라서면 끝나요.`,
    '폰은 아래 버튼, 컴퓨터는 ← → (A D), 스페이스로 점프, ↓ (S)로 버티기예요.',
    '발판 위에서 버티기를 꾹 누르면 끌려가지 않아요. 누르는 동안 줄이 감겨서 매달린 친구가 올라와요.',
    '끝까지 끌려 올라온 친구는 점프를 누르면 발판 위로 올라와요.',
    '매달려 있을 때 ← → 를 누르면 줄이 흔들려요.',
    '점프로 안 닿는 높은 턱은 친구 머리를 밟고 올라가요. 그다음 버티기로 나머지를 끌어올려요.',
    '한 명이 매달리면 그냥도 버텨요. 두 명이 매달리면 미끄러지니까 꼭 버티기를 눌러요.',
    '떨어져도 마지막 쉼터(가로로 꽉 찬 바닥)까지만 떨어져요.',
    '데구리 친구는 옆 사람을 알아서 따라오고, 누가 떨어지면 버텨 줘요.',
    '꼭대기까지 걸린 시간이 순위표에 올라가요. 짧을수록 좋아요.',
  ],
  score: { label: '꼭대기까지', order: 'low', format: (v) => fmt(v) },
  thumb() {
    const b = (c, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:16px;height:14px;background:${c};box-shadow:0 0 0 2px #2f3e66"><i style="position:absolute;left:3px;top:4px;width:2px;height:4px;background:#2f3e66"></i><i style="position:absolute;right:3px;top:4px;width:2px;height:4px;background:#2f3e66"></i></div>`;
    const r = (x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:3px;height:9px;background:#d9883f"></div>`;
    return `<div style="position:relative;width:66px;height:62px;background:linear-gradient(#bfe6ff,#e8f7ff);border-radius:10px;overflow:hidden"><div style="position:absolute;left:0;top:18px;width:32px;height:7px;background:#8fd16a;box-shadow:0 0 0 2px #2f3e66"></div>${r(44, 14)}${r(44, 37)}${b('#ff7a59', 14, 3)}<div style="position:absolute;left:30px;top:10px;width:17px;height:3px;background:#d9883f"></div>${b('#5b7cff', 38, 23)}${b('#4fcfa6', 38, 46)}</div>`;
  },

  // ---------- 규칙 (순수 함수) ----------
  setup(n) { return { n, z: 0, times: [], falls: Array(n).fill(0), k: 0 }; },
  current(s) { return s.z >= ZN ? -1 : 0; },
  actors(s) { return s.z >= ZN ? [] : Array.from({ length: s.n }, (_, i) => i); },
  // { t:'z', z, ms } z번째 쉼터에 다 올라옴(ms는 처음부터 잰 시간) · { t:'f', p } 크게 떨어짐
  play(s, seat, a) {
    if (!s || s.z >= ZN || !a || typeof a !== 'object') return null;
    if (a.t === 'z') {
      if (a.z !== s.z + 1 || !Number.isFinite(a.ms)) return null;
      const t = structuredClone(s), prev = t.times.length ? t.times[t.times.length - 1] : 0;
      t.times.push(Math.max(prev + 1000, Math.min(36000000, Math.round(a.ms))));
      t.z++; t.k++;
      return t;
    }
    if (a.t === 'f') {
      const p = a.p === undefined ? seat : a.p;
      if (!Number.isInteger(p) || p < 0 || p >= s.n) return null;
      const t = structuredClone(s); t.falls[p]++; t.k++;
      return t;
    }
    return null;
  },
  result(s) {
    if (s.z < ZN) return null;
    const sec = Math.round(s.times[ZN - 1] / 1000);
    return { winners: Array.from({ length: s.n }, (_, i) => i), scores: Array(s.n).fill(sec) };
  },
  points(s, i) { return s.falls[i] ? `${s.falls[i]}번 추락` : ''; },
  // 데구리는 화면 쪽에서 움직여요. 아래 수는 점검할 때만 쓰여요(기다리는 시간이 아주 길어서 실제 판에선 안 나와요)
  bot(s) { return s.z >= ZN ? null : { t: 'z', z: s.z + 1, ms: (s.z + 1) * 60000 }; },
  botDelay() { return 1e9; },
  botKey() { return 'x'; },

  // ---------- 화면 ----------
  view(ctx) {
    const me = ctx.me, names = ctx.names, n = names.length;
    const fine = matchMedia('(pointer:fine)').matches;
    const firstHuman = names.findIndex((_, i) => !ctx.isBot(i));
    const mine = me < 0 ? [] : [me, ...(me === firstHuman ? names.map((_, i) => i).filter((i) => ctx.isBot(i)) : [])];
    const key = (t) => (fine ? `<small>${t}</small>` : '');
    ctx.board.innerHTML = `<style>${CSS}</style><div class="dg">
      <div class="pb dg-stat"><span class="zn"></span><div class="r"><span class="ht"></span><span class="tm"></span></div></div>
      <div class="dg-stage"><div class="dg-cv"><canvas></canvas><div class="dg-hint off"></div></div></div>
      ${me >= 0 ? `<div class="pb dg-tray">${STK.map((t, k) => `<button type="button" data-k="${k}">${esc(t)}</button>`).join('')}</div>
      <div class="dg-ctl"><button type="button" data-c="l">◀</button><button type="button" data-c="r">▶</button><button type="button" class="t h" data-c="h">버티기${key('↓ 꾹')}</button><button type="button" class="t j" data-c="j">점프${key('스페이스')}</button></div>` : ''}</div>`;
    const root = ctx.board.querySelector('.dg');
    const $ = (sel) => root.querySelector(sel);
    const cv = $('canvas'), g = cv.getContext('2d'), stageEl = $('.dg-stage'), hintEl = $('.dg-hint');
    const SPR = names.map((_, i) => Object.fromEntries(Object.keys(MOODS).map((m) => [m, sprite(FACES[i % 6], m)])));

    let sc = 1, VH = 480;
    function fit() {
      const r = stageEl.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      const s = Math.min((r.width - 6) / W, (r.height - 6) / 400);
      const cw = Math.floor(W * s), ch = Math.floor(Math.min(r.height - 6, 620 * s));
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
      sc = cv.width / W; VH = cv.height / sc;
    }
    const ro = new ResizeObserver(fit);
    ro.observe(stageEl);

    // ---------- 판 상태 ----------
    let S = null, T = 0, camY = -300, askedZ = 0, askedAt = 0;
    const chars = names.map((_, i) => ({
      x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, dx: 0, dir: 0,
      g: true, b: false, climb: false, hang: false, on: null, kx: 0, hurt: 0, hop: 0, gy: 0, lastG: 0, seen: 0, far: 0, stuck: 0, i,
    }));
    const links = names.slice(1).map(() => ROPE);        // i번과 i+1번 사이 줄의 지금 길이
    const crumbs = new Map();                            // 발판 번호 → 밟힌 시각(T)
    const pressed = { l: false, r: false, h: false };
    let jumpAt = -9999, shake = 0;
    const bubbles = [], seenSt = {};
    let out = [], nid = 0, lastStr = '', lastSent = 0, hintTimer = 0;

    function place() {
      const y = CAMPS[Math.min(S.z, ZN - 1)] - CH;
      chars.forEach((c, i) => { c.x = c.tx = W / 2 - (n * 34) / 2 + i * 34; c.y = c.ty = y; c.lastG = c.gy = y; c.vx = c.vy = 0; });
      camY = y - VH * 0.6;
    }
    function hint(z) {
      hintEl.innerHTML = `<b>${z + 1}구역 ${ZONES[z].name}</b><br>${ZONES[z].tip}`;
      hintEl.classList.remove('off');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hintEl.classList.add('off'), 7000);
    }

    // 서버로 보내는 수는 하나씩 차례로
    const queue = [];
    let sending = false;
    async function act(a) {
      queue.push(a);
      if (sending) return;
      sending = true;
      while (queue.length) { try { await ctx.send(queue.shift(), { quiet: true }); } catch {} }
      sending = false;
    }

    // ---------- 물리 ----------
    // 소식이 끊긴 친구(폰을 끈 친구)의 줄은 풀어 둬요. 돌아오면 옆 친구에게 붙어요
    const here = (i) => mine.includes(i) || performance.now() - chars[i].seen < 4000;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const linked = (i, j) => j >= 0 && j < n && here(i) && here(j) && dist(chars[i], chars[j]) < LOST;
    const lenOf = (i, j) => links[Math.min(i, j)];
    const gone = (pi) => { const t = crumbs.get(pi); return t !== undefined && T - t > 1.8; };
    const wind = () => windAt(T);
    const inWind = (c) => c.y < CAMPS[4] - 30 && c.y > CAMPS[5];

    function stepLinks(dt) {
      for (let i = 0; i < n - 1; i++) {
        const a = chars[i], b = chars[i + 1];
        const pull = (a.b && a.g) || (b.b && b.g) || b.climb;   // 데구리는 앞 번호 친구 쪽 줄만 타요
        if (!pull) links[i] = Math.min(ROPE, links[i] + 200 * dt);
        else {
          // 느슨한 만큼은 바로 감아요
          const min = a.g && b.g ? 64 : SHORT;    // 둘 다 발판에 섰으면 옆으로 비킬 만큼은 남겨요
          links[i] = Math.max(min, Math.min(links[i], Math.max(min, dist(a, b))) - 75 * dt);
        }
      }
    }
    // 나에게 매달린 사람 수(데구리는 가벼워서 안 세요)와 끌리는 쪽
    function load(i) {
      let cnt = 0, dir = 0;
      for (const d of [-1, 1]) {
        let p = i;
        for (let j = i + d; linked(p, j); j += d) {
          const c = chars[j];
          if (c.g || c.y < chars[p].y + 20 || dist(c, chars[p]) < lenOf(p, j) - 14) break;
          if (!ctx.isBot(j)) { cnt++; dir += Math.sign(c.x - chars[i].x); }
          p = j;
        }
      }
      return { cnt, dir: Math.sign(dir) };
    }

    function stepChar(i, dt, inp) {
      const c = chars[i];
      const x0 = c.x, feet0 = c.y + CH;
      c.dir = inp.dir;
      c.b = c.g && inp.hold;
      c.climb = !!inp.climb;
      // 밟고 있는 것이 움직이면 같이 움직여요
      let carry = 0;
      if (c.g && c.on) {
        if (c.on.c !== undefined) carry = chars[c.on.c].dx;
        else { const p = PLATS[c.on.p]; if (p.mv) carry = platX(p, T) - platX(p, T - dt); }
      }
      // 줄 끝까지 감겨 올라온 친구는 점프로 발판 위에 올라설 수 있어요
      const canHop = c.hang && [i - 1, i + 1].some((j) => linked(i, j) && chars[j].g && chars[j].y < c.y + 12 && lenOf(i, j) < 48);
      if (inp.jump && !c.b && (c.g || canHop)) {
        if (!c.g) c.hop = T + 0.6;             // 올라서는 동안은 아래 친구 무게를 안 받아요
        c.vy = -JUMP; c.g = false; c.on = null;
        if (i === me) { jumpAt = -9999; ctx.sound('step'); }
      }
      if (c.g) {
        c.vx = c.b ? 0 : c.dir * MOVE;
        const ld = load(i);
        if (!c.b && ld.cnt >= 2) c.vx = c.dir * MOVE * 0.5 + ld.dir * 80;
      } else if (c.hang) c.vx += c.dir * 420 * dt - c.vx * 0.6 * dt;
      else { const want = c.dir * MOVE, d = want - c.vx; c.vx += Math.sign(d) * Math.min(Math.abs(d), 950 * dt); }
      c.vy = Math.min(c.vy + GRAV * dt, 620);
      // 바람 · 까마귀
      let push = c.kx;
      c.kx *= Math.exp(-4 * dt);
      const w = wind();
      if (w.on && inWind(c) && !c.b) push += w.dir * (c.g ? 48 : 62);
      if (T > c.hurt) for (const cr of CROWS) {
        if (Math.abs(crowX(cr, T) - (c.x + CW / 2)) < 22 && Math.abs(cr.y - (c.y + CH / 2)) < 19) {
          c.kx = Math.sign(c.x + CW / 2 - crowX(cr, T) || 1) * (c.b ? 70 : 260);
          if (!c.b) { c.vy = -170; c.g = false; c.on = null; }
          c.hurt = T + 1.2;
          if (i === me) { shake = 0.3; ctx.sound('bad'); }
        }
      }
      c.x += (c.vx + push) * dt + carry;
      c.y += c.vy * dt;

      // 줄: 길이를 넘은 만큼 끌려가요
      const hung = c.hang;
      c.hang = false;
      for (const j of [i - 1, i + 1]) {
        if (!linked(i, j)) continue;
        const q = chars[j], d = dist(c, q) || 1, e = d - lenOf(i, j);
        if (e <= 0) continue;
        const ux = (q.x - c.x) / d, uy = (q.y - c.y) / d;
        let share;
        if (c.b) share = 0;
        else if (c.g) share = q.g ? (q.b || (c.climb && q.y < c.y) ? 1 : 0.5) : (q.hang && q.y < c.y - 8 ? 1 : 0);
        // 매달린 채 끌려 올라가는 중이면 아래 친구에게 붙잡히지 않아요(아래 친구가 따라 들려 올라와요)
        else if ((hung || T < c.hop) && q.y > c.y + 8 && !q.b && e < 30) share = 0;
        else share = q.g || (q.hang && q.y < c.y) ? 1 : 0.5;
        if (!share) continue;
        const m = Math.min(e * share, 6);
        c.x += ux * m;
        c.y += uy * m;
        const vn = c.vx * ux + c.vy * uy;      // 줄 바깥쪽으로 가던 속도는 없애요
        if (vn < 0) { if (!c.g) c.vx -= vn * ux * share; c.vy -= vn * uy * share; }
        if (!c.g && (q.g ? q.y < c.y + 12 : q.hang && q.y < c.y - 8)) c.hang = true;
      }
      if (c.x < 0) { c.x = 0; c.vx = Math.max(0, c.vx); }
      if (c.x > W - CW) { c.x = W - CW; c.vx = Math.min(0, c.vx); }

      // 발판에 내려서기: 이번에 발이 위에서 아래로 지나간 것만
      const was = c.g;
      c.g = false; c.on = null;
      const feet = c.y + CH;
      let best = null, by = Infinity;
      if (feet >= feet0 - 0.01 || was) {
        PLATS.forEach((p, pi) => {
          if (p.y < feet0 - 1.5 || p.y > feet + 0.01 || p.y >= by || gone(pi)) return;
          const px = platX(p, T);
          if (c.x + CW - 4 > px && c.x + 4 < px + p.w) { best = { p: pi }; by = p.y; }
        });
        for (let j = 0; j < n; j++) {
          const q = chars[j];
          if (j === i || !here(j) || !q.g || (q.on && q.on.c === i)) continue;
          if (q.y < feet0 - 1.5 - (mine.includes(j) ? 0 : 2) || q.y > feet + 0.01 || q.y >= by) continue;
          if (c.x + CW - 5 > q.x && c.x + 5 < q.x + CW) { best = { c: j }; by = q.y; }
        }
      }
      if (best) {
        c.y = by - CH; c.vy = 0; c.g = true; c.on = best; c.hang = false;
        if (c.y - c.lastG > 150) { if (i === me) { shake = 0.35; ctx.sound('bad'); } act({ t: 'f', p: i }); }
        c.lastG = c.y;
      }
      if (c.y > 60) { c.y = -CH; c.vy = 0; }
      c.dx = c.x - x0;

      // 줄보다 훨씬 멀어졌으면(다시 들어왔을 때) 위에 있는 옆 친구에게 붙어요
      let mate = null;
      for (const j of [i - 1, i + 1]) if (j >= 0 && j < n && here(j) && chars[j].g && chars[j].y < c.y - 1 && dist(c, chars[j]) >= LOST) mate = chars[j];
      c.far = mate ? c.far + dt : 0;
      if (c.far > 0.8) { c.x = mate.x; c.y = mate.y - 2; c.vx = c.vy = 0; c.lastG = c.y; c.far = 0; }
    }

    // 지금 발판에서 안 떨어지는 만큼만 dx 쪽으로 걷기
    function edge(c, dx) {
      if (Math.abs(dx) < 26 || !c.on || c.on.p === undefined) return 0;
      const p = PLATS[c.on.p], px = platX(p, T), dir = Math.sign(dx), nx = c.x + dir * 5;
      return nx + CW - 8 < px || nx + 8 > px + p.w ? 0 : dir;
    }
    // 데구리 친구: 앞 번호 옆 친구를 따라가요. 못 올라가면 줄을 타고 올라가요
    function botInput(i, dt) {
      const c = chars[i], L = chars[i - 1] || chars[i + 1];
      const o = { dir: 0, jump: false, hold: false, climb: false };
      if (!here(L.i) || dist(c, L) >= LOST) return o;
      const up = c.y - L.y, dx = L.x - c.x;
      const ridden = chars.some((q, j) => j !== i && q.g && q.on && q.on.c === i);
      // 옆 친구가 떨어져 매달렸으면 버텨서 끌어올려요
      if (c.g) for (const j of [i - 1, i + 1]) {
        if (linked(i, j) && !chars[j].g && !chars[j].climb && chars[j].y > c.y + 30 && dist(c, chars[j]) > lenOf(i, j) - 12) { o.hold = true; return o; }
      }
      if (!L.g && c.g) {
        // 앞 친구가 뛰는 중이면 발판 끝까지 바짝 붙어 줄을 넉넉히 남겨 줘요
        if (c.y - L.gy > 12 && !ridden) o.dir = edge(c, dx);   // 같은 발판에서 뛸 땐 가만히(머리를 밟으려는 걸 수 있어요)
        return o;
      }
      if (ridden) return o;
      if (!c.g) {
        // 다 올라왔으면 친구가 선 발판 가운데 쪽으로 몸을 옮기며 올라서요
        let to = dx;
        if (up < 45 && L.on && L.on.p !== undefined) { const p = PLATS[L.on.p]; to = Math.max(L.x - 40, Math.min(L.x + 40, platX(p, T) + p.w / 2 - CW / 2)) - c.x; }
        if (c.hang) { o.climb = true; o.jump = lenOf(i, L.i) < 40; if (up < 45) o.dir = Math.abs(to) > 6 ? Math.sign(to) : 0; }
        else o.dir = Math.abs(to) > 6 ? Math.sign(to) : 0;
        return o;
      }
      // 친구 머리 위에 올라와 있으면 옆으로 내려와요
      if (c.on && c.on.c !== undefined && up > -30 && up < 30) {
        const q = chars[c.on.c];
        o.dir = q.x > W - 70 ? -1 : q.x < 46 ? 1 : c.x >= q.x ? 1 : -1;
        return o;
      }
      const other = Math.abs(up) > 12;
      if (!other) {
        c.stuck = 0;
        if (Math.abs(dx) > 40) o.dir = Math.sign(dx);
        if (o.dir && c.on && c.on.p !== undefined) {
          const p = PLATS[c.on.p], px = platX(p, T), nx = c.x + o.dir * 6;
          if (nx + CW - 4 < px || nx + 4 > px + p.w) o.jump = true;
        }
        return o;
      }
      c.stuck += dt;
      if (up < -62 && c.stuck > 0.8) { o.hold = true; return o; }   // 친구가 점프로 못 오는 아래에 남았으면 끌어올려요
      if (up < 0) { o.dir = Math.abs(dx) > 6 ? Math.sign(dx) : 0; return o; }
      if (c.stuck > 0.15 && c.stuck < 1.4 && up < 58 && Math.abs(dx) < 90) { o.dir = Math.sign(dx); o.jump = true; }
      if (!o.dir && c.stuck <= 1.4) o.dir = edge(c, dx);
      if (c.stuck > 1.4) { o.climb = true; if (c.stuck > 5) c.stuck = 0; }
      return o;
    }

    // ---------- 입력 ----------
    const press = (c, on) => {
      if (c === 'j') { if (on) jumpAt = performance.now(); } else pressed[c] = on;
      const b = root.querySelector(`[data-c="${c}"]`); if (b) b.classList.toggle('dn', on);
    };
    root.querySelectorAll('[data-c]').forEach((b) => {
      const c = b.dataset.c;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} press(c, true); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => press(c, false));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', ArrowDown: 'h', KeyS: 'h', ShiftLeft: 'h', ShiftRight: 'h' };
    const onDown = (e) => {
      const c = KEYS[e.code];
      if (!c || me < 0 || !S || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) || !ctx.board.isConnected || ctx.board.closest('[hidden]')) return;
      e.preventDefault();
      if (!e.repeat) press(c, true);
    };
    const onUp = (e) => { const c = KEYS[e.code]; if (c) press(c, false); };
    const onBlur = () => ['l', 'r', 'h', 'j'].forEach((c) => press(c, false));
    document.addEventListener('keydown', onDown);
    document.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || me < 0) return;
      bubbles.push({ p: me, k: +b.dataset.k, until: performance.now() + 2200 });
      out.push({ at: performance.now(), v: [++nid, +b.dataset.k] });
      out = out.slice(-6);
      lastStr = '';
      b.blur();
    });

    // ---------- 주고받기 ----------
    function sendPos() {
      if (!ctx.chat || me < 0) return;
      const now = performance.now();
      const d = { c: mine.map((i) => { const c = chars[i]; return [i, Math.round(c.x), Math.round(c.y), Math.round(c.g ? c.dx * 120 : c.vx), Math.round(c.g ? 0 : c.vy), (c.g ? 1 : 0) + (c.b ? 2 : 0) + (c.climb ? 4 : 0) + (c.hang ? 8 : 0)]; }) };
      out = out.filter((o) => now - o.at < 1500);
      if (out.length) d.st = out.map((o) => o.v);
      const str = JSON.stringify(d);
      if (str === lastStr && now - lastSent < 1500) return;
      lastStr = str; lastSent = now;
      ctx.peek({ ...d, T: Math.round(T * 100) / 100 }, SEND_MS);
    }
    function received(p, d) {
      if (!Number.isInteger(p) || p < 0 || p >= n || p === me || !d || typeof d !== 'object') return;
      const now = performance.now();
      if (Number.isFinite(d.T) && d.T + 0.05 > T && d.T < 36000) T = d.T + 0.05;
      if (Array.isArray(d.c)) for (const v of d.c) {
        if (!Array.isArray(v) || v.length !== 6 || !v.every(Number.isFinite)) continue;
        const [i, x, y, vx, vy, f] = v;
        if (!Number.isInteger(i) || i < 0 || i >= n || mine.includes(i)) continue;
        const c = chars[i], first = now - c.seen > 4000;
        c.tx = x; c.ty = y; c.vx = vx; c.vy = vy; c.seen = now;
        c.g = !!(f & 1); c.b = !!(f & 2); c.climb = !!(f & 4); c.hang = !!(f & 8);
        if (first) { c.x = x; c.y = y; }
      }
      if (Array.isArray(d.st)) for (const v of d.st) {
        if (!Array.isArray(v) || !v.every(Number.isInteger) || !STK[v[1]] || v[0] <= (seenSt[p] || 0)) continue;
        seenSt[p] = v[0];
        bubbles.push({ p, k: v[1], until: now + 2200 });
        ctx.sound('tap');
      }
    }

    // ---------- 한 프레임 ----------
    let raf = 0, last = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      T += Math.min(5, (now - last) / 1000);
      last = now;
      if (!S) return;
      if (S.z < ZN) {
        const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps, Tend = T;
        // 친구: 받은 위치에서 속도만큼 조금 앞을 내다보고 부드럽게 따라가요
        chars.forEach((c, i) => {
          if (mine.includes(i)) return;
          const age = Math.min(0.25, (now - c.seen) / 1000), x = c.x;
          const gx = Math.max(0, Math.min(W - CW, c.tx + c.vx * age)), gy = c.ty + c.vy * age;
          if (Math.hypot(gx - c.x, gy - c.y) > 130) { c.x = gx; c.y = gy; }
          else { const f = 1 - Math.exp(-16 * dt); c.x += (gx - c.x) * f; c.y += (gy - c.y) * f; }
          c.dx = Math.abs(c.x - x) > 20 ? 0 : (c.x - x) / steps;
        });
        for (let s = 0; s < steps; s++) {
          T = Tend - (steps - 1 - s) * h;
          stepLinks(h);
          for (const i of mine) {
            stepChar(i, h, i === me
              ? { dir: (pressed.r ? 1 : 0) - (pressed.l ? 1 : 0), jump: performance.now() - jumpAt < 130, hold: pressed.h }
              : botInput(i, h));
          }
        }
        T = Tend;
        chars.forEach((c) => { if (c.g) c.gy = c.y; });
        // 부서지는 발판: 누가 밟으면 1.8초 뒤 사라지고 2.5초 뒤 다시 생겨요
        PLATS.forEach((p, pi) => {
          if (!p.crumb) return;
          const t = crumbs.get(pi);
          if (t !== undefined) { if (T - t > 4.3) crumbs.delete(pi); return; }
          if (chars.some((c, i) => here(i) && c.g && Math.abs(c.y + CH - p.y) < 5 && c.x + CW - 4 > p.x && c.x + 4 < p.x + p.w)) crumbs.set(pi, T);
        });
        // 다 올라왔는지: 사람 중 소식이 있는 가장 앞 번호 폰이 봐요
        const boss = names.findIndex((_, i) => !ctx.isBot(i) && here(i));
        if (boss === me && me >= 0) {
          const y = CAMPS[S.z + 1];
          if (chars.every((c, i) => !here(i) || (c.g && c.y + CH <= y + 3)) && (askedZ !== S.z + 1 || now - askedAt > 3000)) {
            askedZ = S.z + 1; askedAt = now;
            act({ t: 'z', z: S.z + 1, ms: T * 1000 });
          }
        }
        sendPos();
      }
      shake = Math.max(0, shake - dt);
      const f = chars[me >= 0 ? me : 0], want = f.y - VH * 0.58;
      camY += (want - camY) * (1 - Math.exp(-(Math.abs(want - camY) > 160 ? 14 : 6) * dt));
      draw(now);
      stat();
    }
    raf = requestAnimationFrame(frame);

    // ---------- 그리기 ----------
    const INK = '#2f3e66';
    function drawPlat(p, pi) {
      let x = platX(p, T), y = p.y;
      const Z = ZONES[p.z];
      if (p.camp) {
        g.fillStyle = INK; g.fillRect(0, y, W, 16);
        g.fillStyle = p.top ? '#ffd15c' : Z.body; g.fillRect(0, y + 7, W, 7.5);
        g.fillStyle = p.top ? '#fff1a8' : Z.top; g.fillRect(0, y + 1.5, W, 6);
        return;
      }
      if (p.crumb) {
        if (gone(pi)) { g.strokeStyle = '#a9713f88'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.strokeRect(x + 1, y + 1, p.w - 2, 9); g.setLineDash([]); return; }
        if (crumbs.has(pi)) { x += Math.sin(T * 60) * 1.5; }
      }
      const h = 12;
      g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, p.w, h, p.mv ? 6 : 3); g.fill();
      g.fillStyle = Z.body; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, p.w - 3, h - 3, p.mv ? 5 : 2); g.fill();
      g.fillStyle = Z.top; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, p.w - 3, 5, p.mv ? 4 : 2); g.fill();
      if (p.crumb) { g.fillStyle = '#8a5a3c'; for (let k = 10; k < p.w - 6; k += 14) g.fillRect(x + k, y + 4 + (k % 4), 3, 3); }
      if (p.mv) { g.fillStyle = INK; g.font = '700 8px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText('◀ ▶', x + p.w / 2, y + 10); }
    }
    function drawRope(i) {
      const a = chars[i], b = chars[i + 1];
      if (!linked(i, i + 1)) return;
      const ax = a.x + CW / 2, ay = a.y + 15, bx = b.x + CW / 2, by = b.y + 15;
      const L = links[i], d = Math.hypot(ax - bx, ay - by), slack = Math.max(0, L - d);
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + Math.min(slack * 0.5, 34);
      for (const [w, col] of [[5, INK], [2.6, slack < 3 ? '#ff7a59' : '#f0b060']]) {
        g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke();
      }
    }
    function text(t, x, y, size, col, edge) {
      g.font = `700 ${size}px Galmuri11, monospace`; g.textAlign = 'center';
      if (edge) { g.strokeStyle = edge; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(t, x, y); }
      g.fillStyle = col; g.fillText(t, x, y);
    }
    function draw(now) {
      const sx = shake ? Math.sin(now / 18) * shake * 10 : 0;
      g.setTransform(sc, 0, 0, sc, 0, 0);
      g.imageSmoothingEnabled = false;
      const mid = camY + VH / 2;
      let zi = 0; while (zi < ZN - 1 && mid < CAMPS[zi + 1]) zi++;
      const sky = g.createLinearGradient(0, 0, 0, VH);
      sky.addColorStop(0, ZONES[zi].sky[0]); sky.addColorStop(1, ZONES[zi].sky[1]);
      g.fillStyle = sky; g.fillRect(0, 0, W, VH);
      g.fillStyle = '#ffffff88';
      for (let k = 0; k < 7; k++) {
        const y = (((k * 137 - camY * 0.4) % (VH + 60)) + VH + 60) % (VH + 60) - 30, x = (k * 97) % 320;
        g.fillRect(x, y, 40, 10); g.fillRect(x + 9, y - 7, 20, 7);
      }
      g.save();
      g.translate(sx, -camY);
      if (camY + VH > 0) { g.fillStyle = '#c9926b'; g.fillRect(0, 14, W, 400); }
      PLATS.forEach((p, pi) => { if (p.y > camY - 30 && p.y < camY + VH + 10) drawPlat(p, pi); });
      CAMPS.forEach((y, k) => {
        if (k === 0 || y < camY - 60 || y > camY + VH + 60) return;
        const x = k === ZN ? W / 2 : 24, h = k === ZN ? 58 : 34;
        g.fillStyle = INK; g.fillRect(x, y - h, 3, h);
        g.fillStyle = k <= (S.z || 0) || k === ZN ? '#ff7a59' : '#cfd8ea'; g.fillRect(x + 3, y - h, k === ZN ? 34 : 20, k === ZN ? 20 : 12);
        if (k === ZN) text('꼭대기', x + 20, y - h + 14, 9, '#fff');
        else text(`쉼터 ${k}`, x + 34, y - 6, 9, INK, '#ffffffcc');
      });
      for (let i = 0; i < n - 1; i++) drawRope(i);
      const order = names.map((_, i) => i).filter((i) => i !== me).concat(me >= 0 ? [me] : []);
      for (const i of order) {
        const c = chars[i];
        g.globalAlpha = here(i) ? 1 : 0.35;
        const mood = c.b ? 'mad' : c.g ? 'smile' : 'wow', sq = c.b ? 4 : 0;
        g.drawImage(SPR[i][mood], c.x - sq / 2, c.y + sq, CW + sq, CH - sq);
        if (c.b) { g.fillStyle = INK; g.fillRect(c.x - 6, c.y + CH - 3, 5, 3); g.fillRect(c.x + CW + 1, c.y + CH - 3, 5, 3); }
        const label = String(names[i]).slice(0, 5);
        g.font = '700 8px Galmuri11, monospace';
        const lw = g.measureText(label).width + 6;
        g.fillStyle = i === me ? '#ff7a59' : '#ffffffdd'; g.fillRect(c.x + CW / 2 - lw / 2, c.y - 14, lw, 11);
        text(label, c.x + CW / 2, c.y - 5, 8, i === me ? '#fff' : INK);
        g.globalAlpha = 1;
      }
      // 까마귀
      for (const cr of CROWS) {
        if (cr.y < camY - 30 || cr.y > camY + VH + 30) continue;
        const x = crowX(cr, T), face = crowX(cr, T + 0.05) > x ? 1 : -1, fl = Math.sin(T * 14) > 0 ? -9 : 3;
        g.fillStyle = INK; g.beginPath(); g.ellipse(x, cr.y, 13, 9, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(x - 7, cr.y - 2); g.lineTo(x + 5, cr.y - 2); g.lineTo(x - 3 * face, cr.y + fl * 1.7); g.fill();
        g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(x + 11 * face, cr.y - 3); g.lineTo(x + 20 * face, cr.y); g.lineTo(x + 11 * face, cr.y + 3); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 6 * face, cr.y - 3, 2.6, 0, 7); g.fill();
      }
      // 말풍선
      for (let j = bubbles.length - 1; j >= 0; j--) if (bubbles[j].until < now) bubbles.splice(j, 1);
      const shown = new Set();
      for (let j = bubbles.length - 1; j >= 0; j--) {
        const b = bubbles[j];
        if (shown.has(b.p)) continue;
        shown.add(b.p);
        const c = chars[b.p];
        g.font = '700 12px -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.textAlign = 'center';
        const w = g.measureText(STK[b.k]).width + 14, x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, c.x + CW / 2)), y = c.y - 24;
        g.fillStyle = INK; g.fillRect(x - w / 2 - 1.5, y - 15.5, w + 3, 21);
        g.fillStyle = '#fff'; g.fillRect(x - w / 2, y - 14, w, 18);
        g.fillStyle = INK; g.fillText(STK[b.k], x, y);
      }
      g.restore();
      // 바람
      const f = chars[me >= 0 ? me : 0], w = wind();
      if (inWind(f) && (w.on || w.soon)) {
        if (w.on) {
          g.fillStyle = '#ffffffcc';
          for (let k = 0; k < 14; k++) { const x = (((k * 71 + T * 420) % (W + 80))) - 40; g.fillRect(w.dir > 0 ? x : W - x, (k * 53) % VH, 34, 2.5); }
        }
        text(w.on ? (w.dir > 0 ? '바람 ▶▶' : '◀◀ 바람') : `곧 바람! ${w.dir > 0 ? '▶' : '◀'}`, W / 2, VH - 16, 14, w.on ? '#ff7a59' : INK, '#ffffffdd');
      }
      // 오른쪽 높이 막대
      const bx = W - 11, bt = 14, bh = VH - 28;
      g.fillStyle = '#ffffffaa'; g.fillRect(bx - 1, bt, 4, bh);
      g.fillStyle = INK; CAMPS.forEach((y) => g.fillRect(bx - 4, bt + bh * (1 + y / TOP) - 1, 10, 2));
      for (const i of order) {
        const y = bt + bh * (1 - Math.max(0, Math.min(1, -(chars[i].y + CH) / TOP)));
        g.fillStyle = INK; g.fillRect(bx - 4.5, y - 4.5, 11, 9); g.fillStyle = FACES[i % 6]; g.fillRect(bx - 3, y - 3, 8, 6);
      }
      // 화면 밖 친구 표시
      chars.forEach((c, i) => {
        if (i === me || !here(i)) return;
        const y = c.y - camY;
        if (y < -CH) text('▲', c.x + CW / 2, 14, 12, FACES[i % 6], INK);
        if (y > VH) text('▼', c.x + CW / 2, VH - 5, 12, FACES[i % 6], INK);
      });
    }

    let statStr = '';
    function stat() {
      const z = Math.min(S.z, ZN - 1), c = chars[me >= 0 ? me : 0];
      const m = Math.max(0, Math.round(-(c.y + CH) / 10));
      const sec = S.z >= ZN ? S.times[ZN - 1] / 1000 : T;
      const str = `${z + 1}/${ZN} ${ZONES[z].name}|${m}m / ${Math.round(TOP / 10)}m|${fmt(sec)}`;
      if (str === statStr) return;
      statStr = str;
      const [a, b, t] = str.split('|');
      $('.zn').textContent = a; $('.ht').textContent = b; $('.tm').textContent = t;
    }

    // 점검용(?test)
    if (/[?&]test(&|=|$)/.test(location.search)) window.__dg = { chars, links, mine, PLATS, CAMPS, pressed, platX, press, gone, get T() { return T; }, get S() { return S; } };

    return {
      draw(s) {
        const prev = S;
        S = s;
        if (!prev) {
          if (s.times.length) T = Math.max(T, s.times[s.times.length - 1] / 1000);   // 다시 들어온 사람
          else T = 0;
          fit(); place(); hint(Math.min(s.z, ZN - 1));
        } else if (s.z > prev.z) { ctx.sound('good'); if (s.z < ZN) hint(s.z); }
      },
      peek: received,
      dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(hintTimer);
        document.removeEventListener('keydown', onDown); document.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur);
      },
    };
  },
};
