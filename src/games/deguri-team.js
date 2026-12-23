// 데구리 원정대: 2~4명이 같이 움직이는 협동 액션 퍼즐이에요.
// 서로 머리를 밟고 올라가고, 같이 상자를 밀고, 발판을 밟고, 열쇠를 꿀꺽했다가 퉤 뱉어서 넘겨주고,
// 줄로 이어진 채 움직이고, 숫자만큼 올라타야 움직이는 발판을 타고, 마지막엔 다 같이 보스를 물리쳐요.
//
// 두 가지를 나눠서 다뤄요.
// - 서버에 저장하는 것(규칙, 순수 함수): 몇 단계인지, 열쇠를 누가 가졌는지(뱉었으면 어디서 어떻게 날아갔는지),
//   문이 열렸는지, 누가 문에 들어갔는지, 떨어진 횟수, 보스 체력, 준비.
// - 저장하지 않고 실시간으로만 주고받는 것(ctx.peek): 캐릭터 위치, 상자 위치, 씨앗. 각자 자기 캐릭터는 자기 폰이 움직이고,
//   친구 캐릭터는 받은 위치를 부드럽게 따라가요. 상자는 사람 중 가장 앞 번호 폰이 맡아서 움직여요.
//   숫자 발판과 보스는 각 폰이 보이는 대로 계산해요(조금 달라도 괜찮아요).
// 연습(데구리들이랑)과 방의 데구리 자리: 그 기기 사람이 '바꾸기'로 데구리들을 번갈아 움직여요.

const W = 360, H = 500, G = 460;     // 무대 크기와 땅 높이(위에서부터)
const CW = 24, CH = 24;              // 데구리 크기
const GRAV = 1500, JUMP = 430, MOVE = 115, PUSH = 42;
const KG = 900;                      // 열쇠가 떨어지는 힘
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 색과 같아요
const SEND_MS = 150;                 // 위치를 보내는 간격

// ---------- 단계 모양 ----------
// k: 밟고 올라갈 수 있는 친구 수(2명이면 1, 3명 이상이면 2). T는 탑으로, L은 상자+탑으로 닿는 높이예요
// 열쇠는 먹은 사람이 문에 닿아야 문이 열려요. 그물은 열쇠를 가진 사람만 못 지나가요(열쇠는 지나가요)
// 숫자 발판(lifts): need명 이상 올라타면 (dx, dy)만큼 움직여요. stay면 끝까지 가서 안 돌아와요
const STAGES = [
  ({ T, floor, door, sp }) => ({
    name: '탑 쌓기', hint: '열쇠가 높아요! 친구 머리를 밟고 올라가요. 열쇠를 먹은 사람이 문에 닿아야 문이 열려요',
    solids: [...floor, [250, G - T, 110, T]], key: { x: 305, y: G - T - 22 }, door: door(14, G), spawn: sp(56),
  }),
  ({ n, floor, door, sp }) => ({
    name: '같이 밀기', hint: `보라 상자는 ${n}명이 같이 밀어야 움직여요. 벽에 붙이고 밟고 올라가요`,
    solids: [...floor, [252, G - 100, 108, 100]], key: { x: 278, y: G - 122 }, door: door(318, G - 100), spawn: sp(4),
    boxes: [{ x: 6 + n * 26 + 4, y: G - 48, w: 72, h: 48 }],
  }),
  ({ door, sp }) => ({
    name: '다리 놓기', hint: '발판을 밟고 있는 동안만 다리가 생겨요. 건너간 친구가 반대쪽 발판을 밟아 줘요',
    solids: [[0, G, 120, H - G], [240, G, 120, H - G]], key: { x: 184, y: G - 52 }, door: door(326, G), spawn: sp(4),
    bars: [{ x: 120, y: G, w: 120, h: 12, inv: true }], sws: [{ x: 60, w: 40, bar: 0 }, { x: 260, w: 40, bar: 0 }],
  }),
  ({ floor, door, sp }) => ({
    name: '계단 만들기', hint: '상자 두 개로 계단을 만들어요. 어느 상자부터 밀지 잘 생각해요!',
    solids: [...floor, [300, G - 130, 60, 130]], key: { x: 312, y: G - 152 }, door: door(326, G - 130), spawn: sp(74),
    boxes: [{ x: 30, y: G - 40, w: 40, h: 40, need: 1 }, { x: 180, y: G - 80, w: 60, h: 80 }],
  }),
  ({ L, floor, door, sp, full }) => ({
    name: '대원정', hint: '상자 · 탑 · 꼭대기 발판 · 막대를 다 써서 왼쪽 문으로 가요',
    solids: [...floor, [310, G - L, 50, L]], key: { x: 335, y: G - L - 22 }, door: door(6, G), spawn: sp(108),
    boxes: [{ x: 214, y: G - 48, w: 48, h: 48 }],
    bars: [full(90)], sws: [{ x: 318, y: G - L, w: 36, bar: 0 }, { x: 46, w: 36, bar: 0 }],
  }),
  // ---- 6단계부터: 꿀꺽 · 퉤, 줄, 숫자 발판 ----
  ({ floor, door, sp, net }) => ({
    name: '열쇠 그물', hint: '열쇠를 가지면 그물을 못 지나가요. 퉤(↓)로 그물 너머 친구에게 뱉어 줘요',
    solids: floor, key: { x: 310, y: G - 22 }, door: door(20, G), spawn: sp(40), nets: [net(200)],
  }),
  ({ n, floor, door, sp }) => ({
    name: '숫자 발판', hint: `발판에 적힌 수(${n}명)만큼 올라타야 올라가요. 열쇠 챙기는 거 잊지 마요!`,
    solids: [...floor, [236, G - 170, 124, 14]], key: { x: 40, y: G - 22 }, door: door(320, G - 170), spawn: sp(4),
    lifts: [{ x: 130, y: G - 12, w: 100, need: n, dx: 0, dy: -158, stay: true }],
  }),
  ({ T, door, sp }) => ({
    name: '줄 연결', hint: '모두 줄로 이어졌어요! 멀어지면 끌려가고, 떨어지면 줄에 매달려요',
    solids: [[0, G, 110, H - G], [150, G, 60, H - G], [250, G, 110, H - G], [300, G - T, 60, T]],
    key: { x: 330, y: G - T - 22 }, door: door(256, G), spawn: sp(4), rope: 64,
  }),
  ({ floor, door, sp, net }) => ({
    name: '패스 패스', hint: '그물이 두 개! 열쇠를 퉤, 퉤 넘겨서 왼쪽 문까지 가져가요',
    solids: [...floor, [132, G - 40, 108, 40]], key: { x: 320, y: G - 22 }, door: door(14, G), spawn: sp(140),
    nets: [net(120), net(240)],
  }),
  ({ n, door, sp }) => ({
    name: '같이 타요', hint: `${n}명이 다 타야 발판이 건너가요. 한 명이라도 내리면 멈춰요!`,
    solids: [[0, G, 90, H - G], [282, G, 78, H - G]], key: { x: 40, y: G - 22 }, door: door(326, G), spawn: sp(4),
    lifts: [{ x: 92, y: G, w: 80, need: n, dx: 108, dy: 0, stay: true }],
  }),
  ({ floor, door, sp, net }) => ({
    name: '높이 퉤', hint: '열쇠를 들고는 높은 곳에 못 올라가요. 점프하면서 퉤 하면 높이 날아가요!',
    solids: [...floor, [220, G - 96, 140, 96]], key: { x: 40, y: G - 22 }, door: door(320, G - 96), spawn: sp(4),
    nets: [net(220, 0, G - 96)], boxes: [{ x: 110, y: G - 40, w: 40, h: 40, need: 1 }],
  }),
  ({ T, floor, door, sp, net }) => ({
    name: '그물 탑', hint: '탑을 쌓아 열쇠를 먹고, 높은 데서 그물 너머로 멀리 퉤!',
    solids: [...floor, [300, G - T, 60, T]], key: { x: 330, y: G - T - 22 }, door: door(20, G), spawn: sp(196),
    nets: [net(180)],
  }),
  ({ door, sp }) => {
    const GY = 340;
    return {
      name: '매달리기', hint: '열쇠가 우물 속에! 친구가 줄을 잡아 주는 동안 매달려서 먹고, 끌어올려 줘요',
      solids: [[0, GY, 150, H - GY], [200, GY, 160, H - GY]], key: { x: 175, y: GY + 40 }, door: door(320, GY),
      spawn: sp(4), spawnY: G - GY, rope: 70,
    };
  },
  ({ n, door, sp }) => ({
    name: '숫자 계단', hint: '1 → 2 → 다 같이! 숫자 발판을 갈아타며 올라가요. 내려와서 도와줘도 돼요',
    solids: [[0, G, W, H - G], [250, G - 192, 110, 12]], key: { x: 300, y: G - 22 }, door: door(320, G - 192), spawn: sp(250),
    lifts: [
      { x: 40, y: G - 12, w: 60, need: 1, dx: 0, dy: -60 },
      { x: 110, y: G - 72, w: 60, need: Math.min(2, n), dx: 0, dy: -60 },
      { x: 180, y: G - 132, w: 60, need: n, dx: 0, dy: -60, stay: true },
    ],
  }),
  ({ door, sp, net }) => ({
    name: '그물 다리', hint: '다리 위에 그물이! 다리를 놓아 주고, 열쇠는 그물 너머 건너편으로 멀리 퉤',
    solids: [[0, G, 120, H - G], [240, G, 120, H - G]], key: { x: 30, y: G - 60 }, door: door(326, G), spawn: sp(4),
    bars: [{ x: 120, y: G, w: 120, h: 12, inv: true }], sws: [{ x: 60, w: 40, bar: 0 }, { x: 270, w: 40, bar: 0 }],
    nets: [net(174)],
  }),
  ({ n, door, sp }) => ({
    name: '같이 올라가', hint: `줄로 이어진 채 ${n}명이 다 타야 올라가요. 안 탄 친구는 줄에 매달려요!`,
    solids: [[0, G, 120, H - G], [250, G, 110, H - G], [250, G - 180, 110, 12]], key: { x: 300, y: G - 22 },
    door: door(320, G - 180), spawn: sp(4), rope: 70,
    lifts: [{ x: 125, y: G, w: 120, need: n, dx: 0, dy: -180, stay: true }],
  }),
  ({ T, floor, door, sp }) => ({
    name: '끌어올리기', hint: '마지막 한 명은 혼자 못 올라가요. 위에서 줄을 당겨(멀어지면) 끌어올려요!',
    solids: [...floor, [150, G - T, 210, T], [270, G - 2 * T, 90, T]], key: { x: 296, y: G - 2 * T - 22 },
    door: door(326, G - 2 * T), spawn: sp(10), rope: 60,
  }),
  ({ n, floor, door, sp, net }) => {
    const a = Math.ceil(n / 2), b = Math.max(1, n - a);
    return {
      name: '숫자 나누기', hint: `왼쪽 ${a} · 오른쪽 ${b}! 나눠 타고 올라가서, 열쇠는 그물 너머로 퉤`,
      solids: [...floor, [130, G - 200, 150, 12]], key: { x: 50, y: G - 228 }, door: door(140, G - 200), spawn: sp(130),
      nets: [net(92)],
      lifts: [{ x: 20, y: G - 12, w: 60, need: a, dx: 0, dy: -188 }, { x: 290, y: G - 12, w: 60, need: b, dx: 0, dy: -188 }],
    };
  },
  ({ door, sp, net }) => ({
    name: '줄줄이 패스', hint: '줄에 묶인 채 구멍을 건너요. 열쇠는 그물 너머 친구에게 퉤!',
    solids: [[0, G, 140, H - G], [180, G, 180, H - G]], key: { x: 40, y: G - 22 }, door: door(326, G), spawn: sp(4),
    nets: [net(240)], rope: 70,
  }),
  ({ n, floor, sp }) => ({
    name: '보스전', hint: '마지막! 퉤(↓)로 씨앗을 쏴서 로봇을 물리쳐요. 빨간 총알은 피해요!',
    solids: [...floor, [30, G - 110, 70, 12], [130, G - 200, 70, 12], [30, G - 290, 70, 12]],
    spawn: sp(20), boss: { hp: 8 + 4 * n },
  }),
];
const MAX = STAGES.length;

