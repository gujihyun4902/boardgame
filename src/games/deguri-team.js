// 데구리 원정대: 2~4명이 같이 움직이는 협동 액션 퍼즐이에요.
// 서로 머리를 밟고 올라가고, 여럿이 같이 상자를 밀고, 발판을 밟아 문을 열어서 열쇠를 먹고 다 같이 문으로 들어가요.
//
// 두 가지를 나눠서 다뤄요.
// - 서버에 저장하는 것(규칙, 순수 함수): 몇 단계인지, 열쇠를 누가 먹었는지, 누가 문에 들어갔는지, 떨어진 횟수, 준비.
// - 저장하지 않고 실시간으로만 주고받는 것(ctx.peek): 캐릭터 위치와 상자 위치. 각자 자기 캐릭터는 자기 폰이 움직이고,
//   친구 캐릭터는 받은 위치를 부드럽게 따라가요. 상자는 사람 중 가장 앞 번호 폰이 맡아서 움직여요.
// 연습(데구리들이랑)과 방의 데구리 자리: 그 기기 사람이 '바꾸기'로 데구리들을 번갈아 움직여요.

const MAX = 15;                       // 단계 수
const W = 360, H = 500, G = 460;     // 무대 크기와 땅 높이(위에서부터)
const CW = 24, CH = 24;              // 데구리 크기
const GRAV = 1500, JUMP = 430, MOVE = 115, PUSH = 42;
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 색과 같아요
const SEND_MS = 150;                 // 위치를 보내는 간격

// ---------- 단계 모양 ----------
// k: 밟고 올라갈 수 있는 친구 수(2명이면 1, 3명 이상이면 2). 사람 수에 맞춰 높이가 바뀌어요
function stageDef(i, n) {
  const k = Math.min(n, 3) - 1;
  const floor = [[0, G, W, H - G]];
  const door = (x, y) => ({ x, y: y - 48, w: 30, h: 48 });
  const sp = (x0) => Array.from({ length: n }, (_, j) => x0 + j * 26);
  if (i === 0) return {
    name: '몸풀기', hint: '← → 로 움직이고 점프! 열쇠를 먹고 다 같이 문으로 들어가요',
    solids: [[0, G, 150, H - G], [200, G, 160, H - G], [272, G - 36, 88, 36]],
    key: { x: 316, y: G - 36 - 22 }, door: door(14, G), spawn: sp(44), boxes: [], bars: [], sws: [],
  };
  if (i === 1) {
    const h = k === 2 ? 100 : 76;
    return {
      name: '탑 쌓기', hint: '열쇠가 너무 높아요! 친구 머리를 밟고 올라가요',
      solids: [...floor, [250, G - h, 110, h]],
      key: { x: 305, y: G - h - 22 }, door: door(14, G), spawn: sp(56), boxes: [], bars: [], sws: [],
    };
  }
  if (i === 2) return {
    name: '같이 밀기', hint: `보라 상자는 ${n}명이 같이 밀어야 움직여요. 벽에 붙이고 밟고 올라가요`,
    solids: [...floor, [252, G - 100, 108, 100]],
    key: { x: 278, y: G - 100 - 22 }, door: door(318, G - 100), spawn: sp(4),
    boxes: [{ x: 6 + n * 26 + 4, y: G - 48, w: 72, h: 48 }], bars: [], sws: [],
  };
  if (i === 3) return {
    name: '발판', hint: '발판을 밟고 있는 동안 막대가 열려요. 넘어간 친구가 반대쪽 발판을 밟아 줘요',
    solids: floor,
    key: { x: 300, y: G - 22 }, door: door(322, G), spawn: sp(6),
    boxes: [], bars: [{ x: 186, y: 0, w: 14, h: G }], sws: [{ x: 120, w: 40, bar: 0 }, { x: 228, w: 40, bar: 0 }],
  };
  const L = k === 2 ? 150 : 128;        // 상자 + 탑으로 올라가는 높이
  const T = k === 2 ? 100 : 76;         // 탑으로만 올라가는 높이
  const full = (x) => ({ x, y: 0, w: 14, h: G });
  if (i === 4) return {
    name: '다 같이', hint: '상자를 밀어 붙이고, 상자 위에서 탑을 쌓아요!',
    solids: [...floor, [252, G - L, 108, L]],
    key: { x: 300, y: G - L - 22 }, door: door(8, G), spawn: sp(6),
    boxes: [{ x: 6 + n * 26 + 6, y: G - 48, w: 64, h: 48 }], bars: [], sws: [],
  };
  if (i === 5) {
    const hp = k === 2 ? 98 : 70;
    return {
      name: '징검다리', hint: '구멍을 건너뛰어요. 열쇠는 공중 발판 위! 탑을 쌓아 올라가요',
      solids: [[0, G, 112, H - G], [156, G, 58, H - G], [252, G, 108, H - G], [290, G - hp, 64, 12]],
      key: { x: 322, y: G - hp - 22 }, door: door(14, G), spawn: sp(4), boxes: [], bars: [], sws: [],
    };
  }
  if (i === 6) return {
    name: '다리 놓기', hint: '발판을 밟고 있는 동안만 다리가 생겨요. 건너간 친구가 반대쪽 발판을 밟아 줘요',
    solids: [[0, G, 120, H - G], [240, G, 120, H - G]],
    key: { x: 184, y: G - 52 }, door: door(326, G), spawn: sp(4), boxes: [],
    bars: [{ x: 120, y: G, w: 120, h: 12, inv: true }], sws: [{ x: 60, w: 40, bar: 0 }, { x: 260, w: 40, bar: 0 }],
  };
  if (i === 7) return {
    name: '상자 발판', hint: '상자를 발판 위에 밀어 놓으면 막대가 계속 열려 있어요',
    solids: [...floor, [232, G - 14, 10, 14]],
    key: { x: 300, y: G - 22 }, door: door(324, G), spawn: sp(4),
    boxes: [{ x: 6 + n * 26 + 4, y: G - 48, w: 48, h: 48 }], bars: [full(270)], sws: [{ x: 176, w: 50, bar: 0 }],
  };
  if (i === 8) return {
    name: '꼭대기 발판', hint: '발판이 높은 데 있어요! 탑을 쌓아 올라가서 밟아 줘요',
    solids: [...floor, [0, G - T, 70, T]],
    key: { x: 300, y: G - 22 }, door: door(324, G), spawn: sp(80), boxes: [],
    bars: [full(200)], sws: [{ x: 16, y: G - T, w: 40, bar: 0 }, { x: 236, w: 40, bar: 0 }],
  };
  if (i === 9) return {
    name: '릴레이', hint: '막대가 두 개! 발판을 번갈아 밟아 주면서 한 칸씩 넘어가요',
    solids: floor,
    key: { x: 300, y: G - 60 }, door: door(326, G), spawn: sp(2), boxes: [],
    bars: [full(130), full(250)],
    sws: [{ x: 40, w: 40, bar: 0 }, { x: 156, w: 36, bar: 0 }, { x: 202, w: 36, bar: 1 }, { x: 276, w: 36, bar: 1 }],
  };
  if (i === 10) return {
    name: '작은 상자', hint: '작은 상자는 혼자서도 밀 수 있어요. 문은 계단 위, 열쇠는 더 위!',
    solids: [...floor, [200, G - 90, 160, 90], [290, G - 90 - T, 70, T]],
    key: { x: 325, y: G - 90 - T - 22 }, door: door(208, G - 90), spawn: sp(4),
    boxes: [{ x: 120, y: G - 40, w: 40, h: 40, need: 1 }], bars: [], sws: [],
  };
  if (i === 11) return {
    name: '계단 만들기', hint: '상자 두 개로 계단을 만들어요. 어느 상자부터 밀지 잘 생각해요!',
    solids: [...floor, [300, G - 130, 60, 130]],
    key: { x: 312, y: G - 152 }, door: door(326, G - 130), spawn: sp(74),
    boxes: [{ x: 30, y: G - 40, w: 40, h: 40, need: 1 }, { x: 180, y: G - 80, w: 60, h: 80 }], bars: [], sws: [],
  };
  if (i === 12) return {
    name: '한 명은 발판', hint: '한 명이 발판을 밟고, 나머지가 상자를 밀어 막대 너머로!',
    solids: [...floor, [290, G - L, 70, L]],
    key: { x: 325, y: G - L - 22 }, door: door(214, G), spawn: sp(2),
    boxes: [{ x: 106, y: G - 48, w: 40, h: 48, need: Math.max(1, n - 1) }],
    bars: [full(150)], sws: [{ x: 10, w: 40, bar: 0 }, { x: 170, w: 36, bar: 0 }],
  };
  if (i === 13) return {
    name: '공중 다리', hint: '탑을 쌓아 왼쪽 위로! 아래 친구가 발판을 밟으면 하늘에 다리가 생겨요',
    solids: [...floor, [0, G - T, 90, T], [250, G - T - 40, 110, T + 40]],
    key: { x: 310, y: G - T - 40 - 22 }, door: door(210, G), spawn: sp(100), boxes: [],
    bars: [{ x: 90, y: G - T, w: 160, h: 10, inv: true }], sws: [{ x: 140, w: 40, bar: 0 }],
  };
  return {
    name: '대원정', hint: '마지막! 상자 · 탑 · 꼭대기 발판 · 막대를 다 써서 왼쪽 문으로 가요',
    solids: [...floor, [310, G - L, 50, L]],
    key: { x: 335, y: G - L - 22 }, door: door(6, G), spawn: sp(108),
    boxes: [{ x: 214, y: G - 48, w: 48, h: 48 }],
    bars: [full(90)], sws: [{ x: 318, y: G - L, w: 36, bar: 0 }, { x: 46, w: 36, bar: 0 }],
  };
}

