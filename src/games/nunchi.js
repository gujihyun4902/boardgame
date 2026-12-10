// 눈치 데구리: 2~3명이 한 팀이 되어, 말없이 눈치로 작은 숫자 카드부터 하나씩 내는 협동 게임이에요.
// 차례가 없어요. 아무나 아무 때나 "내 제일 작은 카드"를 내요. 더 작은 카드가 남아 있었으면 목숨이 줄어요.
// 친구랑 하는 게임이라 규칙은 화면과 상관없는 순수 함수로 써요(docs/게임-만들기.md 6번).
// 게임 중에는 ctx.chat.lock으로 방 대화를 잠그고, 단계 사이에만 열어요.

const LEVELS = { 2: 12, 3: 10 };          // 사람 수별 마지막 단계
const REWARD = { 2: 'ice', 3: 'life', 5: 'ice', 6: 'life', 8: 'ice', 9: 'life' }; // 이 단계를 깨면 받는 상
const MAX_LIFE = 5, MAX_ICE = 3;

// ---------- 규칙 (순수 함수) ----------
// 단계마다 카드 섞기: 상태에 넣어 둔 씨앗으로 섞어서 모든 폰에서 똑같아요
function shuffled(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const d = Array.from({ length: 100 }, (_, i) => i + 1);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
function deal(t) {
  const d = shuffled(t.seed + t.level * 7919);
  t.hands = Array.from({ length: t.n }, (_, i) => d.slice(i * t.level, (i + 1) * t.level).sort((a, b) => a - b));
  t.top = 0; t.pile = []; t.phase = 'play';
  t.vote = Array(t.n).fill(false); t.ready = Array(t.n).fill(false);
  t.start = t.k;
}
const holders = (s) => s.hands.map((h, i) => (h.length ? i : -1)).filter((i) => i >= 0);
const allEmpty = (s) => s.hands.every((h) => !h.length);

// 이번 단계 카드를 다 냈어요: 마지막 단계면 끝, 아니면 상을 주고 쉬어요
function levelDone(t) {
  t.cleared = t.level;
  if (t.level >= t.max) { t.phase = 'over'; return; }
  const rw = REWARD[t.level] || null;
  let got = null;
  if (rw === 'life' && t.lives < MAX_LIFE) { t.lives++; got = 'life'; }
  if (rw === 'ice' && t.ice < MAX_ICE) { t.ice++; got = 'ice'; }
  t.phase = 'clear'; t.got = got;
  t.ready = Array(t.n).fill(false);
}

// ---------- 화면 모양 ----------
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 칸 색과 같아요
const HEART = (on) => `<svg viewBox="0 0 20 20" class="${on ? '' : 'off'}"><path d="M10 17S2 12 2 7a4 4 0 018-1 4 4 0 018 1c0 5-8 10-8 10z" fill="#ff6b6b"/></svg>`;
const ICE = (on) => `<svg viewBox="0 0 20 20" class="${on ? '' : 'off'}"><path d="M10 1v18M2.2 5.5l15.6 9M2.2 14.5l15.6-9" stroke="#5b9bff" stroke-width="2.4" stroke-linecap="round"/><circle cx="10" cy="10" r="3" fill="#fff" stroke="#5b9bff" stroke-width="2"/></svg>`;
function josa(s, a, b) { // 받침이 있으면 a, 없으면 b (감자가 / 콩떡이)
  s = String(s);
  const c = s.charCodeAt(s.length - 1);
  const jong = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(s);
  return s + (jong ? a : b);
}
// 열받을 때 찍는 스티커 (숫자는 못 알려 줘요). 앞쪽은 그림, 뒤쪽은 글자
const STK = ['🤬', '😡', '💢', '🖕', '😤', '🙄', '👊', '🔥', '💀', '😭', '#@%!', '아오 씨', '야!!!', 'ㅡㅡ', '개빡침', '장난함?', '에휴', '으아악', '쫌!', 'ㄱㄱㄱ', 'ㄴㄴㄴ', 'ㅋㅋㅋ', '헐', 'ㅠㅠ', '제발', '아 진짜', '누구야!', '미안', '나이스'];
const WORD_INK = ['#d81b60', '#c62828', '#e65100', '#212121', '#b71c1c', '#5e2a84', '#455a64', '#c2185b'];
const isWord = (k) => k >= 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
#scorebar{display:none !important}
.nc{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;position:relative;margin-top:8px}
.nc-stat{display:flex;align-items:center;gap:10px;padding:8px 12px;flex:none}
.nc-stat .lv{font:700 16px var(--font);white-space:nowrap}
.nc-stat .lv small{font-weight:400;color:var(--soft);font-size:11px;margin-left:4px}
.nc-stat .r{margin-left:auto;display:flex;gap:12px;align-items:center}
.nc-stat .r span{display:flex;gap:2px;align-items:center}
.nc-stat svg{width:20px;height:20px}
.nc-stat svg.off{opacity:.2;filter:grayscale(1)}
.nc-stat .hit{animation:ncShake .45s 2}
.nc-mates{display:grid;grid-template-columns:repeat(var(--m),1fr);gap:8px;flex:none}
.nc-m{padding:8px 10px;display:flex;align-items:center;gap:8px;position:relative;min-width:0;margin:3px}
.nc-m .f{width:30px;height:30px;border-radius:50%;color:#fff;font:700 13px/30px var(--font);text-align:center;flex:none}
.nc-m .nm{font:700 13px var(--font);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nc-m .nm small{display:block;font-weight:400;color:var(--soft);font-size:11px}
.nc-m.on{background:var(--on)}
.nc-m .tag{position:absolute;left:50%;top:-9px;transform:translateX(-50%);font:700 10px var(--font);background:var(--accent);color:#fff;padding:2px 8px;border-radius:99px;white-space:nowrap}
.nc-m .tag.ok{background:#3cbf7a}.nc-m .tag.ice{background:#5b9bff}
.nc-backs{margin-left:auto;display:flex;padding-left:8px;flex:none}
.nc-backs i{width:20px;height:30px;border-radius:5px;background:linear-gradient(135deg,#5b7cff,#3f5fd8);border:2px solid #fff;box-shadow:0 2px 0 #0002;margin-left:-9px}
.nc-backs b{font:700 11px/30px var(--font);color:var(--soft);margin-left:4px}
.nc-table{flex:1;min-height:150px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:#3fae7d;overflow:hidden;container-type:size}
.nc-table::before{content:"";position:absolute;inset:10px;border-radius:14px;border:3px dashed #ffffff40;pointer-events:none}
.nc-pile{position:relative;height:min(206px,52cqh);aspect-ratio:.73}
.nc-card{position:absolute;inset:0;border-radius:16px;background:#fffdf6;box-shadow:0 6px 0 #0002,inset 0 0 0 3px #f0e4c8;display:flex;align-items:center;justify-content:center;font:700 min(70px,18cqh)/1 var(--font);color:var(--ink)}
.nc-card .c{position:absolute;font-size:min(16px,4.5cqh);color:var(--soft)}
.nc-card .c.tl{left:10%;top:6%}.nc-card .c.br{right:10%;bottom:6%;transform:rotate(180deg)}
.nc-card.u1{transform:rotate(-8deg) translate(-12px,4px);opacity:.9}
.nc-card.u2{transform:rotate(6deg) translate(10px,2px);opacity:.8}
.nc-card.new{animation:ncDrop .28s ease-out}
.nc-empty{position:relative;height:min(206px,52cqh);aspect-ratio:.73;border-radius:16px;border:3px dashed #ffffffaa;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:700 13px var(--font);text-align:center;line-height:1.5}
.nc-who{position:relative;color:#fff;font:700 12px var(--font);margin-top:8px;min-height:1em}
.nc-calm{position:relative;color:#ffffffd8;font:700 13px var(--font);text-align:center}
.nc-calm small{display:block;font-weight:400;font-size:11px;color:#ffffffaa}
.nc-wave{display:flex;gap:5px;justify-content:center;margin-top:6px}
.nc-wave i{width:8px;height:8px;border-radius:50%;background:#fff;opacity:.3;animation:ncWave 1.8s infinite}
.nc-wave i:nth-child(2){animation-delay:.3s}.nc-wave i:nth-child(3){animation-delay:.6s}
.nc-hand{padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px;flex:none}
.nc-hand .hd{display:flex;align-items:baseline;gap:8px;font:700 14px var(--font)}
.nc-hand .hd small{font-weight:400;color:var(--soft);font-size:11px}
.nc-cards{display:flex;gap:min(10px,1.5vw);justify-content:center;align-items:flex-end;height:132px;container-type:inline-size;padding-top:8px}
.nc-hc{flex:0 1 84px;min-width:0;height:112px;border-radius:12px;background:#fffdf6;box-shadow:0 5px 0 #0002,inset 0 0 0 3px #f0e4c8;display:grid;place-items:center;font:700 min(38px,calc(100cqw / var(--n) * .42)) var(--font);color:var(--ink);position:relative;padding:0;transition:transform .12s}
.nc-hc.low{height:120px;box-shadow:0 0 0 4px var(--accent),0 8px 0 #0002;transform:translateY(-6px);cursor:pointer}
.nc-hc.low:active{transform:translateY(-12px)}
.nc-hc.gone{opacity:.25}
.nc-tip{text-align:center;font:700 11px var(--font);color:var(--accent);min-height:14px}
.nc-btns{display:flex;gap:8px}
.nc-b{flex:1;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;gap:6px;font:700 14px var(--font);background:#fff;color:var(--ink);box-shadow:0 0 0 3px var(--ink) inset,0 4px 0 var(--ink);padding:0 8px;white-space:nowrap}
.nc-b small{font-weight:400;font-size:11px;color:var(--soft);overflow:hidden;text-overflow:ellipsis}
.nc-b svg{width:20px;height:20px;flex:none}
.nc-b.ice{background:#e3f4ff}.nc-b.ice.on{background:#5b9bff;color:#fff}.nc-b.ice.on small{color:#e6f0ff}
.nc-b.wait{flex:.5}
.nc-b:disabled{opacity:.4}
.nc-dim{position:absolute;inset:-4px;background:#2f3e6655;z-index:8;border-radius:8px}
.nc-pop{position:absolute;left:14px;right:14px;top:50%;transform:translateY(-50%);padding:18px 16px;text-align:center;z-index:9;margin:0}
.nc-pop h2{font:700 24px var(--font);color:var(--accent);margin:0}
.nc-pop h2.ok{color:#3cbf7a}.nc-pop h2.ice{color:#5b9bff}
.nc-pop p{margin:6px 0 0;font-size:12px;color:var(--soft);line-height:1.6}
.nc-pop p b{color:var(--ink)}
.nc-pop svg{width:16px;height:16px;vertical-align:-3px}
.nc-row{display:flex;gap:10px;justify-content:center;margin:14px 0 22px;align-items:center;flex-wrap:wrap}
.nc-mini{width:48px;height:66px;border-radius:10px;background:#fffdf6;box-shadow:0 3px 0 #0002,inset 0 0 0 2px #f0e4c8;display:grid;place-items:center;font:700 22px var(--font);position:relative;color:var(--ink)}
.nc-mini.bad{box-shadow:0 0 0 3px #ff5c5c,0 3px 0 #0002}
.nc-mini small{position:absolute;bottom:-19px;left:50%;transform:translateX(-50%);font:700 10px var(--font);color:var(--soft);white-space:nowrap}
.nc-go{margin-top:14px;width:100%;height:48px;border-radius:12px;background:var(--accent);color:#fff;font:700 15px var(--font);box-shadow:0 4px 0 #c24f33}
.nc-go:disabled{background:#cfd8ea;box-shadow:0 4px 0 #a9b5cc;color:#fff}
.nc-ready{display:flex;justify-content:center;gap:12px;margin-top:10px;font-size:11px;color:var(--soft);flex-wrap:wrap}
.nc-ready span{display:flex;gap:4px;align-items:center}
.nc-ready i{width:10px;height:10px;border-radius:50%;background:#cfd8ea}
.nc-ready i.on{background:#3cbf7a}
.nc-flash{z-index:10}
.nc-trayw{position:relative;flex:none;padding:0;overflow:hidden}
.nc-tray{display:flex;gap:6px;padding:6px 8px;overflow-x:auto;scrollbar-width:none;align-items:center;scroll-behavior:smooth}
.nc-ar{position:absolute;top:0;bottom:0;width:38px;display:grid;place-items:center;font:700 15px var(--font);color:#fff;z-index:2;padding:0}
.nc-ar b{width:26px;height:26px;border-radius:50%;background:var(--accent);display:grid;place-items:center;box-shadow:0 2px 0 #0003}
.nc-ar.l{left:0;background:linear-gradient(90deg,#fff 55%,#fff0)}
.nc-ar.r{right:0;background:linear-gradient(270deg,#fff 55%,#fff0)}
.nc-ar[hidden]{display:none}
.nc-vote{position:absolute;left:12px;right:12px;top:12px;z-index:5;background:#e3f4ff;border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 0 0 3px #5b9bff,0 6px 0 #0003;animation:ncPop .35s ease-out,ncGlow 1.2s ease-in-out .35s infinite}
.nc-vote>svg{width:34px;height:34px;flex:none;animation:ncSpin 3s linear infinite}
.nc-vote .t{flex:1;min-width:0;font:700 14px/1.35 var(--font);color:#2f3e66}
.nc-vote .t small{display:block;font-weight:400;font-size:11px;color:#4a6aa8}
.nc-vote button{flex:none;height:40px;padding:0 12px;border-radius:10px;background:#5b9bff;color:#fff;font:700 14px var(--font);box-shadow:0 3px 0 #3a6fd0}
.nc-vote button.off{background:#fff;color:#5b9bff;box-shadow:0 0 0 2px #5b9bff inset,0 3px 0 #3a6fd0}
.nc-b.ice.on svg path,.nc-b.ice.on svg circle{stroke:#fff}
.nc-b.ice.on svg circle{fill:#5b9bff}
.nc-b.ice.call{animation:ncGlow 1.2s ease-in-out infinite}
@keyframes ncPop{0%{transform:translateY(-30px) scale(.8);opacity:0}70%{transform:translateY(4px) scale(1.03)}}
@keyframes ncGlow{50%{box-shadow:0 0 0 3px #5b9bff,0 0 0 9px #5b9bff55,0 6px 0 #0003}}
@keyframes ncSpin{to{transform:rotate(360deg)}}
.nc-tray::-webkit-scrollbar{display:none}
.nc-tray button{flex:none;height:34px;min-width:34px;padding:0 6px;border-radius:10px;background:#f1f4fa;font:22px/1 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif}
.nc-tray button.w{font:900 13px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:var(--ink2,#c62828);padding:0 9px}
.nc-tray button.on{background:#ffd9cf;box-shadow:0 0 0 3px var(--accent)}
.nc-tray .lb{flex:none;font:700 11px var(--font);color:var(--soft);white-space:nowrap;padding-right:2px}
.nc-tray.sel .lb{color:var(--accent)}
.nc-stk{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
.nc-st{position:absolute;width:0;height:0}
.nc-st span{position:absolute;left:0;top:0;transform:translate(-50%,-50%) rotate(var(--r));font:46px/1 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;animation:ncStamp 1.2s ease-out forwards;filter:drop-shadow(0 3px 0 #0003)}
.nc-st span.w{font:900 26px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:var(--ink2);white-space:nowrap;letter-spacing:-1px;-webkit-text-stroke:5px #fff;paint-order:stroke fill;filter:drop-shadow(0 3px 0 #0003)}
.nc-st i{position:absolute;left:0;top:0;transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;border:3px solid var(--pc);opacity:0;animation:ncRing .5s ease-out}
@keyframes ncStamp{0%{scale:2.2;opacity:0}12%{scale:.9;opacity:1}20%{scale:1.08}26%{scale:1;translate:-3px 0}32%{translate:3px 0}38%{translate:0 0}80%{opacity:1}100%{opacity:0;scale:1.1}}
@keyframes ncRing{0%{opacity:.9;scale:.4}100%{opacity:0;scale:1.4}}
@keyframes ncDrop{from{transform:translateY(40px) scale(.9);opacity:.4}}
@keyframes ncShake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@keyframes ncWave{50%{opacity:.9}}
`;

export default {
  id: 'nunchi',
  name: '눈치 데구리',
  desc: '말없이 눈치로! 작은 숫자 카드부터 다 같이 하나씩 내요',
  author: '지현',
  minutes: '15분',
  players: { min: 2, max: 3 },
  rules: [
    '2~3명이 한 팀이에요. 방을 만들어 방 번호를 알려 주거나, 데구리들이랑 연습해요.',
    '카드는 1부터 100까지예요. 1단계엔 각자 1장, 2단계엔 2장… 단계마다 한 장씩 더 받아요. (3명은 10단계, 2명은 12단계까지)',
    '차례가 없어요! 셋 중 제일 작은 수부터 한 장씩 가운데에 내야 해요. 내 카드는 늘 제일 작은 것부터 나가요.',
    '숫자는 말하면 안 돼요. 게임 중엔 대화가 잠기고, 단계 사이에만 열려요. 기다리는 시간으로 눈치를 봐요.',
    '더 작은 카드가 남아 있는데 큰 수를 내면 목숨이 하나 줄어요. 그보다 작은 카드는 다 버리고 이어서 해요.',
    '열받으면 스티커(🤬 · 💢 · #@%! · 아오 씨…)를 골라 화면 아무 데나 막 눌러요. 친구 화면에도 쾅 찍히고 1초 뒤에 사라져요. 숫자를 알려 주는 건 안 돼요!',
    '얼음!: 카드가 있는 사람이 다 누르면 각자 제일 작은 카드를 한 장씩 버려요. 다시 누르면 취소돼요.',
    '잠깐!: 누가 누르면 멈춰요. 다 "준비"를 누르면 다시 시작해요. 숨 한번 고르고 싶을 때 써요.',
    '처음엔 목숨이 사람 수만큼, 얼음이 1개예요. 2·5·8단계를 깨면 얼음, 3·6·9단계를 깨면 목숨을 하나씩 받아요.',
    '목숨이 다 떨어지면 끝나요. 몇 단계까지 깼는지가 순위표에 올라가요.',
  ],
  score: { label: '깬 단계', order: 'high', format: (v) => v + '단계' },
  thumb() {
    const c = (n, rot, x) => `<div style="position:absolute;left:${x}px;top:10px;width:30px;height:42px;background:#fffdf6;border-radius:6px;box-shadow:0 0 0 2px #f0e4c8 inset,0 2px 0 #0003;display:grid;place-items:center;font:700 14px/1 Galmuri11,monospace;color:#2f3e66;transform:rotate(${rot}deg)">${n}</div>`;
    return `<div style="position:relative;width:66px;height:62px;background:#3fae7d;border-radius:10px">${c(12, -10, 6)}${c(37, 8, 30)}</div>`;
  },

  setup(n, rng) {
    const t = { n, seed: Math.floor(rng() * 2147483647), max: LEVELS[n] || 10, level: 1, lives: n, ice: 1, cleared: 0, k: 0, ev: null, got: null, by: -1 };
    deal(t);
    return t;
  },
  current(s) { return s.phase === 'over' ? -1 : 0; },
  // 동시에 하는 게임: 게임 중엔 카드가 있는 사람, 쉬는 중엔 아직 준비 안 한 사람
  actors(s) {
    if (s.phase === 'play') return holders(s);
    if (s.phase === 'pause' || s.phase === 'clear') return s.ready.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
    return [];
  },

  // action: { t:'p' } 제일 작은 카드 내기 · { t:'i', off? } 얼음 누르기/취소 · { t:'w' } 잠깐 · { t:'r' } 준비
  play(s, p, a) {
    if (!s || s.phase === 'over' || !a || typeof a !== 'object' || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
    if (a.t === 'p') {
      if (s.phase !== 'play' || !s.hands[p].length) return null;
      const t = structuredClone(s);
      const c = t.hands[p].shift();
      const lost = [];
      t.hands.forEach((h, q) => { while (h.length && h[0] < c) lost.push({ p: q, c: h.shift() }); });
      t.top = c;
      t.pile.push({ p, c });
      if (t.pile.length > 3) t.pile.shift();
      t.vote = Array(t.n).fill(false);
      t.k++;
      if (lost.length) { t.lives--; t.ev = { k: t.k, type: 'miss', p, c, lost }; } else t.ev = { k: t.k, type: 'play', p, c };
      if (t.lives <= 0) { t.lives = 0; t.phase = 'over'; return t; }
      if (allEmpty(t)) levelDone(t);
      return t;
    }
    if (a.t === 'i') {
      if (s.phase !== 'play' || !s.hands[p].length) return null;
      if (a.off) {
        if (!s.vote[p]) return null;
        const t = structuredClone(s); t.vote[p] = false; t.k++; return t;
      }
      if (s.vote[p] || s.ice <= 0) return null;
      const t = structuredClone(s);
      t.vote[p] = true; t.k++;
      if (holders(t).every((i) => t.vote[i])) {
        const out = [];
        t.hands.forEach((h, q) => { if (h.length) out.push({ p: q, c: h.shift() }); });
        t.ice--;
        t.top = Math.max(t.top, ...out.map((o) => o.c));
        t.vote = Array(t.n).fill(false);
        t.ev = { k: t.k, type: 'ice', out };
        if (allEmpty(t)) levelDone(t);
      }
      return t;
    }
    if (a.t === 'w') {
      if (s.phase !== 'play') return null;
      const t = structuredClone(s);
      t.phase = 'pause'; t.by = p; t.ready = Array(t.n).fill(false); t.vote = Array(t.n).fill(false); t.k++;
      t.ev = { k: t.k, type: 'pause', p };
      return t;
    }
    if (a.t === 'r') {
      if ((s.phase !== 'pause' && s.phase !== 'clear') || s.ready[p]) return null;
      const t = structuredClone(s);
      t.ready[p] = true; t.k++;
      if (t.ready.every(Boolean)) {
        if (t.phase === 'pause') { t.phase = 'play'; t.ready = Array(t.n).fill(false); t.start = t.k; }
        else { t.level++; t.got = null; deal(t); }
        t.ev = { k: t.k, type: 'go' };
      }
      return t;
    }
    return null;
  },
  // 협동이라 다 같이 끝나요. 한 단계라도 깼으면 모두 이긴 걸로 치고, 깬 단계 수가 점수예요
  result(s) {
    if (s.phase !== 'over') return null;
    return { winners: s.cleared > 0 ? Array.from({ length: s.n }, (_, i) => i) : [], scores: Array(s.n).fill(s.cleared) };
  },
  points(s, i) { return s.hands[i].length + '장'; },

  // 데구리 팀원: 쉬는 중이면 준비, 누가 얼음을 누르면 따라 누르고, 아니면 (기다린 뒤) 제일 작은 카드를 내요
  bot(s, p) {
    if (s.phase === 'pause' || s.phase === 'clear') return s.ready[p] ? null : { t: 'r' };
    if (s.phase !== 'play' || !s.hands[p].length) return null;
    if (s.vote.some(Boolean)) return s.vote[p] ? null : { t: 'i' };
    return { t: 'p' };
  },
  // 데구리가 기다리는 시간: 가운데 수와 내 카드 차이가 클수록 오래 기다려요(사람처럼 조금씩 틀려요)
  botDelay(s, p, r) {
    if (s.phase !== 'play') return 1400 + r() * 1600;
    if (s.vote.some(Boolean)) return 1300 + r() * 900;
    const gap = s.hands[p][0] - s.top;
    return Math.max(400, 500 + gap * 240 * (0.7 + r() * 0.6) + (r() - 0.5) * 1400 + (s.k === s.start ? 1800 : 0));
  },
  botKey(s) { return s.k + s.phase; },

  // ---------- 화면 ----------
  view(ctx) {
    const me = ctx.me;
    const names = ctx.names;
    ctx.board.innerHTML = `<style>${CSS}</style><div class="nc">
      <div class="pb nc-stat"></div><div class="nc-mates"></div>
      <div class="pb nc-table"></div>
      ${me >= 0 ? `<div class="pb nc-trayw"><button type="button" class="nc-ar l" data-ar="-1" hidden><b>◀</b></button><div class="nc-tray"><span class="lb">열받으면 →</span>${STK.map((t, k) => `<button type="button" data-k="${k}"${isWord(k) ? ` class="w" style="--ink2:${WORD_INK[k % WORD_INK.length]}"` : ''}>${esc(t)}</button>`).join('')}</div><button type="button" class="nc-ar r" data-ar="1"><b>▶</b></button></div>` : ''}
      ${me >= 0 ? `<div class="pb nc-hand"><div class="hd">내 카드 <small>제일 작은 수부터 나가요</small></div><div class="nc-cards"></div><div class="nc-tip"></div>
        <div class="nc-btns"><button class="nc-b ice" type="button" data-a="ice"></button><button class="nc-b wait" type="button" data-a="wait">✋ 잠깐!</button></div></div>` : ''}
      <div class="nc-over"></div><div class="nc-flash"></div><div class="nc-stk"></div></div>`;
    const root = ctx.board.querySelector('.nc');
    const $ = (sel) => root.querySelector(sel);
    let restAt = 0, prevVotes = 0;
    let S = null, lastK = -1, playedAt = 0, busy = false, flashTimer = 0, lastLives = -1;
    const nm = (p) => esc(names[p] || '?');

    let stkSel = -1, nid = 0, out = [];
    const seen = {};
    root.addEventListener('click', async (e) => {
      if (me >= 0 && S) {
        const ar = e.target.closest('[data-ar]');
        if (ar) { const tr = $('.nc-tray'); tr.scrollLeft += +ar.dataset.ar * tr.clientWidth * 0.7; return; }
        const kb = e.target.closest('[data-k]');
        if (kb) { setStk(stkSel === +kb.dataset.k ? -1 : +kb.dataset.k); return; }
        // 스티커를 골랐으면 버튼·카드 말고 아무 데나 눌러서 찍어요 (연타 가능)
        if (stkSel >= 0 && !e.target.closest('[data-a="card"],[data-a="ice"],[data-a="wait"],[data-a="ready"],.nc-trayw')) {
          const r = root.getBoundingClientRect();
          const x = Math.max(2, Math.min(98, Math.round(((e.clientX - r.left) / r.width) * 100)));
          const y = Math.max(2, Math.min(98, Math.round(((e.clientY - r.top) / r.height) * 100)));
          stamp(me, stkSel, x, y);
          share(stkSel, x, y);
          return;
        }
      }
      const el = e.target.closest('[data-a]');
      if (!el || !S || me < 0) return;
      const a = el.dataset.a;
      if (a === 'card') {
        if (!el.classList.contains('low')) { ctx.toast('제일 작은 카드부터 나가요'); return; }
        return playLow();
      }
      if (a === 'ice') { ctx.send(S.vote[me] ? { t: 'i', off: 1 } : { t: 'i' }, { quiet: true }); return; }
      if (a === 'wait') { ctx.send({ t: 'w' }, { quiet: true }); return; }
      if (a === 'ready') { el.disabled = true; ctx.send({ t: 'r' }, { quiet: true }); return; }
      if (a === 'close') { hideFlash(); }
    });
    function setStk(k) {
      stkSel = k;
      const tr = $('.nc-tray');
      tr.classList.toggle('sel', k >= 0);
      tr.querySelector('.lb').textContent = k >= 0 ? '아무 데나 쾅!' : '열받으면 →';
      tr.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
    }
    // 스티커 한 장: p가 (x%, y%)에 찍은 것. 1.2초 뒤에 사라져요
    function stamp(p, k, x, y) {
      const layer = $('.nc-stk');
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'nc-st';
      el.style.left = x + '%'; el.style.top = y + '%';
      el.innerHTML = `<i style="--pc:${FACES[p % FACES.length]}"></i><span${isWord(k) ? ' class="w"' : ''} style="--r:${Math.round(Math.random() * 30 - 15)}deg;--ink2:${WORD_INK[k % WORD_INK.length]}">${esc(STK[k])}</span>`;
      layer.appendChild(el);
      while (layer.children.length > 40) layer.firstChild.remove();
      setTimeout(() => el.remove(), 1250);
      if (p !== me) ctx.sound('tap');
    }
    // 친구 폰에 보내기: 0.25초마다 한 번 묶어서 가니까, 1.2초 안에 찍은 것들을 같이 보내요
    function share(k, x, y) {
      const now = Date.now();
      out = out.filter((o) => now - o.at < 1200).slice(-11);
      out.push({ at: now, v: [++nid, k, x, y] });
      ctx.peek({ st: out.map((o) => o.v) });
    }
    function received(p, d) {
      if (!Number.isInteger(p) || p < 0 || p >= names.length || p === me || !d || !Array.isArray(d.st)) return;
      const ok = (v) => Array.isArray(v) && v.length === 4 && v.every(Number.isInteger) && v[0] > (seen[p] || 0) && v[1] >= 0 && v[1] < STK.length && v[2] >= 0 && v[2] <= 100 && v[3] >= 0 && v[3] <= 100;
      const fresh = d.st.filter(ok).slice(-12);
      if (!fresh.length) return;
      seen[p] = Math.max(...fresh.map((v) => v[0]));
      fresh.forEach((v, i) => setTimeout(() => stamp(p, v[1], v[2], v[3]), i * (240 / fresh.length)));
    }
    async function playLow() {
      if (busy || S.phase !== 'play' || !S.hands[me].length) return;
      busy = true;
      ctx.sound('flip');
      await ctx.send({ t: 'p' }, { quiet: true });
      ctx.later(350, () => { busy = false; });
    }
    // 컴퓨터: 스페이스로 내기, 쉬는 화면에서는 시작·준비 (입력칸에 있을 땐 빼고)
    const onKey = (e) => {
      if (e.code !== 'Space' || me < 0 || !S) return;
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
      if (!ctx.board.isConnected || ctx.board.closest('[hidden]')) return;
      e.preventDefault();
      if (S.phase === 'clear' || S.phase === 'pause') {
        // 카드를 연타하다 바로 넘어가지 않게, 쉬는 화면이 뜨고 0.8초 뒤부터 받아요
        if (e.repeat || S.ready[me] || Date.now() - restAt < 800) return;
        const b = $('[data-a="ready"]:not([disabled])');
        if (b) { b.disabled = true; ctx.send({ t: 'r' }, { quiet: true }); }
        return;
      }
      playLow();
    };
    document.addEventListener('keydown', onKey);
    // 스티커 줄: 양옆 화살표, 마우스 휠로도 옆으로 넘겨요
    const tray = $('.nc-tray');
    if (tray) {
      const arrows = () => {
        root.querySelector('.nc-ar.l').hidden = tray.scrollLeft < 4;
        root.querySelector('.nc-ar.r').hidden = tray.scrollLeft + tray.clientWidth > tray.scrollWidth - 4;
      };
      tray.addEventListener('scroll', arrows, { passive: true });
      tray.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tray.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      requestAnimationFrame(arrows);
    }
    // 'N초 전'을 계속 고쳐요
    const tick = setInterval(() => { if (S) drawWho(); }, 500);

    function drawStat() {
      const st = $('.nc-stat');
      const lifeSlots = Math.max(S.n, S.lives), iceSlots = Math.max(1, S.ice);
      st.innerHTML = `<span class="lv">${S.level}단계<small>각자 ${S.level}장 · ${S.max}단계까지</small></span>
        <div class="r"><span class="lf">${Array.from({ length: lifeSlots }, (_, i) => HEART(i < S.lives)).join('')}</span><span>${Array.from({ length: iceSlots }, (_, i) => ICE(i < S.ice)).join('')}</span></div>`;
      if (lastLives >= 0 && S.lives < lastLives) { const lf = st.querySelector('.lf'); lf.classList.add('hit'); }
      lastLives = S.lives;
    }
    function drawMates() {
      const others = names.map((_, i) => i).filter((i) => i !== me);
      const box = $('.nc-mates');
      box.style.setProperty('--m', others.length);
      box.innerHTML = others.map((i) => {
        const n = S.hands[i].length;
        let tag = '';
        if (S.phase === 'play' && S.vote[i]) tag = '<span class="tag ice">얼음!</span>';
        else if (S.phase === 'pause' && S.by === i) tag = '<span class="tag">잠깐!</span>';
        else if ((S.phase === 'pause' || S.phase === 'clear') && S.ready[i]) tag = '<span class="tag ok">준비</span>';
        const backs = '<i></i>'.repeat(Math.min(n, 6)) + (n > 6 ? `<b>+${n - 6}</b>` : '');
        return `<div class="pb nc-m${tag ? ' on' : ''}">${tag}<span class="f" style="background:${FACES[i % FACES.length]}">${ctx.isBot(i) ? '데' : nm(i)[0]}</span>
          <div class="nm">${nm(i)}<small>${n ? n + '장 남음' : '다 냈어요'}</small></div><div class="nc-backs">${backs}</div></div>`;
      }).join('');
    }
    function card(c, cls) { return `<div class="nc-card ${cls}"><span class="c tl">${c}</span>${c}<span class="c br">${c}</span></div>`; }
    function drawTable(fresh) {
      const tb = $('.nc-table');
      const pile = S.pile;
      let h;
      if (!pile.length) h = `<div class="nc-empty">${S.level}단계<br><small style="font-weight:400">제일 작은 수부터</small></div>`;
      else h = `<div class="nc-pile">${pile.map((o, i) => card(o.c, i === pile.length - 1 ? (fresh ? 'new' : '') : pile.length - 1 - i === 1 ? 'u1' : 'u2')).join('')}</div>`;
      tb.innerHTML = `${h}<div class="nc-who"></div><div class="nc-calm">${S.phase === 'play' ? (pile.length ? '조용히… 다음은 누구일까요' : '시작! 누가 제일 작을까요') : ''}<small>${S.phase === 'play' ? '숫자를 말하면 안 돼요' : ''}</small>${S.phase === 'play' ? '<div class="nc-wave"><i></i><i></i><i></i></div>' : ''}</div>${voteHTML()}`;
      drawWho();
    }
    // 누가 얼음을 누르면 판 위에 크게 알려요. 같이 누르기 / 취소 버튼도 여기에
    function voteHTML() {
      if (S.phase !== 'play' || !S.vote.some(Boolean)) return '';
      const who = S.vote.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      const total = holders(S).length;
      const others = who.filter((i) => i !== me).map((i) => nm(i));
      const meIn = me >= 0 && S.vote[me], canJoin = me >= 0 && S.hands[me].length && !meIn;
      const title = others.length ? `${others.join(', ')}${josa(names[who.filter((i) => i !== me).slice(-1)[0]], '이', '가').slice(-1)} 얼음! 하재요` : '얼음! 하자고 했어요';
      const sub = meIn ? `친구들을 기다려요 · ${who.length}/${total}명` : `${who.length}/${total}명 · 다 누르면 제일 작은 카드 버리기`;
      return `<div class="nc-vote">${ICE(true)}<div class="t">${title}<small>${sub}</small></div>${canJoin ? '<button type="button" data-a="ice">나도 얼음!</button>' : meIn ? '<button type="button" class="off" data-a="ice">취소</button>' : ''}</div>`;
    }
    function drawWho() {
      const w = $('.nc-who');
      if (!w) return;
      const last = S.pile[S.pile.length - 1];
      if (!last) { w.textContent = ''; return; }
      const sec = Math.floor((Date.now() - playedAt) / 1000);
      w.textContent = `${last.p === me ? '내가' : josa(names[last.p], '이', '가')} 냈어요${S.phase === 'play' ? ` · ${sec < 1 ? '방금' : sec + '초 전'}` : ''}`;
    }
    function drawHand() {
      if (me < 0) return;
      const h = S.hands[me];
      const cs = $('.nc-cards');
      cs.style.setProperty('--n', Math.max(3, h.length));
      cs.innerHTML = h.length ? h.map((c, i) => `<button type="button" class="nc-hc${i === 0 && S.phase === 'play' ? ' low' : ''}" data-a="card">${c}</button>`).join('')
        : `<div style="align-self:center;color:var(--soft);font-size:12px">${S.phase === 'play' ? '다 냈어요! 친구들을 기다려요' : ''}</div>`;
      $('.nc-tip').textContent = h.length && S.phase === 'play' ? (matchMedia('(pointer:fine)').matches ? '▲ 눌러서 내기 (스페이스)' : '▲ 눌러서 내기') : '';
      const holdersN = holders(S).length, votes = S.vote.filter(Boolean).length;
      const ib = $('.nc-b.ice');
      ib.classList.toggle('on', !!S.vote[me]);
      ib.classList.toggle('call', S.phase === 'play' && !S.vote[me] && votes > 0 && h.length > 0);
      ib.disabled = S.phase !== 'play' || !h.length || (S.ice <= 0 && !S.vote[me]);
      ib.innerHTML = `${ICE(true)} ${S.vote[me] ? '얼음 취소' : '얼음!'} <small>${votes ? `${votes}/${holdersN}명 눌렀어요` : S.ice > 0 ? '다 같이 제일 작은 카드 버리기' : '얼음이 없어요'}</small>`;
      $('[data-a="wait"]').disabled = S.phase !== 'play';
    }
    function readyDots() {
      return `<div class="nc-ready">${names.map((n, i) => `<span><i class="${S.ready[i] ? 'on' : ''}"></i>${esc(n)}</span>`).join('')}</div>`;
    }
    // 쉬는 화면(단계 성공 · 잠깐)
    function drawOver() {
      const o = $('.nc-over');
      if (S.phase === 'clear') {
        const got = S.got === 'life' ? `상으로 <b>목숨 하나</b>가 생겼어요 ${HEART(true)}` : S.got === 'ice' ? `상으로 <b>얼음 하나</b>가 생겼어요 ${ICE(true)}` : '다음 단계는 한 장 더!';
        o.innerHTML = `<div class="nc-dim"></div><div class="pb nc-pop"><h2 class="ok">${S.level}단계 성공!</h2><p>${got}</p>
          ${ctx.chat ? '<p>지금은 대화가 열렸어요 · 머리글 💬</p>' : ''}
          ${me >= 0 ? `<button class="nc-go" type="button" data-a="ready"${S.ready[me] ? ' disabled' : ''}>${S.ready[me] ? '친구들을 기다려요…' : `${S.level + 1}단계 시작${matchMedia('(pointer:fine)').matches ? ' (스페이스)' : ''}`}</button>` : ''}
          ${readyDots()}<p style="font-size:11px">다 준비되면 시작해요</p></div>`;
      } else if (S.phase === 'pause') {
        o.innerHTML = `<div class="nc-dim"></div><div class="pb nc-pop"><h2>✋ 잠깐!</h2><p>${S.by === me ? '내가' : `<b>${josa(nm(S.by), '이', '가')}</b>`} 멈췄어요. 숨 한번 고르고, 다 준비되면 다시 해요</p>
          ${me >= 0 ? `<button class="nc-go" type="button" data-a="ready"${S.ready[me] ? ' disabled' : ''}>${S.ready[me] ? '친구들을 기다려요…' : `준비됐어요${matchMedia('(pointer:fine)').matches ? ' (스페이스)' : ''}`}</button>` : ''}${readyDots()}</div>`;
      } else o.innerHTML = '';
    }
    // 잠깐 뜨는 알림(틀림 · 얼음)
    function flash(html, ms) {
      const f = $('.nc-flash');
      f.innerHTML = `<div class="pb nc-pop" data-a="close" style="z-index:10">${html}</div>`;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(hideFlash, ms);
    }
    function hideFlash() { const f = $('.nc-flash'); if (f) f.innerHTML = ''; }
    function showEvent(ev) {
      if (!ev) return;
      if (ev.type === 'miss') {
        ctx.sound('bad');
        const lost = ev.lost.slice().sort((a, b) => a.c - b.c);
        flash(`<h2>앗! 순서가 꼬였어요</h2><p>${ev.p === me ? '내가' : `<b>${josa(nm(ev.p), '이', '가')}</b>`} <b>${ev.c}</b>${josa(ev.c, '을', '를').slice(-1)} 냈는데, 더 작은 카드가 남아 있었어요</p>
          <div class="nc-row"><div class="nc-mini bad">${ev.c}<small>${ev.p === me ? '나' : nm(ev.p)}</small></div><span style="font:700 18px var(--font);color:var(--soft)">&gt;</span>${lost.map((o) => `<div class="nc-mini">${o.c}<small>${o.p === me ? '나' : nm(o.p)}</small></div>`).join('')}</div>
          <p>${HEART(true)} ${S.phase === 'over' ? '목숨이 다 떨어졌어요' : `목숨 하나 잃었어요 · ${ev.c}보다 작은 카드는 버리고 이어서 해요`}</p>`, 3000);
      } else if (ev.type === 'ice') {
        ctx.sound('roll');
        flash(`<h2 class="ice">얼음!</h2><p>각자 제일 작은 카드를 버렸어요</p>
          <div class="nc-row">${ev.out.slice().sort((a, b) => a.c - b.c).map((o) => `<div class="nc-mini">${o.c}<small>${o.p === me ? '나' : nm(o.p)}</small></div>`).join('')}</div>`, 2400);
      } else if (ev.type === 'go') hideFlash();
    }

    return {
      draw(s) {
        const first = !S;
        const prevTop = S ? S.pile[S.pile.length - 1] : null, prevPhase = S ? S.phase : '';
        S = s;
        const top = S.pile[S.pile.length - 1];
        const fresh = !first && !!top && (!prevTop || top.c !== prevTop.c);
        if (first || fresh || !top) playedAt = Date.now();
        if (S.phase === 'clear' && prevPhase && prevPhase !== 'clear') ctx.sound('good');
        if ((S.phase === 'clear' || S.phase === 'pause') && S.phase !== prevPhase) restAt = Date.now();
        drawStat(); drawMates(); drawTable(fresh); drawHand(); drawOver();
        if (prevVotes === 0 && S.phase === 'play' && S.vote.some((v, i) => v && i !== me)) ctx.sound('good');
        prevVotes = S.phase === 'play' ? S.vote.filter(Boolean).length : 0;
        if (S.ev && S.ev.k !== lastK) { if (!first) showEvent(S.ev); lastK = S.ev.k; }
        if (ctx.chat) ctx.chat.lock(S.phase === 'play' || S.phase === 'pause' ? '게임 중엔 말 못 해요 · 단계 사이에 열려요' : null);
      },
      peek: received,
      dispose() { clearInterval(tick); clearTimeout(flashTimer); document.removeEventListener('keydown', onKey); },
    };
  },
};