function stageDef(i, n) {
  const k = Math.min(n, 3) - 1;
  const c = {
    n, k, T: k === 2 ? 100 : 76, L: k === 2 ? 150 : 128, floor: [[0, G, W, H - G]],
    door: (x, y) => ({ x, y: y - 48, w: 30, h: 48 }),
    sp: (x0) => Array.from({ length: n }, (_, j) => x0 + j * 26),
    full: (x) => ({ x, y: 0, w: 14, h: G }),
    net: (x, y = 0, h = G) => ({ x, y, w: 12, h }),
  };
  const d = STAGES[Math.max(0, Math.min(MAX - 1, i))](c);
  const def = { boxes: [], bars: [], sws: [], nets: [], lifts: [], rope: 0, spawnY: 0, boss: null, key: null, door: null, ...d };
  def.lifts = def.lifts.map((l) => ({ h: 12, sp: 45, stay: false, ...l }));
  return def;
}

// ---------- 규칙 (순수 함수) ----------
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 열쇠를 처음 자리로(공중에 떠 있어요)
function homeKey(t) {
  const d = stageDef(t.stage, t.n);
  t.key = -1; t.kf = true; t.kvx = 0; t.kvy = 0;
  t.kx = d.key ? d.key.x : 0; t.ky = d.key ? d.key.y : 0;
  t.ks = (t.ks || 0) + 1;
}
function fresh(t) {
  homeKey(t);
  t.keyBy = -1; t.open = false;
  t.in = Array(t.n).fill(false); t.ready = Array(t.n).fill(false); t.phase = 'play';
  const d = stageDef(t.stage, t.n);
  t.hp = t.hpMax = d.boss ? d.boss.hp : 0;
}
const okP = (s, p) => Number.isInteger(p) && p >= 0 && p < s.n;
function cleared(t, ms) {
  t.times.push(Number.isFinite(ms) ? clamp(Math.round(ms), 1000, 3600000) : 60000);
  t.phase = t.stage + 1 >= t.max ? 'over' : 'clear';
  t.ready = Array(t.n).fill(false);
}

// ---------- 그림 ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOODS = {
  smile: ['kwwkwwwwkwwk', 'kwwwkkkkwwwk'],
  wow: ['kwwwwkkwwwwk', 'kwwwwkkwwwwk'],
  mad: ['kwwkkkkkkwwk', 'kwwwwwwwwwwk'],
  puff: ['kwwwwwwwwwwk', 'kwwwwkkwwwwk'],
};
function sprite(color, mood) {
  const f = MOODS[mood];
  const rows = ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwwwwwwwk', f[0], f[1], 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', '.kkkkkkkkkk.', '..kpk..kpk..', '..kkk..kkk..'];
  const c = document.createElement('canvas');
  c.width = 12; c.height = 12;
  const g = c.getContext('2d');
  const col = { k: '#2f3e66', w: color, p: '#2f3e66' };
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } }));
  g.fillStyle = '#ffffff66'; g.fillRect(2, 1, 3, 1);
  // 꿀꺽한 얼굴: 볼이 빵빵해요
  if (mood === 'puff') { g.fillStyle = '#ffffffaa'; g.fillRect(1, 5, 2, 2); g.fillRect(9, 5, 2, 2); }
  return c;
}
// 머리 위에 띄우는 말 (앞쪽은 글자, 뒤쪽은 그림)
const STK = ['올라타!', '내려!', '나 밟아', '여기!', '기다려', '퉤 해줘', '같이 밀어!', '발판!', '당겨!', '쫌!', 'ㄱㄱㄱ', 'ㅋㅋㅋ', '미안', '나이스', '🤬', '😭', '👍', '❤️'];