// ---------- 규칙 (순수 함수) ----------
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function fresh(t) { t.key = -1; t.keyBy = -1; t.in = Array(t.n).fill(false); t.ready = Array(t.n).fill(false); t.phase = 'play'; }
const okP = (s, p) => Number.isInteger(p) && p >= 0 && p < s.n;

// ---------- 그림 ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOODS = {
  smile: ['kwwkwwwwkwwk', 'kwwwkkkkwwwk'],
  wow: ['kwwwwkkwwwwk', 'kwwwwkkwwwwk'],
  mad: ['kwwkkkkkkwwk', 'kwwwwwwwwwwk'],
};
function sprite(color, mood) {
  const f = MOODS[mood];
  const rows = ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwwwwwwwk', f[0], f[1], 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', '.kkkkkkkkkk.', '..kpk..kpk..', '..kkk..kkk..'];
  const c = document.createElement('canvas');
  c.width = 12; c.height = 12;
  const g = c.getContext('2d');
  const col = { k: '#2f3e66', w: color, p: '#2f3e66' };
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } }));
  // 볼 터치
  g.fillStyle = '#ffffff66'; g.fillRect(2, 1, 3, 1);
  return c;
}
// 머리 위에 띄우는 말 (앞쪽은 글자, 뒤쪽은 그림)
const STK = ['올라타!', '내려!', '나 밟아', '여기!', '기다려', '같이 밀어!', '발판!', '쫌!', 'ㄱㄱㄱ', 'ㅋㅋㅋ', '미안', '나이스', '🤬', '😭', '👍', '❤️'];