const CSS = `
#scorebar{display:none !important}
.dt{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;position:relative;margin-top:6px;user-select:none;-webkit-user-select:none}
.dt-stat{display:flex;align-items:center;gap:8px;padding:6px 10px;flex:none;font:700 13px var(--font)}
.dt-stat .lv{white-space:nowrap}
.dt-stat .lv small{font-weight:400;color:var(--soft);font-size:11px;margin-left:4px}
.dt-stat .r{margin-left:auto;display:flex;gap:10px;align-items:center;white-space:nowrap}
.dt-stat .tm{color:var(--accent);min-width:38px;text-align:right}
.dt-stat button{font:700 13px var(--font);padding:2px 8px;border-radius:8px;background:#f1f4fa;color:var(--ink)}
.dt-stat .hpb{display:flex;align-items:center;gap:5px;width:140px}
.dt-stat .hpb i{flex:1;height:10px;background:#eef1f7;box-shadow:0 0 0 2px var(--ink);position:relative;overflow:hidden}
.dt-stat .hpb i b{position:absolute;left:0;top:0;bottom:0;background:#ff6f91;transition:width .2s}
.dt-stage{flex:1;min-height:200px;position:relative;display:flex;align-items:center;justify-content:center}
.dt-cv{position:relative;flex:none}
.dt-stage canvas{display:block;box-shadow:0 0 0 3px var(--ink);image-rendering:pixelated;touch-action:none}
.dt-hint{position:absolute;left:10px;right:10px;top:10px;text-align:center;font:700 11px/1.4 var(--font);padding:5px 8px;background:#fffbe6e6;box-shadow:0 0 0 2px var(--ink);pointer-events:none;transition:opacity .5s}
.dt-hint.off{opacity:0}
.dt-tray{display:flex;gap:6px;padding:6px 8px;overflow-x:auto;scrollbar-width:none;flex:none;align-items:center}
.dt-tray::-webkit-scrollbar{display:none}
.dt-tray button{flex:none;height:32px;padding:0 9px;border-radius:9px;background:#f1f4fa;font:900 13px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:var(--ink)}
.dt-tray button.e{font:20px/1 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;padding:0 6px}
.dt-tray button.sw{background:#fff1a8;box-shadow:0 0 0 2px var(--ink) inset}
.dt-tray button.sw.dn{background:#ffe066}
.dt-tray .lb{flex:none;font:700 11px var(--font);color:var(--soft)}
.dt-ctl{display:flex;gap:10px;align-items:stretch;flex:none;padding:0 2px 6px}
.dt-ctl button{height:78px;border-radius:14px;background:#fff;color:var(--ink);font:700 26px var(--font);box-shadow:0 0 0 3px var(--ink) inset,0 5px 0 var(--ink);touch-action:none}
.dt-ctl button.mv{flex:0 0 74px}
.dt-ctl button.sp{flex:1;background:#d8f5e6;font:900 21px/1.2 -apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
.dt-ctl button.sp small{display:block;font:700 10px var(--font);opacity:.75}
.dt-ctl button.jp{flex:0 0 112px;background:var(--accent);color:#fff;font-size:19px;line-height:1.2;box-shadow:0 0 0 3px var(--ink) inset,0 5px 0 #b8492f}
.dt-ctl button.jp small{display:block;font-size:10px;opacity:.85}
.dt-ctl button.dn{transform:translateY(4px);box-shadow:0 0 0 3px var(--ink) inset,0 1px 0 var(--ink);background:#fff1a8}
.dt-ctl button.sp.dn{background:#b5ecd0}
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
  desc: '서로 밟고, 열쇠를 퉤 넘기고, 줄에 묶여서! 다 같이 문으로 들어가는 협동 액션',
  author: '지현',
  minutes: '30분',
  players: { min: 2, max: 4 },
  rules: [
    `2~4명이 한 팀이에요. 다 같이 문에 들어가야 단계를 깨요. ${MAX}단계까지 있어요.`,
    '폰은 아래 ◀ ▶ · 퉤 · 점프 버튼, 컴퓨터는 ← → (A D) · ↓ (S) · 스페이스로 움직여요.',
    '열쇠는 닿으면 꿀꺽 먹어요. 먹은 사람이 문에 닿아야 문이 열려요. 퉤 하면 열쇠를 앞으로 뱉어요(점프하면서 뱉으면 더 높이).',
    '파란 그물은 열쇠를 가진 사람만 못 지나가요. 열쇠는 그물을 지나가니까 뱉어서 넘겨줘요.',
    '친구 머리 위에 올라탈 수 있어요. 높은 곳은 탑을 쌓아서 올라가요.',
    '보라 상자는 적힌 사람 수만큼 같은 쪽에서 같이 밀어야 움직여요. 줄줄이 붙어서 밀어도 돼요.',
    '빨간 발판을 밟고 있는 동안만 주황 막대가 열리고 나무 다리가 생겨요.',
    '하늘색 숫자 발판은 적힌 수만큼 올라타야 움직여요. 친구 머리 위에 탄 것도 쳐요.',
    '줄로 이어진 단계에선 멀리 못 가요. 멀어지면 친구를 끌고 가고, 떨어지면 줄에 매달려요.',
    '구멍에 떨어지면 처음 자리로 돌아가요(열쇠도). 꼬였으면 ↺ 를 두 번 눌러 이 단계를 처음부터 해요.',
    '마지막 보스전은 퉤로 씨앗을 쏴서 로봇 체력을 다 깎으면 이겨요.',
    '연습이나 데구리 자리가 있으면 "바꾸기"(컴퓨터는 Tab)로 데구리들을 번갈아 움직여요.',
    `${MAX}단계를 다 깬 시간이 순위표에 올라가요. 짧을수록 좋아요.`,
  ],
  score: { label: '다 깬 시간', order: 'low', format: (v) => fmt(v) },
  thumb() {
    const b = (c, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:18px;height:16px;background:${c};box-shadow:0 0 0 2px #2f3e66"><i style="position:absolute;left:3px;top:4px;width:3px;height:4px;background:#2f3e66"></i><i style="position:absolute;right:3px;top:4px;width:3px;height:4px;background:#2f3e66"></i></div>`;
    return `<div style="position:relative;width:66px;height:62px;background:linear-gradient(#bfe6ff,#e8f7ff);border-radius:10px;overflow:hidden"><div style="position:absolute;left:0;right:0;bottom:0;height:10px;background:#8fd16a"></div><div style="position:absolute;right:0;bottom:10px;width:16px;height:40px;background:#ffd15c;box-shadow:0 0 0 2px #2f3e66"></div>${b('#5b7cff', 26, 34)}${b('#ff6f91', 26, 16)}${b('#4fcfa6', 30, -1)}</div>`;
  },

  setup(n) {
    const t = { n, stage: 0, max: MAX, rs: 0, k: 0, ks: 0, falls: Array(n).fill(0), times: [] };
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
  // { t:'k', p, ks } 열쇠 먹기 · { t:'spit', p, x, y, vx, vy } 열쇠 뱉기 · { t:'kr', ks } 떨어진 열쇠 제자리로
  // { t:'open', p } 문 열기 · { t:'in', p, ms } 문에 들어가기 · { t:'f', p } 떨어짐 · { t:'hit', p, ms } 보스 맞힘
  // { t:'r' } 준비 · { t:'x' } 이 단계 처음부터
  play(s, seat, a) {
    if (!s || s.phase === 'over' || !a || typeof a !== 'object') return null;
    const p = a.p === undefined ? seat : a.p;
    if (!okP(s, p)) return null;
    const playing = s.phase === 'play';
    if (a.t === 'k') {
      if (!playing || s.open || s.key >= 0 || a.ks !== s.ks || !stageDef(s.stage, s.n).key) return null;
      const t = structuredClone(s); t.key = p; if (t.keyBy < 0) t.keyBy = p; t.k++; return t;
    }
    if (a.t === 'spit') {
      if (!playing || s.key !== p || ![a.x, a.y, a.vx, a.vy].every(Number.isFinite)) return null;
      const t = structuredClone(s);
      t.key = -1; t.kf = false;
      t.kx = clamp(Math.round(a.x), 0, W); t.ky = clamp(Math.round(a.y), -100, H);
      t.kvx = clamp(Math.round(a.vx), -400, 400); t.kvy = clamp(Math.round(a.vy), -600, 300);
      t.ks++; t.k++;
      return t;
    }
    if (a.t === 'kr') {
      if (!playing || s.open || s.key >= 0 || a.ks !== s.ks) return null;
      const t = structuredClone(s); homeKey(t); t.k++; return t;
    }
    if (a.t === 'open') {
      if (!playing || s.open || s.key !== p) return null;
      const t = structuredClone(s); t.open = true; t.key = -1; t.k++; return t;
    }
    if (a.t === 'in') {
      if (!playing || !s.open || s.in[p]) return null;
      const t = structuredClone(s);
      t.in[p] = true; t.k++;
      if (t.in.every(Boolean)) cleared(t, a.ms);
      return t;
    }
    if (a.t === 'f') {
      if (!playing) return null;
      const t = structuredClone(s); t.falls[p]++; t.k++;
      if (t.key === p) homeKey(t);
      return t;
    }
    if (a.t === 'hit') {
      if (!playing || !(s.hp > 0)) return null;
      const t = structuredClone(s); t.hp--; t.k++;
      if (t.hp <= 0) cleared(t, a.ms);
      return t;
    }
    if (a.t === 'x') {
      if (!playing) return null;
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
  // 아래 수(열쇠·문·보스)는 판이 끝까지 가는지 점검할 때만 쓰여요: 기다리는 시간을 아주 길게 둬서 실제 판에선 나오지 않아요
  bot(s, p) {
    if (s.phase === 'clear') return s.ready[p] ? null : { t: 'r', p };
    if (s.phase !== 'play' || s.in[p]) return null;
    if (s.hp > 0) return { t: 'hit', p, ms: 60000 };
    if (!s.open) {
      if (s.key < 0) return { t: 'k', p, ks: s.ks };
      return s.key === p ? { t: 'open', p } : null;
    }
    return { t: 'in', p, ms: 60000 };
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
      ${me >= 0 ? `<div class="pb dt-tray">${mine.length > 1 ? `<button type="button" class="sw" data-c="s">⇄ 바꾸기${fine ? ' (Tab)' : ''}</button>` : ''}<span class="lb">말하기 →</span>${STK.map((t, k) => `<button type="button" data-k="${k}"${/^[\p{Extended_Pictographic}]/u.test(t) ? ' class="e"' : ''}>${esc(t)}</button>`).join('')}</div>
      <div class="dt-ctl"><button type="button" class="mv" data-c="l">◀</button><button type="button" class="mv" data-c="r">▶</button>
        <button type="button" class="sp" data-c="t">퉤<small class="spl">${fine ? '↓ 키' : '열쇠 뱉기'}</small></button>
        <button type="button" class="jp" data-c="j">점프${fine ? '<small>스페이스</small>' : ''}</button></div>` : ''}
      <div class="dt-over"></div></div>`;
    const root = ctx.board.querySelector('.dt');
    const $ = (sel) => root.querySelector(sel);
    const cv = $('canvas'), g = cv.getContext('2d');
    const stageEl = $('.dt-stage');
    const nm = (p) => esc(names[p] || '?');

    // 그림 준비
    const SPR = names.map((_, i) => Object.fromEntries(Object.keys(MOODS).map((m) => [m, sprite(FACES[i % 6], m)])));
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
    const chars = names.map(() => ({ x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, tx: 0, ty: 0, dir: 0, ground: false, on: null, seen: 0, mood: 'smile', face: 1, inv: 0 }));
    let boxes = [], lifts = [];
    let cur = 0;                          // mine 중 지금 움직이는 데구리
    const asked = { ks: -1, open: false, spitKs: -1, kr: -1, in: new Set() };
    const lastHeard = {};
    const bubbles = [];                   // { p, k | txt, until }
    let out = [], outSd = [], nid = 0;
    const seenSt = {}, seenSd = {};
    const pressed = { l: false, r: false };
    let jumpAt = 0;
    let lastPayload = '', lastSent = 0;
    // 열쇠: 뱉은 열쇠가 날아가는 길(모든 폰이 같은 길을 계산해요)
    let kPath = null, kT0 = 0, kKs = -1;
    const lastSpit = {};
    // 보스전
    let bullets = [], seeds = [], bossV = -1, bossY = 200, flashUntil = 0, seedCd = {};

    function resetStage() {
      def = stageDef(S.stage, n);
      chars.forEach((c, i) => {
        c.x = c.tx = c.px = def.spawn[i]; c.y = c.ty = c.py = G - CH - def.spawnY;
        c.vx = c.vy = 0; c.dir = 0; c.on = null; c.ground = false; c.inv = 0;
      });
      boxes = def.boxes.map((b) => ({ ...b, tx: b.x, px: b.x, x0: b.x }));
      lifts = def.lifts.map((l) => ({ ...l, x0: l.x, y0: l.y, t: 0, wait: 0, cnt: 0 }));
      bullets = []; seeds = []; bossV = -1;
      asked.open = false; asked.in.clear();
      stageStart = Date.now();
      cur = 0;
      const h = $('.dt-hint');
      h.textContent = def.hint; h.classList.remove('off');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => h.classList.add('off'), 9000);
      const spl = $('.spl');
      if (spl && !fine) spl.textContent = def.boss ? '씨앗 쏘기' : '열쇠 뱉기';
    }
    function respawn(i) {
      const c = chars[i];
      c.x = c.px = def.spawn[i]; c.y = c.py = G - CH - def.spawnY - 2; c.vx = c.vy = 0;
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

    // ---------- 열쇠가 날아가는 길 ----------
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const kBox = (x, y) => ({ x: x - 10, y: y - 7, w: 20, h: 14 });
    const staticRects = () => def.solids.map(([x, y, w, h]) => ({ x, y, w, h }));
    const inStatic = (x, y) => staticRects().some((r) => hit(kBox(x, y), r));
    // 서버 상태(kx, ky, kvx, kvy)만으로 계산해서 모든 폰에서 똑같이 떨어져요. 땅에 닿으면 멈추고, 화면 밑으로 빠지면 fell
    function keyPath() {
      if (S.kf) return { pts: [[S.kx, S.ky]], fell: false };
      const rs = staticRects(), pts = [];
      let x = S.kx, y = S.ky, vx = S.kvx, vy = S.kvy;
      const dt = 1 / 60;
      for (let s = 0; s < 400; s++) {
        pts.push([x, y]);
        vy = Math.min(vy + KG * dt, 700);
        let nx = clamp(x + vx * dt, 10, W - 10);
        if (rs.some((r) => hit(kBox(nx, y), r))) { nx = x; vx = 0; }
        if (nx === 10 || nx === W - 10) vx = 0;
        x = nx;
        let ny = y + vy * dt, land = false;
        for (const r of rs) {
          if (!hit(kBox(x, ny), r)) continue;
          if (vy > 0) { ny = r.y - 7; land = true; } else { ny = r.y + r.h + 7; vy = 0; }
        }
        y = ny;
        if (land) { pts.push([x, y]); return { pts, fell: false }; }
        if (y > H + 20) return { pts, fell: true };
      }
      return { pts, fell: false };
    }
    function keyNow() {
      if (!S || S.open || S.key >= 0 || !def.key || !kPath) return null;
      const i = Math.min(kPath.pts.length - 1, Math.floor((Date.now() - kT0) / (1000 / 60)));
      const [x, y] = kPath.pts[i];
      return { x, y, done: i === kPath.pts.length - 1 };
    }

    // ---------- 물리 ----------
    const inDoor = (i) => !!(S && S.in[i]);
    const cbox = (c) => ({ x: c.x, y: c.y, w: CW, h: CH });
    function pressedSw(sw) {
      const z = { x: sw.x, y: (sw.y ?? G) - 4, w: sw.w, h: 6 };
      for (let i = 0; i < n; i++) if (!inDoor(i) && hit({ x: chars[i].x + 4, y: chars[i].y, w: CW - 8, h: CH }, z)) return true;
      return boxes.some((b) => hit(b, z));
    }
    const barOpen = (bi) => def.sws.some((sw) => sw.bar === bi && pressedSw(sw));
    // 막대는 발판을 밟으면 사라지고, 다리(inv)는 발판을 밟으면 생겨요
    const barSolid = (bi) => (def.bars[bi].inv ? barOpen(bi) : !barOpen(bi));
    const need = (b) => Math.min(n, b.need || n);
    // i번 데구리가 부딪히는 벽(i가 열쇠를 가졌으면 그물도 벽이에요)
    function walls(i) {
      const r = def.solids.map(([x, y, w, h]) => ({ x, y, w, h, id: null }));
      def.bars.forEach((b, bi) => { if (barSolid(bi)) r.push({ ...b, id: null }); });
      lifts.forEach((l, li) => r.push({ x: l.x, y: l.y, w: l.w, h: l.h, id: 'l' + li }));
      if (i !== undefined && S && S.key === i) def.nets.forEach((nt) => r.push({ ...nt, id: null }));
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
          for (let j = 0; j < n; j++) { const r = cbox(chars[j]); if (!inDoor(j) && !hit(b, r)) ppl.push(r); }
          for (const r of [...walls(), ...boxes.filter((o, oi) => oi !== bi), ...ppl]) {
            if (hit(test, r)) nx = dir > 0 ? Math.min(nx, r.x - b.w) : Math.max(nx, r.x + r.w);
          }
          b.x = Math.max(0, Math.min(W - b.w, nx));
          break;
        }
      });
    }
    // 숫자 발판 위에 탄 데구리들(머리 위에 탄 데구리도 쳐요). 친구 데구리는 늦게 따라오니까 넉넉히 봐요
    function riders(l) {
      const set = new Set();
      const tol = (i) => (mine.includes(i) ? 2.5 : 12);
      for (let i = 0; i < n; i++) {
        if (inDoor(i)) continue;
        const c = chars[i];
        if (c.x + 4 < l.x + l.w && c.x + CW - 4 > l.x && c.y + CH >= l.y - tol(i) && c.y + CH <= l.y + tol(i)) set.add(i);
      }
      let grew = true;
      while (grew) {
        grew = false;
        for (let i = 0; i < n; i++) {
          if (set.has(i) || inDoor(i)) continue;
          for (const j of set) {
            if (Math.abs(chars[i].y + CH - chars[j].y) <= tol(i) && Math.abs(chars[i].x - chars[j].x) < CW - 4) { set.add(i); grew = true; break; }
          }
        }
      }
      return set;
    }
    function stepLifts(dt) {
      lifts.forEach((l) => {
        const on = riders(l);
        l.cnt = on.size;
        const len = Math.hypot(l.dx, l.dy) || 1;
        let dir = l.cnt >= l.need ? 1 : -1;
        if (l.stay && l.t >= 1) dir = 0;
        // 내리고 1.2초는 기다렸다가 돌아가요
        if (dir < 0) { l.wait += dt; if (l.wait < 1.2) dir = 0; } else l.wait = 0;
        if (!dir) return;
        const nt = clamp(l.t + (dir * l.sp * dt) / len, 0, 1);
        if (nt === l.t) return;
        const nx = l.x0 + l.dx * nt, ny = l.y0 + l.dy * nt;
        const ddx = nx - l.x, ddy = ny - l.y;
        // 밑에 누가 있으면 내려가다 멈춰요
        if (ddy > 0 || ddx) for (let j = 0; j < n; j++) if (!inDoor(j) && !on.has(j) && hit({ x: nx, y: ny, w: l.w, h: l.h }, cbox(chars[j])) && !hit(l, cbox(chars[j]))) return;
        l.x = nx; l.y = ny; l.t = nt;
        for (const i of on) if (mine.includes(i)) { chars[i].x += ddx; chars[i].y += ddy; }
      });
    }
    // 부딪히는 것들(이미 겹쳐 있는 것은 빠져나갈 수 있게 빼요: 늦게 온 위치 때문에 겹칠 수 있어요)
    function solidsFor(i) {
      const c = chars[i], mb = cbox(c);
      const rects = walls(i);
      boxes.forEach((b, bi) => rects.push({ x: b.x, y: b.y, w: b.w, h: b.h, id: 'b' + bi }));
      for (let j = 0; j < n; j++) if (j !== i && !inDoor(j)) rects.push({ ...cbox(chars[j]), id: 'c' + j });
      return rects.filter((r) => !hit(mb, r));
    }
    // 옆으로 먼저, 그다음 위아래로 움직이고 부딪힌 걸 알려 줘요
    function slide(c, solid, dx, dy) {
      const ox = c.x;
      c.x += dx;
      for (const r of solid) {
        if (!hit(cbox(c), r)) continue;
        if (ox + CW <= r.x + 0.5) c.x = r.x - CW;
        else if (ox >= r.x + r.w - 0.5) c.x = r.x + r.w;
      }
      c.x = clamp(c.x, 0, W - CW);
      const oy = c.y;
      c.y += dy;
      let land = null, bump = false;
      for (const r of solid) {
        if (!hit(cbox(c), r)) continue;
        if (oy + CH <= r.y + 0.5) { c.y = r.y - CH; land = r; } else if (oy >= r.y + r.h - 0.5) { c.y = r.y + r.h; bump = true; }
      }
      return { land, bump };
    }
    function stepChar(i, dt, input, kp) {
      const c = chars[i];
      c.px = c.x; c.py = c.y;
      const solid = solidsFor(i);
      // 밟고 있는 것이 움직였으면 같이 움직여요(숫자 발판은 stepLifts가 옮겨요)
      let carry = 0;
      if (c.on) {
        if (c.on[0] === 'c') { const j = +c.on.slice(1), q = chars[j]; carry = mine.includes(j) ? q.x - q.px : q.stepDx || 0; }
        else if (c.on[0] === 'b') { const b = boxes[+c.on.slice(1)]; if (b) carry = b.x - b.px; }
      }
      c.dir = input.dir;
      c.vx = input.dir * MOVE;
      if (input.jump && c.ground) { c.vy = -JUMP; c.ground = false; jumpAt = 0; }
      c.vy = Math.min(c.vy + GRAV * dt, 900);
      const { land, bump } = slide(c, solid, c.vx * dt + carry, c.vy * dt);
      c.ground = !!land; c.on = land ? land.id : null;
      if (land) c.vy = 0;
      if (bump) c.vy = Math.max(0, c.vy);
      c.mood = S.key === i ? 'puff' : !c.ground ? 'wow' : boxes.some((b) => pushers(b, c.dir) > 0 && c.dir) && c.dir ? 'mad' : 'smile';
      if (c.dir) c.face = c.dir;
      // 떨어졌어요
      if (c.y > H + 30) { respawn(i); ctx.sound('bad'); act({ t: 'f', p: i }); return; }
      if (S.phase !== 'play') return;
      const box = cbox(c);
      // 열쇠 꿀꺽 (방금 뱉은 데구리는 잠깐 못 먹어요)
      if (kp && asked.ks !== S.ks && !(Date.now() - (lastSpit[i] || 0) < 450) && hit(box, { x: kp.x - 12, y: kp.y - 12, w: 24, h: 24 })) {
        asked.ks = S.ks; ctx.sound('flip'); act({ t: 'k', p: i, ks: S.ks });
      }
      const d = def.door;
      if (!d) return;
      if (S.key === i && !S.open && !asked.open && hit(box, d)) { asked.open = true; ctx.sound('good'); act({ t: 'open', p: i }); }
      if (S.open && !asked.in.has(i) && c.ground && c.x + CW / 2 > d.x + 4 && c.x + CW / 2 < d.x + d.w - 4 && c.y + CH > d.y + d.h - 6 && c.y < d.y + d.h) {
        asked.in.add(i); ctx.sound('good');
        act({ t: 'in', p: i, ms: Date.now() - stageStart });
      }
    }
    // 줄: 이웃(번호 순서, 문에 들어간 데구리는 빼요)과 rope보다 멀어지면 당겨요. 내 데구리만 움직여요
    // - 공중에 있으면(매달림) 바로 당겨져요
    // - 친구가 멀어지는 쪽으로 걸어가면 끌려가요(질질). 내가 멀어지는 쪽으로 걸으면 느려져요
    function stepRope() {
      const R = def.rope;
      if (!R) return;
      const live = [];
      for (let i = 0; i < n; i++) if (!inDoor(i)) live.push(i);
      live.forEach((i, a) => {
        if (!mine.includes(i)) return;
        for (const j of [live[a - 1], live[a + 1]]) {
          if (j === undefined) continue;
          const c = chars[i], q = chars[j];
          const dx = q.x - c.x, dy = q.y - c.y, d = Math.hypot(dx, dy);
          if (d <= R) continue;
          let f, cap;
          if (!c.ground) { f = 1; cap = 4; }
          else if (c.dir && Math.sign(c.dir) === -Math.sign(dx)) { f = 0.5; cap = 1.2; }
          else if (q.dir && Math.sign(q.dir) === Math.sign(dx)) { f = 1; cap = 1.1; }
          else if (Math.abs(dy) < 16) { f = 0.3; cap = 0.5; }   // 둘 다 서 있으면 천천히 모여요
          else continue;                                          // 매달린 친구가 서 있는 나를 끌어내리진 않아요
          const m = Math.min((d - R) * f, cap), mx = (dx / d) * m, ox = c.x;
          const r = slide(c, solidsFor(i), mx, (dy / d) * m);
          if (r.land) { c.ground = true; c.on = r.land.id; }
          if (!c.ground) {
            c.vy = Math.min(c.vy, 0);                             // 매달려 있으면 안 떨어져요
            // 벽에 막혀 옆으로 못 가면 줄을 타고 올라가요
            if (dy < 0 && Math.abs(dx / d) > 0.5 && Math.abs(c.x - ox) < Math.abs(mx) * 0.5) slide(c, solidsFor(i), 0, -Math.min(cap, m + 0.5));
          }
        }
      });
    }
    // ---------- 보스전 ----------
    const bossRect = () => ({ x: 272, y: bossY - 45, w: 76, h: 90 });
    function stepBoss(dt) {
      if (!def.boss) return;
      const t = (Date.now() - stageStart) / 1000;
      bossY = 200 + Math.sin(t * 0.9) * 115;
      const playing = S.phase === 'play' && S.hp > 0;
      // 1.2초마다 총알을 부채꼴로 쏴요(점점 빨라져요)
      const gap = Math.max(0.75, 1.25 - (1 - S.hp / (S.hpMax || 1)) * 0.5);
      const v = playing ? Math.floor((t - 2) / gap) : bossV;
      while (bossV < v) {
        bossV++;
        const many = bossV % 3 === 2, cnt = many ? 5 : 3, sp = 115 + Math.min(40, bossV * 2);
        for (const oy of [-8, 22]) {
          for (let j = 0; j < cnt; j++) {
            const ang = Math.PI + (j - (cnt - 1) / 2) * 0.3 + Math.sin(bossV * 1.7) * 0.15;
            bullets.push({ x: 262, y: bossY + oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp });
          }
          if (!many) break;
        }
      }
      const now = Date.now();
      for (let k = bullets.length - 1; k >= 0; k--) {
        const b = bullets[k];
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < -10 || b.y < -10 || b.y > H + 10 || b.x > W + 10) { bullets.splice(k, 1); continue; }
        if (!playing) continue;
        for (const i of mine) {
          const c = chars[i];
          if (inDoor(i) || c.inv > now) continue;
          if (b.x > c.x + 4 && b.x < c.x + CW - 4 && b.y > c.y + 4 && b.y < c.y + CH - 2) {
            bullets.splice(k, 1); respawn(i); c.inv = now + 1500; ctx.sound('bad'); act({ t: 'f', p: i });
            break;
          }
        }
      }
      for (let k = seeds.length - 1; k >= 0; k--) {
        const s = seeds[k];
        s.x += s.vx * dt;
        if (s.x < -10 || s.x > W + 10) { seeds.splice(k, 1); continue; }
        if (hit({ x: s.x - 4, y: s.y - 3, w: 8, h: 6 }, bossRect())) {
          seeds.splice(k, 1);
          if (s.own && playing) { ctx.sound('tap'); act({ t: 'hit', p: s.p, ms: Date.now() - stageStart }); }
        }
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
    // 퉤: 열쇠를 가졌으면 열쇠를, 보스전이면 씨앗을 뱉어요
    function spit() {
      const i = curChar();
      if (i < 0 || !S || S.phase !== 'play') return;
      const c = chars[i];
      if (S.key === i && asked.spitKs !== S.ks) {
        let x = c.x + CW / 2 + c.face * 14, y = c.y - 8;
        if (inStatic(x, y)) { x = c.x + CW / 2; y = c.y + 6; }
        if (inStatic(x, y)) { x = c.x + CW / 2; y = c.y + CH / 2; }
        const vx = c.face * 230 + c.vx * 0.4, vy = -260 + Math.min(0, c.vy) * 0.5;
        asked.spitKs = S.ks; lastSpit[i] = Date.now();
        bubbles.push({ p: i, txt: '퉤!', until: Date.now() + 700 });
        ctx.sound('flip');
        act({ t: 'spit', p: i, x: Math.round(x), y: Math.round(y), vx: Math.round(vx), vy: Math.round(vy) });
        return;
      }
      if (def.boss) {
        const now = Date.now();
        if (now - (seedCd[i] || 0) < 280) return;
        seedCd[i] = now;
        const s = { x: c.x + CW / 2 + c.face * 10, y: c.y + 11, vx: c.face * 300, own: true, p: i };
        seeds.push(s);
        outSd = outSd.filter((o) => now - o.at < 1500).slice(-10);
        outSd.push({ at: now, v: [++nid, Math.round(s.x * 10), Math.round(s.y * 10), c.face] });
        lastPayload = '';
        return;
      }
      bubbles.push({ p: i, txt: '퉤', until: Date.now() + 500 });
    }
    root.querySelectorAll('[data-c]').forEach((b) => {
      const c = b.dataset.c;
      const down = (e) => {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch {}
        if (c === 'l' || c === 'r') pressed[c] = true;
        if (c === 'j') jumpAt = Date.now();
        if (c === 's') switchChar();
        if (c === 't') spit();
        b.classList.add('dn');
      };
      const up = (e) => { if (c === 'l' || c === 'r') pressed[c] = false; b.classList.remove('dn'); if (e) e.preventDefault(); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', () => up());
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', Tab: 's', ArrowDown: 't', KeyS: 't', KeyX: 't', KeyE: 't' };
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
      if (c === 't' && !e.repeat) { spit(); setBtn('t', true); }
    };
    const onUp = (e) => {
      const c = KEYS[e.code];
      if (!c) return;
      if (c === 'l' || c === 'r') { pressed[c] = false; setBtn(c, false); }
      if (c === 'j' || c === 't') setBtn(c, false);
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
      outSd = outSd.filter((o) => now - o.at < 1500);
      if (outSd.length) d.sd = outSd.map((o) => o.v);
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
      // 친구가 쏜 씨앗(보이기만 해요. 맞힌 건 쏜 사람 폰이 알려요)
      if (Array.isArray(d.sd) && def && def.boss) {
        const fresh = d.sd.filter((v) => Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) && v[0] > (seenSd[p] || 0));
        if (fresh.length) {
          seenSd[p] = Math.max(...fresh.map((v) => v[0]));
          fresh.forEach((v) => seeds.push({ x: clamp(v[1] / 10, 0, W), y: clamp(v[2] / 10, 0, H), vx: Math.sign(v[3]) * 300, own: false }));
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
      const full = dt;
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
        c.mood = S.key === i ? 'puff' : Math.abs(c.ty - c.y) > 2 ? 'wow' : 'smile';
      }
      dt /= steps;
      const playing = S.phase === 'play';
      const cc = curChar();
      const d0 = playing && cc >= 0 ? (pressed.r ? 1 : 0) - (pressed.l ? 1 : 0) : 0;
      const helpers = new Set();
      if (d0) for (const b of boxes) { const ch = chain(b, d0); if (ch.has(cc)) ch.forEach((i) => helpers.add(i)); }
      const kp = keyNow();
      // 화면 밑으로 빠진 열쇠는 제자리로 (상자 맡은 폰이 알려요)
      if (kp && kp.done && kPath.fell && auth && asked.kr !== S.ks) { asked.kr = S.ks; act({ t: 'kr', ks: S.ks }); }
      for (let s = 0; s < steps; s++) {
        stepLifts(dt);
        stepBoxes(dt, auth);
        for (const i of mine) {
          if (inDoor(i)) continue;
          const isCur = i === cc && playing;
          const dir = isCur || helpers.has(i) ? d0 : 0;
          const jump = isCur && jumpAt && Date.now() - jumpAt < 130;
          stepChar(i, dt, { dir, jump }, kp);
        }
        stepRope();
      }
      stepBoss(full);
      // 보내기: 바뀌었을 때만, 아니면 1.5초마다 한 번
      if (ctx.chat && me >= 0) {
        const d = payload(auth), str = JSON.stringify(d), t = Date.now();
        if (str !== lastPayload || t - lastSent > 1500) { lastPayload = str; lastSent = t; ctx.peek(d, SEND_MS); }
      }
      draw(kp);
      drawTime();
    }
    raf = requestAnimationFrame(frame);

    // ---------- 그리기 ----------
    function block(x, y, w, h, top, side) {
      g.fillStyle = '#2f3e66'; g.fillRect(x, y, w, h);
      g.fillStyle = side; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
      g.fillStyle = top; g.fillRect(x + 1.5, y + 1.5, w - 3, Math.min(5, h - 3));
    }
    function outlineText(txt, x, y, font, fill = '#fff') {
      g.font = font; g.textAlign = 'center';
      g.strokeStyle = '#2f3e66'; g.lineWidth = 3; g.strokeText(txt, x, y);
      g.fillStyle = fill; g.fillText(txt, x, y);
    }
    function draw(kp) {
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
      // 그물: 열쇠 가진 사람만 막혀요
      def.nets.forEach((nt) => {
        g.fillStyle = '#7fd8ff2e'; g.fillRect(nt.x, nt.y, nt.w, nt.h);
        g.strokeStyle = '#3aa6d8'; g.lineWidth = 1;
        g.beginPath();
        for (let yy = nt.y; yy < nt.y + nt.h; yy += 8) { g.moveTo(nt.x, yy); g.lineTo(nt.x + nt.w, Math.min(yy + 8, nt.y + nt.h)); g.moveTo(nt.x + nt.w, yy); g.lineTo(nt.x, Math.min(yy + 8, nt.y + nt.h)); }
        g.stroke();
        g.fillStyle = '#2f3e66'; g.fillRect(nt.x - 1, nt.y, 2, nt.h); g.fillRect(nt.x + nt.w - 1, nt.y, 2, nt.h);
        const sy = nt.y + Math.max(20, nt.h - 80);
        g.fillStyle = '#fff'; g.fillRect(nt.x + 6 - 11, sy - 11, 22, 22);
        g.strokeStyle = '#2f3e66'; g.lineWidth = 2; g.strokeRect(nt.x + 6 - 11, sy - 11, 22, 22);
        drawKey(nt.x + 7, sy + 1, 0.65);
        g.strokeStyle = '#ff4d4d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(nt.x - 2, sy + 8); g.lineTo(nt.x + 14, sy - 8); g.stroke();
      });
      // 발판
      def.sws.forEach((sw) => {
        const on = pressedSw(sw), sy = sw.y ?? G;
        g.fillStyle = '#2f3e66'; g.fillRect(sw.x, sy - (on ? 3 : 7), sw.w, on ? 3 : 7);
        g.fillStyle = on ? '#3cbf7a' : '#ff7a59'; g.fillRect(sw.x + 1.5, sy - (on ? 3 : 7) + 1.5, sw.w - 3, on ? 1.5 : 4);
      });
      // 막대와 다리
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
      // 숫자 발판: 가는 길은 점선, 밑에 숫자판
      lifts.forEach((l) => {
        g.strokeStyle = '#7fd8ff'; g.setLineDash([3, 3]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(l.x0 + l.w / 2, l.y0 + l.h / 2); g.lineTo(l.x0 + l.dx + l.w / 2, l.y0 + l.dy + l.h / 2); g.stroke(); g.setLineDash([]);
        block(l.x, l.y, l.w, l.h, '#e2f7ff', '#7fd8ff');
        const tx = l.x + l.w / 2, ty = l.y + l.h + 3;
        const ok = l.cnt >= l.need;
        g.fillStyle = ok ? '#3cbf7a' : '#fff'; g.fillRect(tx - 15, ty, 30, 15);
        g.strokeStyle = '#2f3e66'; g.lineWidth = 1.5; g.strokeRect(tx - 15, ty, 30, 15);
        g.fillStyle = ok ? '#fff' : '#2f3e66'; g.font = '700 10px Galmuri11, monospace'; g.textAlign = 'center';
        g.fillText(`${Math.min(l.cnt, l.need)}/${l.need}`, tx, ty + 11);
      });
      // 문
      const d = def.door;
      if (d) {
        g.fillStyle = '#2f3e66'; g.fillRect(d.x, d.y, d.w, d.h);
        g.fillStyle = S.open ? '#3b4a78' : '#c9926b'; g.fillRect(d.x + 1.5, d.y + 1.5, d.w - 3, d.h - 1.5);
        if (!S.open) {
          g.fillStyle = '#2f3e66'; g.fillRect(d.x + d.w - 9, d.y + 24, 4, 4);
          g.fillStyle = '#ffd15c'; g.fillRect(d.x + 9, d.y + 16, 12, 10); g.strokeStyle = '#2f3e66'; g.lineWidth = 1.5; g.strokeRect(d.x + 9, d.y + 16, 12, 10);
          g.beginPath(); g.arc(d.x + 15, d.y + 16, 4, Math.PI, 0); g.stroke();
        } else {
          const inN = S.in.filter(Boolean).length;
          g.fillStyle = '#fff'; g.font = '700 9px Galmuri11, monospace'; g.textAlign = 'center';
          g.fillText(`${inN}/${n}`, d.x + d.w / 2, d.y + 28);
        }
      }
      // 상자
      boxes.forEach((b) => {
        block(b.x, b.y, b.w, b.h, '#d9c6ff', '#b892ff');
        const pr = Math.min(need(b), Math.max(pushers(b, 1), pushers(b, -1)));
        outlineText(`${pr}/${need(b)}`, b.x + b.w / 2, b.y + b.h / 2 + 5, '700 14px Galmuri11, monospace');
      });
      // 열쇠 (가만히 떠 있으면 살랑살랑)
      const t = Date.now();
      if (kp) drawKey(kp.x, kp.y + (S.kf ? Math.sin(t / 300) * 3 : 0), 1);
      // 줄
      if (def.rope) {
        const live = [];
        for (let i = 0; i < n; i++) if (!inDoor(i)) live.push(i);
        for (let a = 1; a < live.length; a++) {
          const p = chars[live[a - 1]], q = chars[live[a]];
          const dd = Math.hypot(q.x - p.x, q.y - p.y);
          g.strokeStyle = dd > def.rope - 4 ? '#ff5a3c' : '#ff9a6b'; g.lineWidth = dd > def.rope - 4 ? 2 : 1.5;
          g.beginPath(); g.moveTo(p.x + CW / 2, p.y + CH / 2);
          // 느슨하면 살짝 처져요
          const sag = Math.max(0, def.rope - dd) * 0.35;
          g.quadraticCurveTo((p.x + q.x) / 2 + CW / 2, (p.y + q.y) / 2 + CH / 2 + sag, q.x + CW / 2, q.y + CH / 2);
          g.stroke();
        }
      }
      // 데구리
      const cc = curChar();
      const order = names.map((_, i) => i).filter((i) => i !== cc).concat(cc >= 0 ? [cc] : []);
      for (const i of order) {
        if (inDoor(i)) continue;
        const c = chars[i];
        if (c.inv > t && Math.floor(t / 100) % 2) continue;
        g.drawImage(SPR[i][c.mood] || SPR[i].smile, Math.round(c.x), Math.round(c.y), CW, CH);
        if (S.key === i) drawKey(c.x + CW / 2, c.y - 20, 0.7);
        // 이름표
        g.font = '700 8px Galmuri11, monospace'; g.textAlign = 'center';
        const label = String(names[i]).replace(/^데구리 /, '데구리').slice(0, 4) + (mine.length > 1 && i === cc ? ' ▼' : '');
        const lw = g.measureText(label).width + 6, lx = c.x + CW / 2, ly = c.y - (S.key === i ? 30 : 6);
        g.fillStyle = i === cc && mine.length > 1 ? '#ff7a59' : '#ffffffdd'; g.fillRect(lx - lw / 2, ly - 9, lw, 11);
        g.fillStyle = i === cc && mine.length > 1 ? '#fff' : '#2f3e66'; g.fillText(label, lx, ly);
      }
      // 보스전: 보스 · 씨앗 · 총알
      if (def.boss) drawBoss(t);
      // 말풍선
      for (let j = bubbles.length - 1; j >= 0; j--) if (bubbles[j].until < t) bubbles.splice(j, 1);
      const shown = new Set();
      for (let j = bubbles.length - 1; j >= 0; j--) {
        const b = bubbles[j];
        if (shown.has(b.p) || inDoor(b.p)) continue;
        shown.add(b.p);
        const c = chars[b.p], txt = b.txt || STK[b.k];
        if (b.txt) { outlineText(txt, c.x + CW / 2 + c.face * 16, c.y - (S.key === b.p ? 34 : 12), '900 13px -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'); continue; }
        g.font = '700 11px -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.textAlign = 'center';
        const w = g.measureText(txt).width + 12, x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, c.x + CW / 2)), y = c.y - (S.key === b.p ? 44 : 22);
        g.fillStyle = '#2f3e66'; g.fillRect(x - w / 2 - 1.5, y - 15.5, w + 3, 19);
        g.fillStyle = '#fff'; g.fillRect(x - w / 2, y - 14, w, 16);
        g.fillRect(c.x + CW / 2 - 2, y + 2, 4, 3);
        g.fillStyle = '#2f3e66'; g.fillText(txt, x, y - 2);
      }
    }
    function drawBoss(t) {
      const r = bossRect(), flash = flashUntil > t, dead = !(S.hp > 0);
      const x = r.x, y = r.y;
      if (dead) g.globalAlpha = 0.35;
      // 팔(대포) 두 개
      block(x - 26, y + 30, 30, 16, '#d6dbe6', flash ? '#fff' : '#8f99ad');
      block(x - 26, y + 60, 30, 16, '#d6dbe6', flash ? '#fff' : '#8f99ad');
      block(x, y, r.w, r.h, '#d6dbe6', flash ? '#ffffff' : '#a9b2c4');
      block(x + 10, y - 10, 20, 12, '#d6dbe6', '#8f99ad');
      g.fillStyle = flash ? '#ff9a9a' : '#ff4d4d'; g.fillRect(x + 16, y + 24, 12, 12); g.fillRect(x + 46, y + 24, 12, 12);
      g.fillStyle = '#2f3e66'; g.fillRect(x + 18, y + 60, 40, 6);
      g.globalAlpha = 1;
      g.fillStyle = '#3cbf7a';
      for (const s of seeds) { g.fillRect(s.x - 4, s.y - 2.5, 8, 5); g.strokeStyle = '#2f3e66'; g.lineWidth = 1; g.strokeRect(s.x - 4, s.y - 2.5, 8, 5); }
      for (const b of bullets) {
        g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(b.x, b.y, 4, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#2f3e66'; g.lineWidth = 1; g.stroke();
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
      const mid = def.boss
        ? `<span class="hpb">🤖<i><b style="width:${Math.round((100 * Math.max(0, S.hp)) / (S.hpMax || 1))}%"></b></i></span>`
        : `<span>${S.open ? '🔓 열림' : S.key >= 0 ? `🔑 ${S.key === me ? '내가' : nm(S.key)}` : '🔑 아직'}</span><span>🚪 ${inN}/${n}</span>`;
      $('.dt-stat').innerHTML = `<span class="lv">${S.stage + 1}/${MAX}<small>${def.name}</small></span>
        <div class="r">${mid}<span class="tm"></span>${me >= 0 ? '<button type="button" data-a="reset" title="이 단계 처음부터">↺</button>' : ''}</div>`;
      lastTimeText = '';
    }
    function drawOver() {
      const o = $('.dt-over');
      if (S.phase !== 'clear') { o.innerHTML = ''; return; }
      const sec = S.times[S.times.length - 1] / 1000;
      const most = S.falls.reduce((m, v, i) => (v > S.falls[m] ? i : m), 0);
      const fallTxt = S.falls[most] > 0 ? `${nm(most)} ${S.falls[most]}번 ㅋㅋ` : '아무도 안 떨어졌어요!';
      o.innerHTML = `<div class="dt-dim"></div><div class="pb dt-pop"><h2>${S.stage + 1}단계 깼다!</h2>
        <div class="dt-rows"><div><span>걸린 시간</span><span>${fmt(sec)}</span></div><div><span>제일 많이 떨어진 사람</span><span>${fallTxt}</span></div><div><span>열쇠 처음 먹은 사람</span><span>${S.keyBy >= 0 ? nm(S.keyBy) : '-'}</span></div></div>
        ${me >= 0 ? `<button class="dt-go" type="button" data-a="ready"${S.ready[me] ? ' disabled' : ''}>${S.ready[me] ? '친구들을 기다려요…' : `${S.stage + 2}단계로${fine ? ' (스페이스)' : ''}`}</button>` : ''}
        <div class="dt-ready">${names.map((x, i) => `<span><i class="${S.ready[i] ? 'on' : ''}"></i>${esc(x)}</span>`).join('')}</div></div>`;
    }

    // 점검용(?test): 데구리 위치를 직접 바꿔 볼 수 있어요
    if (/[?&]test(&|=|$)/.test(location.search)) window.__dt = { chars, mine, get boxes() { return boxes; }, get lifts() { return lifts; }, get def() { return def; }, get key() { return keyNow(); }, get bullets() { return bullets; }, setCur(v) { cur = v; }, spit };

    return {
      draw(s) {
        const prev = S;
        S = s;
        const nk = s.stage + ':' + s.rs;
        if (nk !== sk) { sk = nk; resetStage(); fit(); }
        if (s.ks !== kKs) { kKs = s.ks; kPath = keyPath(); kT0 = Date.now(); }
        // 내가 보낸 수가 안 받아졌으면 다시 할 수 있게
        if (prev && prev.key !== s.key) asked.open = false;
        if (!s.open) for (const i of [...asked.in]) if (!s.in[i]) asked.in.delete(i);
        if (prev && s.hp < prev.hp) flashUntil = Date.now() + 160;
        if (s.phase === 'clear' && (!prev || prev.phase !== 'clear')) { restAt = Date.now(); ctx.sound('good'); }
        if (prev && s.key >= 0 && prev.key !== s.key && !mine.includes(s.key)) ctx.sound('flip');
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