const CSS = `
#scorebar{display:none !important}
.dt{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;position:relative;margin-top:6px;user-select:none;-webkit-user-select:none}
.dt-stat{display:flex;align-items:center;gap:8px;padding:6px 10px;flex:none;font:700 13px var(--font)}
.dt-stat .lv{white-space:nowrap}
.dt-stat .lv small{font-weight:400;color:var(--soft);font-size:11px;margin-left:4px}
.dt-stat .r{margin-left:auto;display:flex;gap:10px;align-items:center;white-space:nowrap}
.dt-stat .tm{color:var(--accent);min-width:38px;text-align:right}
.dt-stat button{font:700 13px var(--font);padding:2px 8px;border-radius:8px;background:#f1f4fa;color:var(--ink)}
.dt-stage{flex:1;min-height:200px;position:relative;display:flex;align-items:center;justify-content:center}
.dt-cv{position:relative;flex:none}
.dt-stage canvas{display:block;box-shadow:0 0 0 3px var(--ink);image-rendering:pixelated;touch-action:none}
.dt-hint{position:absolute;left:10px;right:10px;top:10px;text-align:center;font:700 11px/1.4 var(--font);padding:5px 8px;background:#fffbe6e6;box-shadow:0 0 0 2px var(--ink);pointer-events:none;transition:opacity .5s}
.dt-hint.off{opacity:0}
.dt-tray{display:flex;gap:6px;padding:6px 8px;overflow-x:auto;scrollbar-width:none;flex:none;align-items:center}
.dt-tray::-webkit-scrollbar{display:none}
.dt-tray button{flex:none;height:32px;padding:0 9px;border-radius:9px;background:#f1f4fa;font:900 13px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:var(--ink)}
.dt-tray button.e{font:20px/1 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;padding:0 6px}
.dt-tray .lb{flex:none;font:700 11px var(--font);color:var(--soft)}
.dt-ctl{display:flex;gap:10px;align-items:stretch;flex:none;padding:0 2px 6px}
.dt-ctl button{height:78px;border-radius:14px;background:#fff;color:var(--ink);font:700 26px var(--font);box-shadow:0 0 0 3px var(--ink) inset,0 5px 0 var(--ink);touch-action:none}
.dt-ctl button.mv{flex:0 0 82px}
.dt-ctl button.sw{flex:1;font-size:13px;line-height:1.3;background:#f1f4fa}
.dt-ctl button.sw small{display:block;font-size:10px;color:var(--soft)}
.dt-ctl .gap{flex:1}
.dt-ctl button.jp{flex:0 0 112px;background:var(--accent);color:#fff;font-size:19px;line-height:1.2;box-shadow:0 0 0 3px var(--ink) inset,0 5px 0 #b8492f}
.dt-ctl button.jp small{display:block;font-size:10px;opacity:.85}
.dt-ctl button.dn{transform:translateY(4px);box-shadow:0 0 0 3px var(--ink) inset,0 1px 0 var(--ink);background:#fff1a8}
.dt-ctl button.jp.dn{background:#e8664a}
.dt-dim{position:absolute;inset:-4px;background:#2f3e6655;z-index:8;border-radius:8px}
.dt-pop{position:absolute;left:14px;right:14px;top:50%;transform:translateY(-50%);padding:18px 16px;text-align:center;z-index:9;margin:0}
.dt-pop h2{font:700 24px var(--font);color:#3cbf7a;margin:4px 0 8px}
.dt-rows{text-align:left;margin:6px 0}
.dt-rows div{display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:2px dashed #cfe3f5;font:700 13px var(--font)}
.dt-rows div span:last-child{text-align:right}
.dt-go{margin-top:12px;width:100%;height:48px;border-radius:12px;background:var(--accent);color:#fff;font:700 15px var(--font);box-shadow:0 4px 0 #c24f33}
.dt-go:disabled{background:#cfd8ea;box-shadow:0 4px 0 #a9b5cc}
.dt-ready{display:flex;justify-content:center;gap:10px;margin-top:10px;font-size:11px;color:var(--soft);flex-wrap:wrap}
.dt-ready span{display:flex;gap:4px;align-items:center}
.dt-ready i{width:10px;height:10px;border-radius:50%;background:#cfd8ea}
.dt-ready i.on{background:#3cbf7a}
`;

export default {
  id: 'deguri-team',
  name: '데구리 원정대',
  desc: '서로 밟고, 같이 밀고, 발판을 눌러서! 다 같이 문으로 들어가는 협동 액션',
  author: '지현',
  minutes: '30분',
  players: { min: 2, max: 4 },
  rules: [
    `2~4명이 한 팀이에요. 다 같이 문에 들어가야 단계를 깨요. ${MAX}단계까지 있어요.`,
    '폰은 아래 ◀ ▶ 와 점프 버튼, 컴퓨터는 ← → (또는 A D)와 스페이스로 움직여요.',
    '열쇠를 누가 먹으면 문이 열려요. 그다음 한 명씩 문에 닿으면 들어가요.',
    '친구 머리 위에 올라탈 수 있어요. 높은 곳은 탑을 쌓아서 올라가요. 아래 친구가 움직이면 같이 움직여요.',
    '보라 상자는 적힌 사람 수만큼 같은 쪽에서 같이 밀어야 움직여요. 줄줄이 붙어서 밀어도 돼요. 작은 상자는 혼자서도 밀려요.',
    '빨간 발판을 밟고 있는 동안만 주황 막대가 열리고, 나무 다리가 생겨요. 상자를 올려 둬도 눌려요.',
    '구멍에 떨어지면 처음 자리로 돌아가요. 꼬였으면 ↺ 를 두 번 눌러 이 단계를 처음부터 해요.',
    '스티커 말(올라타! · 내려! · 같이 밀어!…)을 누르면 내 데구리 머리 위에 떠요.',
    '연습이나 데구리 자리가 있으면 "바꾸기"(컴퓨터는 Tab)로 데구리들을 번갈아 움직여요.',
    `${MAX}단계를 다 깬 시간이 순위표에 올라가요. 짧을수록 좋아요.`,
  ],
  score: { label: '다 깬 시간', order: 'low', format: (v) => fmt(v) },
  thumb() {
    const b = (c, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:18px;height:16px;background:${c};box-shadow:0 0 0 2px #2f3e66"><i style="position:absolute;left:3px;top:4px;width:3px;height:4px;background:#2f3e66"></i><i style="position:absolute;right:3px;top:4px;width:3px;height:4px;background:#2f3e66"></i></div>`;
    return `<div style="position:relative;width:66px;height:62px;background:linear-gradient(#bfe6ff,#e8f7ff);border-radius:10px;overflow:hidden"><div style="position:absolute;left:0;right:0;bottom:0;height:10px;background:#8fd16a"></div><div style="position:absolute;right:0;bottom:10px;width:16px;height:40px;background:#ffd15c;box-shadow:0 0 0 2px #2f3e66"></div>${b('#5b7cff', 26, 34)}${b('#ff6f91', 26, 16)}${b('#4fcfa6', 30, -1)}</div>`;
  },

  setup(n) {
    const t = { n, stage: 0, max: MAX, rs: 0, k: 0, falls: Array(n).fill(0), times: [] };
    fresh(t);
    return t;
  },
  current(s) { return s.phase === 'over' ? -1 : 0; },
  // 동시에 하는 게임: 아직 문에 안 들어간 사람(쉬는 중엔 아직 준비 안 한 사람)
  actors(s) {
    if (s.phase === 'play') return s.in.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (s.phase === 'clear') return s.ready.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    return [];
  },

  // action (p는 움직인 데구리 번호, 연습이면 내가 데구리 대신 보내요)
  // { t:'k', p } 열쇠 먹기 · { t:'in', p, ms } 문에 들어가기 · { t:'f', p } 떨어짐 · { t:'r' } 준비 · { t:'x' } 이 단계 처음부터
  play(s, seat, a) {
    if (!s || s.phase === 'over' || !a || typeof a !== 'object') return null;
    const p = a.p === undefined ? seat : a.p;
    if (!okP(s, p)) return null;
    if (a.t === 'k') {
      if (s.phase !== 'play' || s.key >= 0) return null;
      const t = structuredClone(s); t.key = p; t.keyBy = p; t.k++; return t;
    }
    if (a.t === 'in') {
      if (s.phase !== 'play' || s.key < 0 || s.in[p]) return null;
      const t = structuredClone(s);
      t.in[p] = true; t.k++;
      if (t.in.every(Boolean)) {
        const ms = Number.isFinite(a.ms) ? Math.max(1000, Math.min(3600000, Math.round(a.ms))) : 60000;
        t.times.push(ms);
        t.phase = t.stage + 1 >= t.max ? 'over' : 'clear';
        t.ready = Array(t.n).fill(false);
      }
      return t;
    }
    if (a.t === 'f') {
      if (s.phase !== 'play') return null;
      const t = structuredClone(s); t.falls[p]++; t.k++; return t;
    }
    if (a.t === 'x') {
      if (s.phase !== 'play') return null;
      const t = structuredClone(s); t.rs++; t.k++; fresh(t); return t;
    }
    if (a.t === 'r') {
      if (s.phase !== 'clear' || s.ready[p]) return null;
      const t = structuredClone(s);
      t.ready[p] = true; t.k++;
      if (t.ready.every(Boolean)) { t.stage++; t.rs = 0; fresh(t); }
      return t;
    }
    return null;
  },
  result(s) {
    if (s.phase !== 'over') return null;
    const sec = Math.round(s.times.reduce((a, b) => a + b, 0) / 1000);
    return { winners: Array.from({ length: s.n }, (_, i) => i), scores: Array(s.n).fill(sec) };
  },
  points(s, i) { return s.in[i] ? '문 안' : ''; },

  // 데구리는 혼자 움직이지 못해요(사람이 '바꾸기'로 움직여요). 쉬는 화면의 준비만 혼자 해요.
  // 아래 수(열쇠·문)는 판이 끝까지 가는지 점검할 때만 쓰여요: 기다리는 시간을 아주 길게 둬서 실제 판에선 나오지 않아요
  bot(s, p) {
    if (s.phase === 'clear') return s.ready[p] ? null : { t: 'r', p };
    if (s.phase !== 'play' || s.in[p]) return null;
    return s.key < 0 ? { t: 'k', p } : { t: 'in', p, ms: 60000 };
  },
  botDelay(s, p, r) { return s.phase === 'clear' ? 900 + r() * 900 : 1e9; },
  botKey(s) { return s.k + s.phase + s.stage; },

  // ---------- 화면 ----------
  view(ctx) {
    const me = ctx.me, names = ctx.names, n = names.length;
    const fine = matchMedia('(pointer:fine)').matches;
    const firstHuman = names.findIndex((_, i) => !ctx.isBot(i));
    // 이 기기가 움직이는 데구리들: 나, 그리고 내가 사람 중 가장 앞 번호면 데구리 자리들
    const mine = me < 0 ? [] : [me, ...(me === firstHuman ? names.map((_, i) => i).filter((i) => ctx.isBot(i)) : [])];
    ctx.board.innerHTML = `<style>${CSS}</style><div class="dt">
      <div class="pb dt-stat"></div>
      <div class="dt-stage"><div class="dt-cv"><canvas></canvas><div class="dt-hint"></div></div></div>
      ${me >= 0 ? `<div class="pb dt-tray"><span class="lb">말하기 →</span>${STK.map((t, k) => `<button type="button" data-k="${k}"${/^[\p{Extended_Pictographic}]/u.test(t) ? ' class="e"' : ''}>${esc(t)}</button>`).join('')}</div>
      <div class="dt-ctl"><button type="button" class="mv" data-c="l">◀</button><button type="button" class="mv" data-c="r">▶</button>
        ${mine.length > 1 ? `<button type="button" class="sw" data-c="s">바꾸기<small>${fine ? 'Tab' : '다른 데구리'}</small></button>` : '<span class="gap"></span>'}
        <button type="button" class="jp" data-c="j">점프${fine ? '<small>스페이스</small>' : ''}</button></div>` : ''}
      <div class="dt-over"></div></div>`;
    const root = ctx.board.querySelector('.dt');
    const $ = (sel) => root.querySelector(sel);
    const cv = $('canvas'), g = cv.getContext('2d');
    const stageEl = $('.dt-stage');
    const nm = (p) => esc(names[p] || '?');

    // 그림 준비
    const SPR = names.map((_, i) => ({ smile: sprite(FACES[i % 6], 'smile'), wow: sprite(FACES[i % 6], 'wow'), mad: sprite(FACES[i % 6], 'mad') }));
    let sc = 1;
    function fit() {
      const r = stageEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const s = Math.min((r.width - 6) / W, (r.height - 6) / H);
      const cw = Math.floor(W * s), ch = Math.floor(H * s);
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
      sc = (cw * dpr) / W;
    }
    const ro = new ResizeObserver(fit);
    ro.observe(stageEl);

    // ---------- 판 상태 ----------
    let S = null, sk = '', def = null, stageStart = Date.now(), hintTimer = 0, restAt = 0;
    const chars = names.map(() => ({ x: 0, y: 0, px: 0, vx: 0, vy: 0, tx: 0, ty: 0, dir: 0, ground: false, on: null, seen: 0, mood: 'smile', face: 1 }));
    let boxes = [];
    let cur = 0;                          // mine 중 지금 움직이는 데구리
    const asked = { key: false, in: new Set() };
    const lastHeard = {};
    const bubbles = [];                   // { p, k, until }
    let out = [], nid = 0;
    const seenSt = {};
    const pressed = { l: false, r: false };
    let jumpAt = 0;
    let lastPayload = '', lastSent = 0;

    function resetStage() {
      def = stageDef(S.stage, n);
      chars.forEach((c, i) => {
        c.x = c.tx = c.px = def.spawn[i]; c.y = c.ty = G - CH - (def.spawnY || 0);
        c.vx = c.vy = 0; c.dir = 0; c.on = null; c.ground = false;
      });
      boxes = def.boxes.map((b) => ({ ...b, tx: b.x, px: b.x, x0: b.x }));
      asked.key = false; asked.in.clear();
      stageStart = Date.now();
      cur = 0;
      const h = $('.dt-hint');
      h.textContent = def.hint; h.classList.remove('off');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => h.classList.add('off'), 9000);
    }

    // 서버로 보내는 수는 하나씩 차례로 (동시에 보내면 엔진이 하나를 버려요)
    const queue = [];
    let sending = false;
    async function act(a) {
      queue.push(a);
      if (sending) return;
      sending = true;
      while (queue.length) { const x = queue.shift(); try { await ctx.send(x, { quiet: true }); } catch {} }
      sending = false;
    }

    // ---------- 물리 ----------
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const inDoor = (i) => !!(S && S.in[i]);
    function pressedSw(sw) {
      const z = { x: sw.x, y: (sw.y ?? G) - 4, w: sw.w, h: 6 };
      for (let i = 0; i < n; i++) if (!inDoor(i) && hit({ x: chars[i].x + 4, y: chars[i].y, w: CW - 8, h: CH }, z)) return true;
      return boxes.some((b) => hit(b, z));
    }
    const barOpen = (bi) => def.sws.some((sw) => sw.bar === bi && pressedSw(sw));
    // 막대는 발판을 밟으면 사라지고, 다리(inv)는 발판을 밟으면 생겨요
    const barSolid = (bi) => (def.bars[bi].inv ? barOpen(bi) : !barOpen(bi));
    const need = (b) => Math.min(n, b.need || n);
    function walls() {
      const r = def.solids.map(([x, y, w, h]) => ({ x, y, w, h, id: null }));
      def.bars.forEach((b, i) => { if (barSolid(i)) r.push({ ...b, id: null }); });
      return r;
    }
    // 상자를 dir 쪽으로 미는 데구리 수: 상자에 붙은 데구리 + 그 뒤에 줄줄이 붙은 데구리
    function pushers(b, dir) {
      const near = (c, edge) => Math.abs((dir > 0 ? c.x + CW : c.x) - edge) <= 8 && c.y + CH > b.y + 2 && c.y < b.y + b.h - 2;
      const got = new Set();
      let edges = [dir > 0 ? b.x : b.x + b.w], grew = true;
      while (grew) {
        grew = false;
        const next = [];
        for (let i = 0; i < n; i++) {
          if (got.has(i) || inDoor(i) || chars[i].dir !== dir) continue;
          const c = chars[i];
          if (edges.some((e) => near(c, e))) { got.add(i); next.push(dir > 0 ? c.x : c.x + CW); grew = true; }
        }
        edges = next;
      }
      return got.size;
    }
    // 상자에 줄줄이 붙어 있는 내 데구리들(방향은 안 따져요). 지금 움직이는 데구리가 밀면 이 데구리들도 같이 밀어요
    function chain(b, dir) {
      const got = new Set();
      let edges = [dir > 0 ? b.x : b.x + b.w], grew = true;
      while (grew) {
        grew = false;
        const next = [];
        for (const i of mine) {
          if (got.has(i) || inDoor(i)) continue;
          const c = chars[i];
          if (c.y + CH > b.y + 2 && c.y < b.y + b.h - 2 && edges.some((e) => Math.abs((dir > 0 ? c.x + CW : c.x) - e) <= 3)) { got.add(i); next.push(dir > 0 ? c.x : c.x + CW); grew = true; }
        }
        edges = next;
      }
      return got;
    }
    function stepBoxes(dt, auth) {
      boxes.forEach((b, bi) => {
        b.px = b.x;
        if (!auth) { b.x += (b.tx - b.x) * Math.min(1, dt * 12); if (Math.abs(b.tx - b.x) > 60) b.x = b.tx; return; }
        for (const dir of [1, -1]) {
          if (pushers(b, dir) < need(b)) continue;
          let nx = b.x + dir * (need(b) === 1 && n > 1 ? PUSH * 1.8 : PUSH) * dt; // 작은 상자는 더 빨리 밀려요
          const test = { ...b, x: nx };
          // 벽 · 다른 상자 · 앞에 서 있는 친구에 막혀요(이미 겹친 친구는 빼요)
          const ppl = [];
          for (let j = 0; j < n; j++) { const r = { x: chars[j].x, y: chars[j].y, w: CW, h: CH }; if (!inDoor(j) && !hit(b, r)) ppl.push(r); }
          for (const r of [...walls(), ...boxes.filter((o, oi) => oi !== bi), ...ppl]) {
            if (hit(test, r)) nx = dir > 0 ? Math.min(nx, r.x - b.w) : Math.max(nx, r.x + r.w);
          }
          b.x = Math.max(0, Math.min(W - b.w, nx));
          break;
        }
      });
    }
    function stepChar(i, dt, input) {
      const c = chars[i];
      c.px = c.x;
      const me_ = { x: c.x, y: c.y, w: CW, h: CH };
      const rects = walls();
      boxes.forEach((b, bi) => rects.push({ x: b.x, y: b.y, w: b.w, h: b.h, id: 'b' + bi }));
      for (let j = 0; j < n; j++) if (j !== i && !inDoor(j)) rects.push({ x: chars[j].x, y: chars[j].y, w: CW, h: CH, id: 'c' + j });
      // 이미 겹쳐 있는 것은 빠져나갈 수 있게 이번엔 무시해요(늦게 온 위치 때문에 겹칠 수 있어요)
      const solid = rects.filter((r) => !hit(me_, r));
      // 밟고 있는 것이 움직였으면 같이 움직여요
      let carry = 0;
      if (c.on) {
        if (c.on[0] === 'c') { const j = +c.on.slice(1), q = chars[j]; carry = mine.includes(j) ? q.x - q.px : q.stepDx || 0; }
        else if (c.on[0] === 'b') { const b = boxes[+c.on.slice(1)]; if (b) carry = b.x - b.px; }
      }
      c.dir = input.dir;
      c.vx = input.dir * MOVE;
      if (input.jump && c.ground) { c.vy = -JUMP; c.ground = false; jumpAt = 0; }
      c.vy = Math.min(c.vy + GRAV * dt, 900);
      // 옆으로
      const ox = c.x;
      c.x += c.vx * dt + carry;
      for (const r of solid) {
        if (!hit({ x: c.x, y: c.y, w: CW, h: CH }, r)) continue;
        if (ox + CW <= r.x + 0.5) c.x = r.x - CW;
        else if (ox >= r.x + r.w - 0.5) c.x = r.x + r.w;
      }
      c.x = Math.max(0, Math.min(W - CW, c.x));
      // 위아래로
      const oy = c.y;
      c.y += c.vy * dt;
      c.ground = false; c.on = null;
      for (const r of solid) {
        if (!hit({ x: c.x, y: c.y, w: CW, h: CH }, r)) continue;
        if (oy + CH <= r.y + 0.5) { c.y = r.y - CH; c.vy = 0; c.ground = true; c.on = r.id; }
        else if (oy >= r.y + r.h - 0.5) { c.y = r.y + r.h; c.vy = Math.max(0, c.vy); }
      }
      c.mood = !c.ground ? 'wow' : boxes.some((b) => pushers(b, c.dir) > 0 && c.dir) && c.dir ? 'mad' : 'smile';
      if (c.dir) c.face = c.dir;
      // 떨어졌어요
      if (c.y > H + 30) {
        c.x = def.spawn[i]; c.y = G - CH - 2; c.vy = 0;
        ctx.sound('bad');
        act({ t: 'f', p: i });
      }
      // 열쇠 · 문
      if (S.phase !== 'play') return;
      const box = { x: c.x, y: c.y, w: CW, h: CH };
      if (S.key < 0 && !asked.key && hit(box, { x: def.key.x - 10, y: def.key.y - 10, w: 20, h: 22 })) {
        asked.key = true; ctx.sound('flip'); act({ t: 'k', p: i });
      }
      const d = def.door;
      if (S.key >= 0 && !asked.in.has(i) && c.ground && c.x + CW / 2 > d.x + 4 && c.x + CW / 2 < d.x + d.w - 4 && c.y + CH > d.y + d.h - 6 && c.y < d.y + d.h) {
        asked.in.add(i); ctx.sound('good');
        act({ t: 'in', p: i, ms: Date.now() - stageStart });
      }
    }

    // 상자를 맡는 폰: 사람 중 가장 앞 번호(3초 넘게 소식이 없으면 그다음 사람)
    function authority() {
      if (!ctx.chat) return me;
      const now = Date.now();
      for (let i = 0; i < n; i++) {
        if (ctx.isBot(i)) continue;
        if (i === me || now - (lastHeard[i] || 0) < 3000) return i;
      }
      return me;
    }

    // ---------- 입력 ----------
    const ctrl = () => mine.filter((i) => !inDoor(i));
    function curChar() { const c = ctrl(); if (!c.length) return -1; if (cur >= c.length) cur = 0; return c[cur]; }
    function switchChar() { const c = ctrl(); if (c.length > 1) { cur = (cur + 1) % c.length; ctx.sound('tap'); } }
    function setBtn(c, on) { const b = root.querySelector(`[data-c="${c}"]`); if (b) b.classList.toggle('dn', on); }
    root.querySelectorAll('[data-c]').forEach((b) => {
      const c = b.dataset.c;
      const down = (e) => {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch {}
        if (c === 'l' || c === 'r') pressed[c] = true;
        if (c === 'j') jumpAt = Date.now();
        if (c === 's') switchChar();
        b.classList.add('dn');
      };
      const up = (e) => { if (c === 'l' || c === 'r') pressed[c] = false; b.classList.remove('dn'); if (e) e.preventDefault(); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', () => up());
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', Tab: 's' };
    const visible = () => ctx.board.isConnected && !ctx.board.closest('[hidden]');
    const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    const onDown = (e) => {
      const c = KEYS[e.code];
      if (!c || me < 0 || !S || typing(e) || !visible()) return;
      e.preventDefault();
      if (S.phase === 'clear') {
        if (c === 'j' && !e.repeat && !S.ready[me] && Date.now() - restAt > 800) ready();
        return;
      }
      if (c === 'l' || c === 'r') { pressed[c] = true; setBtn(c, true); }
      if (c === 'j' && !e.repeat) { jumpAt = Date.now(); setBtn('j', true); }
      if (c === 's' && !e.repeat) switchChar();
    };
    const onUp = (e) => {
      const c = KEYS[e.code];
      if (!c) return;
      if (c === 'l' || c === 'r') { pressed[c] = false; setBtn(c, false); }
      if (c === 'j') setBtn('j', false);
    };
    const onBlur = () => { pressed.l = pressed.r = false; };
    document.addEventListener('keydown', onDown);
    document.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);

    let resetAsk = 0;
    root.addEventListener('click', (e) => {
      const kb = e.target.closest('[data-k]');
      if (kb && S) { say(+kb.dataset.k); return; }
      const a = e.target.closest('[data-a]');
      if (!a || !S || me < 0) return;
      if (a.dataset.a === 'ready') ready();
      if (a.dataset.a === 'reset' && S.phase === 'play') {
        if (Date.now() - resetAsk < 2500) { resetAsk = 0; act({ t: 'x' }); }
        else { resetAsk = Date.now(); ctx.toast('한 번 더 누르면 이 단계를 처음부터 해요'); }
      }
    });
    function ready() {
      if (S.phase !== 'clear' || S.ready[me]) return;
      const b = $('[data-a="ready"]'); if (b) b.disabled = true;
      act({ t: 'r' });
    }

    // ---------- 말풍선 스티커 ----------
    function say(k) {
      const c = curChar() >= 0 ? curChar() : me;
      bubbles.push({ p: c, k, until: Date.now() + 2200 });
      const now = Date.now();
      out = out.filter((o) => now - o.at < 1500).slice(-6);
      out.push({ at: now, v: [++nid, k, c] });
      lastPayload = '';
    }

    // ---------- 주고받기 ----------
    function payload(auth) {
      const d = { sk, c: mine.map((i) => [i, Math.round(chars[i].x * 10), Math.round(chars[i].y * 10), chars[i].dir]) };
      if (auth && boxes.length) d.b = boxes.map((b) => Math.round(b.x * 10));
      const now = Date.now();
      out = out.filter((o) => now - o.at < 1500);
      if (out.length) d.st = out.map((o) => o.v);
      return d;
    }
    function received(p, d) {
      if (!Number.isInteger(p) || p < 0 || p >= n || p === me || !d || typeof d !== 'object') return;
      lastHeard[p] = Date.now();
      if (d.sk !== sk) return;
      if (Array.isArray(d.c)) {
        for (const v of d.c) {
          if (!Array.isArray(v) || v.length !== 4 || !v.every(Number.isFinite)) continue;
          const [i, x, y, dir] = v;
          if (!Number.isInteger(i) || i < 0 || i >= n || mine.includes(i)) continue;
          const c = chars[i];
          c.tx = Math.max(0, Math.min(W - CW, x / 10)); c.ty = Math.max(-200, Math.min(H + 100, y / 10));
          c.dir = Math.sign(dir); if (c.dir) c.face = c.dir;
          c.seen = Date.now();
        }
      }
      if (Array.isArray(d.b) && authority() !== me) d.b.forEach((x, bi) => { if (boxes[bi] && Number.isFinite(x)) boxes[bi].tx = Math.max(0, Math.min(W - boxes[bi].w, x / 10)); });
      if (Array.isArray(d.st)) {
        const fresh = d.st.filter((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isInteger) && v[0] > (seenSt[p] || 0) && v[1] >= 0 && v[1] < STK.length && v[2] >= 0 && v[2] < n);
        if (fresh.length) {
          seenSt[p] = Math.max(...fresh.map((v) => v[0]));
          fresh.forEach((v) => bubbles.push({ p: v[2], k: v[1], until: Date.now() + 2200 }));
          ctx.sound('tap');
        }
      }
    }

    // ---------- 한 프레임 ----------
    let raf = 0, last = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!S || !def) return;
      const auth = authority() === me;
      // 작게 나눠서 계산해요(빠르게 움직여도 벽을 뚫지 않게)
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      // 친구 데구리: 받은 위치로 부드럽게. 위에 탄 데구리는 한 번에 stepDx씩 같이 움직여요
      for (let i = 0; i < n; i++) {
        if (mine.includes(i)) continue;
        const c = chars[i], ox = c.x;
        if (Math.hypot(c.tx - c.x, c.ty - c.y) > 70) { c.x = c.tx; c.y = c.ty; }
        else { const f = Math.min(1, dt * 14); c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f; }
        c.px = ox;
        c.stepDx = Math.abs(c.x - ox) > 30 ? 0 : (c.x - ox) / steps;
        c.mood = Math.abs(c.ty - c.y) > 2 ? 'wow' : 'smile';
      }
      dt /= steps;
      const playing = S.phase === 'play';
      const cc = curChar();
      const d0 = playing && cc >= 0 ? (pressed.r ? 1 : 0) - (pressed.l ? 1 : 0) : 0;
      const helpers = new Set();
      if (d0) for (const b of boxes) { const ch = chain(b, d0); if (ch.has(cc)) ch.forEach((i) => helpers.add(i)); }
      for (let s = 0; s < steps; s++) {
        stepBoxes(dt, auth);
        for (const i of mine) {
          if (inDoor(i)) continue;
          const isCur = i === cc && playing;
          const dir = isCur || helpers.has(i) ? d0 : 0;
          const jump = isCur && jumpAt && Date.now() - jumpAt < 130;
          stepChar(i, dt, { dir, jump });
        }
      }
      // 보내기: 바뀌었을 때만, 아니면 1.5초마다 한 번
      if (ctx.chat && me >= 0) {
        const d = payload(auth), str = JSON.stringify(d), t = Date.now();
        if (str !== lastPayload || t - lastSent > 1500) { lastPayload = str; lastSent = t; ctx.peek(d, SEND_MS); }
      }
      draw();
      drawTime();
    }
    raf = requestAnimationFrame(frame);

    // ---------- 그리기 ----------
    function block(x, y, w, h, top, side) {
      g.fillStyle = '#2f3e66'; g.fillRect(x, y, w, h);
      g.fillStyle = side; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
      g.fillStyle = top; g.fillRect(x + 1.5, y + 1.5, w - 3, Math.min(5, h - 3));
    }
    function draw() {
      g.setTransform(sc, 0, 0, sc, 0, 0);
      g.imageSmoothingEnabled = false;
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#bfe6ff'); sky.addColorStop(0.75, '#e8f7ff');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // 구름
      g.fillStyle = '#ffffff';
      [[40, 130], [230, 100], [300, 200]].forEach(([x, y]) => { g.fillRect(x, y, 34, 10); g.fillRect(x + 8, y - 8, 18, 8); });
      // 땅과 블록
      for (const [x, y, w, h] of def.solids) {
        if (y + h >= H) {
          g.fillStyle = '#2f3e66'; g.fillRect(x, y, w, h);
          g.fillStyle = '#c9926b'; g.fillRect(x + 1.5, y + 8, w - 3, h - 8);
          g.fillStyle = '#8fd16a'; g.fillRect(x + 1.5, y + 1.5, w - 3, 7);
          g.fillStyle = '#b67f58';
          for (let bx = x + 10; bx < x + w - 6; bx += 20) g.fillRect(bx, y + 16, 8, 4);
        } else block(x, y, w, h, '#fff3b0', '#ffd15c');
      }
      // 발판
      def.sws.forEach((sw) => {
        const on = pressedSw(sw), sy = sw.y ?? G;
        g.fillStyle = '#2f3e66'; g.fillRect(sw.x, sy - (on ? 3 : 7), sw.w, on ? 3 : 7);
        g.fillStyle = on ? '#3cbf7a' : '#ff7a59'; g.fillRect(sw.x + 1.5, sy - (on ? 3 : 7) + 1.5, sw.w - 3, on ? 1.5 : 4);
      });
      // 막대
      def.bars.forEach((b, i) => {
        if (b.inv) {
          if (!barSolid(i)) { g.strokeStyle = '#8a5a3c88'; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.setLineDash([]); return; }
          g.fillStyle = '#2f3e66'; g.fillRect(b.x, b.y, b.w, b.h);
          for (let x = b.x; x < b.x + b.w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#d9a066' : '#c48a52'; g.fillRect(x + 1, b.y + 1.5, Math.min(15, b.x + b.w - x - 2), b.h - 3); }
          return;
        }
        if (barOpen(i)) { g.strokeStyle = '#ff9a6b88'; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.setLineDash([]); return; }
        g.fillStyle = '#2f3e66'; g.fillRect(b.x, b.y, b.w, b.h);
        for (let y = b.y; y < b.y + b.h; y += 12) { g.fillStyle = (y / 12) % 2 ? '#ffb38f' : '#ff9a6b'; g.fillRect(b.x + 1.5, y, b.w - 3, 12); }
      });
      // 문
      const d = def.door, open = S.key >= 0;
      g.fillStyle = '#2f3e66'; g.fillRect(d.x, d.y, d.w, d.h);
      g.fillStyle = open ? '#3b4a78' : '#c9926b'; g.fillRect(d.x + 1.5, d.y + 1.5, d.w - 3, d.h - 1.5);
      if (!open) {
        g.fillStyle = '#2f3e66'; g.fillRect(d.x + d.w - 9, d.y + 24, 4, 4);
        g.fillStyle = '#ffd15c'; g.fillRect(d.x + 9, d.y + 16, 12, 10); g.strokeStyle = '#2f3e66'; g.lineWidth = 1.5; g.strokeRect(d.x + 9, d.y + 16, 12, 10);
        g.beginPath(); g.arc(d.x + 15, d.y + 16, 4, Math.PI, 0); g.stroke();
      } else {
        const inN = S.in.filter(Boolean).length;
        g.fillStyle = '#fff'; g.font = '700 9px Galmuri11, monospace'; g.textAlign = 'center';
        g.fillText(`${inN}/${n}`, d.x + d.w / 2, d.y + 28);
      }
      // 상자
      boxes.forEach((b) => {
        block(b.x, b.y, b.w, b.h, '#d9c6ff', '#b892ff');
        const pr = Math.min(need(b), Math.max(pushers(b, 1), pushers(b, -1))), lb = `${pr}/${need(b)}`;
        g.fillStyle = '#fff'; g.font = '700 14px Galmuri11, monospace'; g.textAlign = 'center';
        g.strokeStyle = '#2f3e66'; g.lineWidth = 3; g.strokeText(lb, b.x + b.w / 2, b.y + b.h / 2 + 5);
        g.fillText(lb, b.x + b.w / 2, b.y + b.h / 2 + 5);
      });
      // 열쇠
      const t = Date.now();
      if (S.key < 0) drawKey(def.key.x, def.key.y + Math.sin(t / 300) * 3, 1);
      // 데구리
      const cc = curChar();
      const order = names.map((_, i) => i).filter((i) => i !== cc).concat(cc >= 0 ? [cc] : []);
      for (const i of order) {
        if (inDoor(i)) continue;
        const c = chars[i];
        g.drawImage(SPR[i][c.mood] || SPR[i].smile, Math.round(c.x), Math.round(c.y), CW, CH);
        if (S.key === i) drawKey(c.x + CW / 2, c.y - 20, 0.7);
        // 이름표
        g.font = '700 8px Galmuri11, monospace'; g.textAlign = 'center';
        const label = String(names[i]).replace(/^데구리 /, '데구리').slice(0, 4) + (mine.length > 1 && i === cc ? ' ▼' : '');
        const lw = g.measureText(label).width + 6, lx = c.x + CW / 2, ly = c.y - (S.key === i ? 30 : 6);
        g.fillStyle = i === cc && mine.length > 1 ? '#ff7a59' : '#ffffffdd'; g.fillRect(lx - lw / 2, ly - 9, lw, 11);
        g.fillStyle = i === cc && mine.length > 1 ? '#fff' : '#2f3e66'; g.fillText(label, lx, ly);
      }
      // 말풍선
      for (let j = bubbles.length - 1; j >= 0; j--) if (bubbles[j].until < t) bubbles.splice(j, 1);
      const shown = new Set();
      for (let j = bubbles.length - 1; j >= 0; j--) {
        const b = bubbles[j];
        if (shown.has(b.p) || inDoor(b.p)) continue;
        shown.add(b.p);
        const c = chars[b.p], txt = STK[b.k];
        g.font = '700 11px -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.textAlign = 'center';
        const w = g.measureText(txt).width + 12, x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, c.x + CW / 2)), y = c.y - (S.key === b.p ? 44 : 22);
        g.fillStyle = '#2f3e66'; g.fillRect(x - w / 2 - 1.5, y - 15.5, w + 3, 19);
        g.fillStyle = '#fff'; g.fillRect(x - w / 2, y - 14, w, 16);
        g.fillRect(c.x + CW / 2 - 2, y + 2, 4, 3);
        g.fillStyle = '#2f3e66'; g.fillText(txt, x, y - 2);
      }
    }
    function drawKey(x, y, s) {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = '#2f3e66';
      g.fillRect(-9, -7, 10, 10); g.fillRect(0, -4, 11, 4); g.fillRect(6, 0, 3, 5); g.fillRect(9, 0, 2, 3);
      g.fillStyle = '#ffd84d';
      g.fillRect(-7.5, -5.5, 7, 7); g.fillRect(1, -3, 9, 1.5); g.fillRect(7, 0, 1.5, 3.5);
      g.fillStyle = '#bfe6ff'; g.fillRect(-5.5, -3.5, 3, 3);
      g.restore();
    }

    // ---------- 머리 줄 · 쉬는 화면 ----------
    let lastTimeText = '';
    function drawTime() {
      const el = $('.dt-stat .tm');
      if (!el) return;
      const txt = S.phase === 'play' ? fmt((Date.now() - stageStart) / 1000) : S.times.length ? fmt(S.times[S.times.length - 1] / 1000) : '';
      if (txt !== lastTimeText) { el.textContent = txt; lastTimeText = txt; }
    }
    function drawStat() {
      const inN = S.in.filter(Boolean).length;
      $('.dt-stat').innerHTML = `<span class="lv">${S.stage + 1}/${MAX}<small>${def.name}</small></span>
        <div class="r"><span>${S.key >= 0 ? `🔑 ${S.key === me ? '내가' : nm(S.key)}` : '🔑 아직'}</span><span>🚪 ${inN}/${n}</span><span class="tm"></span>${me >= 0 ? '<button type="button" data-a="reset" title="이 단계 처음부터">↺</button>' : ''}</div>`;
      lastTimeText = '';
    }
    function drawOver() {
      const o = $('.dt-over');
      if (S.phase !== 'clear') { o.innerHTML = ''; return; }
      const sec = S.times[S.times.length - 1] / 1000;
      const most = S.falls.reduce((m, v, i) => (v > S.falls[m] ? i : m), 0);
      const fallTxt = S.falls[most] > 0 ? `${nm(most)} ${S.falls[most]}번 ㅋㅋ` : '아무도 안 떨어졌어요!';
      o.innerHTML = `<div class="dt-dim"></div><div class="pb dt-pop"><h2>${S.stage + 1}단계 깼다!</h2>
        <div class="dt-rows"><div><span>걸린 시간</span><span>${fmt(sec)}</span></div><div><span>제일 많이 떨어진 사람</span><span>${fallTxt}</span></div><div><span>열쇠 먹은 사람</span><span>${S.keyBy >= 0 ? nm(S.keyBy) : '-'}</span></div></div>
        ${me >= 0 ? `<button class="dt-go" type="button" data-a="ready"${S.ready[me] ? ' disabled' : ''}>${S.ready[me] ? '친구들을 기다려요…' : `${S.stage + 2}단계로${fine ? ' (스페이스)' : ''}`}</button>` : ''}
        <div class="dt-ready">${names.map((x, i) => `<span><i class="${S.ready[i] ? 'on' : ''}"></i>${esc(x)}</span>`).join('')}</div></div>`;
    }

    // 점검용(?test): 데구리 위치를 직접 바꿔 볼 수 있어요
    if (/[?&]test(&|=|$)/.test(location.search)) window.__dt = { chars, mine, get boxes() { return boxes; }, get def() { return def; }, setCur(v) { cur = v; } };

    return {
      draw(s) {
        const prev = S;
        S = s;
        const nk = s.stage + ':' + s.rs;
        if (nk !== sk) { sk = nk; resetStage(); fit(); }
        // 내가 보낸 문 들어가기가 안 받아졌으면 다시 할 수 있게
        for (const i of [...asked.in]) if (!s.in[i] && s.key < 0) asked.in.delete(i);
        if (s.key < 0 && prev && prev.key >= 0) asked.key = false;
        if (s.phase === 'clear' && (!prev || prev.phase !== 'clear')) { restAt = Date.now(); ctx.sound('good'); }
        if (prev && s.key >= 0 && prev.key < 0 && !mine.includes(s.key)) ctx.sound('flip');
        drawStat(); drawOver();
      },
      peek: received,
      dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(hintTimer);
        document.removeEventListener('keydown', onDown); document.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur);
      },
    };
  },
};
