// 오르락내리락: 친구들(2~3명)이 한 팀이 되어 숫자 카드 2~99를 더미 네 개에 모두 내 보는 협동 카드 게임이에요.
// ▲ 오름 더미 두 개(1에서 시작)에는 더 큰 수만, ▼ 내림 더미 두 개(100에서 시작)에는 더 작은 수만 내요.
// 딱 10 차이 나는 카드는 거꾸로 낼 수 있어요(되돌리기). 숫자는 말하면 안 되고, 더미에 신호 칩만 올려요.
// 친구랑 하는 게임이라 규칙은 화면과 상관없는 순수 함수로 써요(docs/게임-만들기.md 6번).
// 화면은 판 안을 나무 책상으로 그리고, 바깥 색은 ctx.theme으로 나무색에 맞춰요.

const TOTAL = 98;                       // 2~99
const UP = [true, true, false, false];  // 더미 0·1은 오름, 2·3은 내림
const HAND = { 2: 7, 3: 6 };            // 사람 수별 손패 장수
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 칸 색과 같아요

// ---------- 규칙 (순수 함수) ----------
const legal = (i, top, c) => (UP[i] ? c > top || c === top - 10 : c < top || c === top + 10);
const isBack = (i, top, c) => (UP[i] ? c < top : c > top);
const need = (s) => (s.deck.length ? 2 : 1);
const cardsLeft = (s) => s.deck.length + s.hands.reduce((a, h) => a + h.length, 0);
const canMove = (s, h) => h.some((c) => s.piles.some((t, i) => legal(i, t, c)));

// 끝났는지 보기: 다 냈거나, 차례인 사람이 내야 할 만큼 못 내면 끝이에요 (새로 만든 상태 t만 고쳐요)
function settle(t) {
  const left = cardsLeft(t);
  if (left === 0) { t.over = true; t.left = 0; return t; }
  const h = t.hands[t.turn];
  if (t.played < need(t) && h.length && !canMove(t, h)) { t.over = true; t.left = left; }
  return t;
}

// 데구리가 아끼고 싶은 더미: 되돌리기 카드나 아주 가까운 카드(3 이내)가 있으면 ✋
function wantSignals(s, p) {
  return s.piles.map((top, i) => (s.hands[p].some((c) => legal(i, top, c) && (isBack(i, top, c) || Math.abs(c - top) <= 3)) ? 'no' : ''));
}

// ---------- 화면에서 쓰는 작은 도구 ----------
const pileName = (i) => (UP[i] ? '▲ 오름 더미' : '▼ 내림 더미');
function josa(s, a, b) { // 받침이 있으면 a, 없으면 b (민지가 / 진이, 46을 / 45를)
  s = String(s);
  const c = s.charCodeAt(s.length - 1);
  const jong = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[013678]$/.test(s);
  return s + (jong ? a : b);
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 숫자 색: 작은 수 청록 → 가운데 호박색 → 큰 수 진홍
function heat(n) {
  const st = [[2, [15, 111, 128]], [50, [154, 106, 12]], [99, [168, 32, 42]]];
  const [a, b] = n <= 50 ? [st[0], st[1]] : [st[1], st[2]];
  const t = (Math.min(99, Math.max(2, n)) - a[0]) / (b[0] - a[0]);
  return 'rgb(' + a[1].map((v, i) => Math.round(v + (b[1][i] - v) * t)).join(',') + ')';
}
const face = (n, cls = '', style = '', attr = '') =>
  `<div class="uk-cf ${cls}" style="--h:${heat(n)};${style}"${attr}><i class="tl">${n}</i><b>${n}</b><i class="br">${n}</i></div>`;
// 신호 그림 (머티리얼 아이콘, Apache 2.0)
const SV = {
  no: '<svg viewBox="0 0 24 24"><path d="M23 5.5V20c0 2.2-1.8 4-4 4h-7.3c-1.08 0-2.1-.43-2.85-1.19L1 14.83s1.26-1.23 1.3-1.25c.22-.19.49-.29.79-.29.22 0 .42.06.6.16.04.01 4.31 2.46 4.31 2.46V4c0-.83.67-1.5 1.5-1.5S11 3.17 11 4v7h1V1.5c0-.83.67-1.5 1.5-1.5S15 .67 15 1.5V11h1V2.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5V11h1V5.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5z"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
};
const chip = (color, kind = '', cls = '') => `<span class="uk-tok ${cls}" style="--pc:${color}">${kind ? SV[kind] : ''}</span>`;
const grade = (left) => (left === 0 ? '완벽해!' : left <= 10 ? '대단해!' : left <= 20 ? '잘했어!' : left <= 35 ? '괜찮았어' : '다음엔 더 잘할 수 있어');

// 바깥 화면 색 (게임 화면에 있는 동안만, 나가면 엔진이 되돌려요)
const THEME = {
  '--bg': '#c49a6c', '--check': 'transparent', '--card': '#fffaf0', '--ink': '#3a2618', '--soft': '#8b6b52',
  '--shade': '#8a5f3c', '--chip': '#f6e6c8', '--line': '#ead8b8', '--accent': '#c0392b', '--on': '#ffe1a6',
};
// 판 안 모양 (uk- 로 시작하는 것만 꾸며요)
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
.uk-desk{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;gap:10px;padding:12px 10px 8px;border-radius:18px;overflow:hidden;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:#fff3df;
  background:linear-gradient(180deg,#7b4f33 0%,#6a4229 100%);box-shadow:inset 0 0 0 3px #4a2f1d,inset 0 0 40px rgba(0,0,0,.35),0 5px 0 #8a5f3c}
.uk-desk::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.38;mix-blend-mode:multiply;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='w'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.004 .09' numOctaves='3' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .2 0 0 0 0 .1 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23w)'/%3E%3C/svg%3E")}
.uk-desk>*{position:relative}
.uk-desk button{font-family:inherit;cursor:pointer}
.uk-msg{flex:none;display:flex;align-items:center;gap:10px;padding:8px 12px 8px 8px;border-radius:4px;transform:rotate(-.5deg);
  background:linear-gradient(170deg,#fffaf0,#f3e8d4);color:#3a2618;box-shadow:0 6px 14px rgba(0,0,0,.3)}
.uk-msg .m{flex:none;width:36px;height:36px;display:grid;place-items:center}
.uk-msg b{display:block;font-size:15px;line-height:1.35;font-weight:800}
.uk-msg span{display:block;font-size:12.5px;line-height:1.4;color:rgba(58,38,24,.66)}
.uk-piles{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding-top:30px}
.uk-pile{position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer}
.uk-mat{width:100%;aspect-ratio:72/102;border-radius:10px;box-shadow:inset 0 0 0 1.5px rgba(255,236,200,.24);display:grid;place-items:center;position:relative}
.uk-pile.can .uk-mat{box-shadow:inset 0 0 0 2px #e0533f,0 0 18px rgba(224,83,63,.5)}
.uk-lab{margin-top:7px;font-size:11.5px;font-weight:700;letter-spacing:.2px;color:rgba(255,240,215,.9);white-space:nowrap}
.uk-lab em{font-style:normal;color:#ffd9a8}
.uk-cf{position:relative;border-radius:7px;background:linear-gradient(155deg,#fffdf8 0%,#f5eee0 60%,#ece3d1 100%);color:var(--h);display:grid;place-items:center;
  box-shadow:0 0 0 1px rgba(40,25,15,.25),0 3px 6px rgba(0,0,0,.35)}
.uk-cf::before{content:"";position:absolute;inset:5px;border:1.5px solid var(--h);opacity:.28;border-radius:4px}
.uk-cf b{font:900 var(--fs,28px)/1 'Playfair Display','Bodoni 72',Didot,'Times New Roman',serif;letter-spacing:-1px}
.uk-cf i{position:absolute;font:700 11px/1 'Playfair Display','Times New Roman',serif;font-style:normal;opacity:.85}
.uk-cf .tl{left:7px;top:7px}.uk-cf .br{right:7px;bottom:7px;transform:rotate(180deg)}
.uk-pile .uk-cf{width:calc(100% - 8px);aspect-ratio:68/98;--fs:var(--pfs,36px);
  box-shadow:0 0 0 1px rgba(40,25,15,.25),1px 2px 0 #e4dccb,1px 3px 0 rgba(40,25,15,.35),2px 4px 0 #ddd3c0,2px 5px 0 rgba(40,25,15,.35),3px 6px 0 #d6ccb8,3px 7px 0 rgba(40,25,15,.4),4px 12px 14px rgba(0,0,0,.45)}
.uk-pile .uk-cf.start{background:linear-gradient(155deg,#f6ecd8,#e3d2b2)}
.uk-tag{position:absolute;top:-22px;left:50%;transform:translateX(-50%);z-index:3;white-space:nowrap;font-size:12px;font-weight:800;line-height:1;
  padding:5px 8px;border-radius:12px;background:rgba(255,255,255,.95);color:#2a2a2a;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.uk-tag.back{background:#c0392b;color:#fff;top:-32px;text-align:center;line-height:1.05;padding:4px 8px 5px}
.uk-tag small{display:block;font-size:10px;font-weight:700;opacity:.92}
.uk-toks{position:absolute;right:-4px;bottom:22px;display:flex;flex-direction:row-reverse;z-index:4;pointer-events:none}
.uk-tok{width:30px;height:30px;border-radius:50%;display:inline-grid;place-items:center;margin-left:-10px;flex:none;vertical-align:middle;
  background:radial-gradient(circle,var(--pc) 0 50%,rgba(255,255,255,.95) 51% 55%,transparent 56%),repeating-conic-gradient(var(--pc) 0 22.5deg,#fff 22.5deg 45deg);
  box-shadow:0 0 0 1.5px rgba(0,0,0,.35),0 3px 6px rgba(0,0,0,.45);transform:rotate(-8deg)}
.uk-tok svg{width:15px;height:15px;fill:#fff;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35))}
/* 신호 쪽지: 누른 더미 바로 아래에 뜨는 판 안 창 */
.uk-desk>.uk-pop{position:absolute;left:12px;right:12px;z-index:30;padding:12px 12px 12px;border-radius:6px;color:#3a2618;
  background:linear-gradient(170deg,#fffaf0,#f3e8d4);box-shadow:0 10px 24px rgba(0,0,0,.45)}
.uk-pop::before{content:"";position:absolute;top:-8px;left:var(--ax,50%);width:16px;height:16px;margin-left:-8px;background:#fffaf0;transform:rotate(45deg)}
.uk-pop h4{position:relative;margin:0 0 2px;font-size:15px;font-weight:800;text-align:center}
.uk-pop p{margin:0 0 10px;font-size:12px;text-align:center;color:rgba(58,38,24,.66)}
.uk-pop .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.uk-pop button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px 9px;border-radius:10px;border:2px solid transparent;
  background:rgba(138,95,60,.12);color:#3a2618;font-size:13px;font-weight:800;line-height:1.2;white-space:nowrap}
.uk-pop button.on{border-color:#c0392b;background:rgba(192,57,43,.1)}
.uk-desk .uk-pop button:disabled{opacity:.35;cursor:default}
.uk-pop .uk-tok{width:38px;height:38px;margin:0;transform:none}
.uk-pop .uk-tok svg{width:19px;height:19px}
.uk-pop .uk-tok.none{background:transparent;box-shadow:none;border:2px dashed rgba(58,38,24,.4)}
.uk-mid{flex:none;display:flex;align-items:center;gap:10px;padding:0 2px}
.uk-deck{position:relative;width:38px;height:54px;flex:none}
.uk-deck span{position:absolute;inset:0;border-radius:5px;background:repeating-linear-gradient(45deg,#234a3a 0 4px,#183328 4px 8px);
  box-shadow:0 0 0 1px rgba(0,0,0,.35),inset 0 0 0 3px #f3ecdf,inset 0 0 0 4px rgba(0,0,0,.2)}
.uk-deck span:nth-child(1){transform:translate(4px,4px)}.uk-deck span:nth-child(2){transform:translate(2px,2px)}
.uk-deck span:nth-child(3){box-shadow:0 0 0 1px rgba(0,0,0,.35),inset 0 0 0 3px #f3ecdf,inset 0 0 0 4px rgba(0,0,0,.2),3px 6px 10px rgba(0,0,0,.4)}
.uk-deck.empty{opacity:.25}
.uk-mt{flex:1;font-size:12.5px;font-weight:600;line-height:1.35}
.uk-mt b{display:block;font-size:18px;font-weight:800;line-height:1;margin-bottom:3px}
.uk-mt .hl{color:#ffd9a8}
.uk-dots{display:inline-flex;gap:5px;vertical-align:middle;margin:0 3px}
.uk-dots i{width:10px;height:10px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,240,215,.75)}
.uk-dots i.on{background:#ffd9a8;box-shadow:none}
.uk-end{flex:none;font-size:14px;font-weight:800;line-height:1;padding:13px 16px;border-radius:22px;border:0;background:#c0392b;color:#fff;box-shadow:0 4px 10px rgba(0,0,0,.35)}
.uk-end:disabled{background:rgba(255,245,225,.22);color:rgba(255,245,225,.75);box-shadow:none;cursor:default}
.uk-space{flex:1;min-height:0}
.uk-fan{flex:none;position:relative}
.uk-fan .uk-cf{position:absolute;bottom:4px;width:var(--cw);height:var(--ch);--fs:var(--hfs,28px);transform-origin:50% 240%;cursor:pointer;
  box-shadow:0 0 0 1px rgba(40,25,15,.28),-2px 4px 10px rgba(0,0,0,.4)}
.uk-fan .uk-cf.sel{box-shadow:0 0 0 3px #e0533f,0 10px 20px rgba(0,0,0,.55)}
.uk-fan.wait .uk-cf{cursor:default}
.uk-fanmsg{position:absolute;inset:0;display:grid;place-items:center;font-size:14px;font-weight:700;line-height:1.5;color:rgba(255,240,215,.85);text-align:center}
`;

export default {
  id: 'updown',
  name: '오르락내리락',
  desc: '친구들과 숫자 카드를 더미 네 개에 다 내 봐요. 숫자는 말하면 안 돼!',
  author: '지닝',
  minutes: '15분',
  players: { min: 2, max: 3 },
  rules: [
    '2~3명이 한 팀이에요. 방을 만들어 방 번호를 알려 주거나, 데구리들이랑 연습해요.',
    '카드는 2부터 99까지 98장이에요. 손패는 2명이면 7장, 3명이면 6장씩 받아요.',
    '▲ 오름 더미 두 개(1부터)에는 더 큰 수만, ▼ 내림 더미 두 개(100부터)에는 더 작은 수만 낼 수 있어요.',
    '딱 10 차이 나는 카드는 거꾸로 낼 수 있어요(되돌리기). 오름 더미 44 위에 34, 내림 더미 52 위에 62처럼요.',
    '내 차례에는 2장 이상 내요(덱이 다 떨어지면 1장 이상). 다 냈으면 "차례 끝"을 눌러 손패를 다시 채워요.',
    '숫자는 말하면 안 돼요! 언제든 더미를 누르면 ✋ 건드리지 마 / ✓ 여긴 써도 돼 칩을 올려 둘 수 있어요.',
    '98장을 다 내면 다 같이 이겨요. 차례인 사람이 낼 카드가 없으면 거기서 져요. 남은 카드(덱+손패)가 적을수록 아깝게 진 거예요.',
  ],
  score: { label: '남은 카드', order: 'low', format: (v) => '남은 ' + v + '장' },
  thumb() {
    const c = (n, col, rot) => `<div style="width:24px;height:34px;background:linear-gradient(155deg,#fffdf8,#ece3d1);border-radius:3px;box-shadow:0 0 0 1px rgba(40,25,15,.35),0 2px 3px rgba(0,0,0,.4);display:grid;place-items:center;font:900 ${n > 9 ? 10 : 14}px/1 Georgia,serif;color:${col};transform:rotate(${rot}deg)">${n}</div>`;
    return `<div style="width:66px;height:66px;background:linear-gradient(180deg,#7b4f33,#6a4229);display:flex;align-items:center;justify-content:center;gap:4px">${c(1, '#0f6f80', -6)}${c(100, '#a8202a', 5)}</div>`;
  },

  // 첫 상태: 98장을 섞어 n명에게 나눠요
  setup(n, rng) {
    const deck = Array.from({ length: TOTAL }, (_, k) => k + 2);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const hs = HAND[n] || 6;
    const hands = Array.from({ length: n }, () => deck.splice(0, hs).sort((a, b) => a - b));
    return { n, hs, deck, piles: [1, 1, 100, 100], hands, turn: 0, played: 0, sig: [{}, {}, {}, {}], log: null, over: false, left: 0 };
  },
  current(s) { return s.over ? -1 : s.turn; },

  // action: { t: 'p', c: 카드, i: 더미 } 카드 내기 · { t: 'e' } 차례 끝 · { t: 's', i: 더미, k: 'no'|'ok'|'' } 신호 칩
  play(s, p, a) {
    if (!s || s.over || !a || typeof a !== 'object' || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
    if (a.t === 's') { // 신호는 남의 차례에도 돼요
      const i = a.i, k = a.k || '';
      if (!Number.isInteger(i) || i < 0 || i > 3 || !['no', 'ok', ''].includes(k)) return null;
      if ((s.sig[i][p] || '') === k) return null;
      const t = structuredClone(s);
      if (k) t.sig[i][p] = k; else delete t.sig[i][p];
      return t;
    }
    if (p !== s.turn) return null;
    if (a.t === 'p') {
      const { c, i } = a;
      if (!Number.isInteger(i) || i < 0 || i > 3 || !Number.isInteger(c)) return null;
      const k = s.hands[p].indexOf(c);
      if (k < 0 || !legal(i, s.piles[i], c)) return null;
      const t = structuredClone(s);
      t.log = { p, c, i, from: t.piles[i], b: isBack(i, t.piles[i], c) ? 1 : 0 };
      t.hands[p].splice(k, 1);
      t.piles[i] = c;
      t.played++;
      delete t.sig[i][p]; // 내가 낸 더미의 내 칩은 치워요
      return settle(t);
    }
    if (a.t === 'e') {
      if (s.played < need(s) && s.hands[p].length) return null;
      const t = structuredClone(s);
      const h = t.hands[p];
      while (h.length < t.hs && t.deck.length) h.push(t.deck.pop());
      h.sort((x, y) => x - y);
      for (let k = 1; k <= t.n; k++) { const j = (t.turn + k) % t.n; if (t.hands[j].length) { t.turn = j; break; } }
      t.played = 0;
      t.log = { e: p };
      return settle(t);
    }
    return null;
  },
  // 협동이라 98장을 다 내면 모두 이기고, 한 장이라도 남으면 다 같이 져요. 점수는 다 같이 남은 카드 수예요
  result(s) {
    if (!s.over) return null;
    return { winners: s.left ? [] : Array.from({ length: s.n }, (_, i) => i), scores: Array(s.n).fill(s.left) };
  },
  points(s, i) { return s.hands[i].length + '장'; },

  // 데구리 팀원: 되돌리기와 차이가 작은 수부터 내고, 친구가 ✋ 올린 더미는 피해요.
  // 내야 할 만큼 낸 뒤에는 아주 좋은 수만 더 내고, 차례를 끝내기 전에 아끼는 더미에 ✋ 칩을 올려요.
  bot(s, p, rng) {
    let best = null;
    for (const c of s.hands[p]) for (let i = 0; i < 4; i++) {
      const top = s.piles[i];
      if (!legal(i, top, c)) continue;
      let cost = isBack(i, top, c) ? -10 : Math.abs(c - top);
      const blocked = Object.entries(s.sig[i]).some(([q, k]) => +q !== p && k === 'no');
      if (blocked && cost > 0) cost += 12;
      cost += rng() * 0.5;
      if (!best || cost < best.cost) best = { c, i, cost };
    }
    if (best && (s.played < need(s) || best.cost <= 2)) return { t: 'p', c: best.c, i: best.i };
    const want = wantSignals(s, p);
    for (let i = 0; i < 4; i++) if ((s.sig[i][p] || '') !== want[i]) return { t: 's', i, k: want[i] };
    return { t: 'e' };
  },

  // ---------- 화면 ----------
  view(ctx) {
    const { kit } = ctx;
    ctx.theme(THEME);
    ctx.board.innerHTML = `<style>${CSS}</style><div class="uk-desk">
      <div class="uk-msg"><div class="m"></div><div><b></b><span></span></div></div>
      <div class="uk-piles"></div><div class="uk-space"></div><div class="uk-mid"></div><div class="uk-fan"></div><div class="uk-pop" hidden></div></div>`;
    const desk = ctx.board.querySelector('.uk-desk');
    const $ = (sel) => desk.querySelector(sel);
    const me = ctx.me;
    let S = null, sel = null, lastMsg = '', pop = -1;
    const tilt = [-1.5, 1, -0.5, 1.8];

    desk.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!S) return;
      const a = el ? el.dataset.a : '';
      if (pop >= 0 && a !== 'sig' && !(a === 'pile' && +el.dataset.i !== pop) && !e.target.closest('.uk-pop')) { closePop(); return; }
      if (!el) return;
      if (a === 'sig') signal(el.dataset.k);
      else if (a === 'card') pick(+el.dataset.c);
      else if (a === 'pile') tapPile(+el.dataset.i);
      else if (a === 'end') { sel = null; ctx.send({ t: 'e' }); }
    });
    const ro = new ResizeObserver(() => { if (S) paint(); });
    ro.observe(desk);

    function pick(c) {
      if (S.over) return;
      if (S.turn !== me) { ctx.toast(`지금은 ${ctx.names[S.turn]} 차례야`); return; }
      sel = sel === c ? null : c;
      ctx.sound('tap');
      paint();
    }
    async function tapPile(i) {
      if (S.over) return;
      if (S.turn === me && sel != null) {
        const top = S.piles[i];
        if (!legal(i, top, sel)) { ctx.sound('bad'); ctx.toast(UP[i] ? `오름 더미엔 ${top}보다 큰 수만 돼` : `내림 더미엔 ${top}보다 작은 수만 돼`); return; }
        const c = sel;
        sel = null;
        closePop();
        if (!(await ctx.send({ t: 'p', c, i }))) { sel = c; paint(); }
        return;
      }
      if (me < 0) return;
      if (pop === i) { closePop(); return; }
      openPop(i);
    }
    // 신호 쪽지: 누른 더미 아래에 칩 세 개를 보여 줘요
    function openPop(i) {
      pop = i;
      const color = FACES[me % FACES.length], now = S.sig[i][me] || '';
      const el = $('.uk-pop'), piles = $('.uk-piles'), pile = piles.children[i];
      const btn = (k, icon, label) => `<button data-a="sig" data-k="${k}" class="${k && now === k ? 'on' : ''}"${!k && !now ? ' disabled' : ''}>${icon}${label}</button>`;
      el.innerHTML = `<h4>${pileName(i)} (${S.piles[i]})에 신호</h4><p>숫자는 말하면 안 돼. 칩만 다 같이 봐</p>
        <div class="row">${btn('no', chip(color, 'no'), '건드리지 마')}${btn('ok', chip(color, 'ok'), '여긴 써도 돼')}${btn('', '<span class="uk-tok none"></span>', '칩 치우기')}</div>`;
      el.style.top = piles.offsetTop + piles.offsetHeight + 10 + 'px';
      el.style.setProperty('--ax', pile.offsetLeft + pile.offsetWidth / 2 - 12 + 'px');
      el.hidden = false;
    }
    function closePop() { pop = -1; $('.uk-pop').hidden = true; }
    function signal(k) {
      const i = pop;
      closePop();
      if (i < 0 || !S || S.over || (S.sig[i][me] || '') === k) return;
      ctx.sound('tap');
      ctx.send({ t: 's', i, k });
    }

    // 데구리 쪽지에 쓸 말
    function message() {
      const s = S, cur = s.over ? -1 : s.turn;
      if (s.over) return [s.left ? `아쉽다! ${s.left}장 남았어` : '98장 다 냈어! 이겼다!', `${TOTAL - s.left}장 냈어 · ${grade(s.left)}`, s.left <= 10 ? 'wow' : s.left <= 25 ? 'smile' : 'sad'];
      if (cur === me) {
        const n = need(s), h = s.hands[me];
        if (sel != null) {
          const back = s.piles.findIndex((t, i) => legal(i, t, sel) && isBack(i, t, sel));
          if (back >= 0) return [`${josa(sel, '은', '는')} 되돌리기 찬스야!`, `${s.piles[back]} 위에 ${sel}, 딱 10 차이면 거꾸로 낼 수 있어`, 'wow'];
          if (!s.piles.some((t, i) => legal(i, t, sel))) return [`${josa(sel, '은', '는')} 낼 데가 없어`, '다른 카드를 골라 봐', 'sad'];
          return [`${josa(sel, '을', '를')} 어디에 낼까?`, '빨갛게 빛나는 더미를 눌러', 'smile'];
        }
        if (s.played < n && h.length) return [`네 차례야! ${n - s.played}장 더 내야 해`, '카드를 고르고 더미를 눌러', 'wow'];
        return ['더 내도 되고, 차례 끝을 눌러도 돼', h.length ? '좋은 카드는 아껴 두는 것도 방법이야' : '손패를 다 냈어!', 'smile'];
      }
      const L = s.log;
      const sub = L && L.p === cur && L.c != null
        ? `방금 ${pileName(L.i)}에 ${josa(L.c, '을', '를')} ${L.b ? `되돌렸어! (${L.from} → ${L.c})` : '냈어'}`
        : me >= 0 ? '더미를 누르면 신호 칩을 올릴 수 있어' : '구경하는 중이야';
      return [`${ctx.names[cur]} 차례야`, sub, 'wink'];
    }

    function paint() {
      const s = S, cur = s.over ? -1 : s.turn, mine = cur === me && me >= 0;
      const hand = me >= 0 ? s.hands[me] : [];
      if (sel != null && (!mine || !hand.includes(sel))) sel = null;
      const W = desk.clientWidth - 20;
      desk.style.setProperty('--pfs', Math.round(Math.max(26, Math.min(44, W / 10.2))) + 'px');

      const [t, sub, mood] = message();
      if (t + sub + mood !== lastMsg) {
        lastMsg = t + sub + mood;
        $('.uk-msg .m').innerHTML = kit.mascot(3, mood);
        $('.uk-msg b').textContent = t;
        $('.uk-msg span').textContent = sub;
      }

      $('.uk-piles').innerHTML = s.piles.map((top, i) => {
        let tag = '';
        if (sel != null && legal(i, top, sel)) {
          const d = sel - top, txt = d > 0 ? '+' + d : '−' + -d;
          tag = isBack(i, top, sel) ? `<span class="uk-tag back"><small>되돌리기</small>${txt}</span>` : `<span class="uk-tag">${txt}</span>`;
        }
        const toks = Object.entries(s.sig[i]).map(([q, k]) => chip(FACES[+q % FACES.length], k)).join('');
        return `<div class="uk-pile${tag ? ' can' : ''}" data-a="pile" data-i="${i}">${tag}
          <div class="uk-mat">${face(top, top === 1 || top === 100 ? 'start' : '', `transform:rotate(${tilt[i]}deg)`)}</div>
          ${toks ? `<div class="uk-toks">${toks}</div>` : ''}
          <div class="uk-lab">${UP[i] ? '<em>▲</em> 오름 1→99' : '<em>▼</em> 내림 100→2'}</div></div>`;
      }).join('');

      const n = need(s), deck = s.deck.length;
      let mt;
      if (s.over) mt = `<b>남은 ${s.left}장</b>${s.left ? '더 낼 카드가 없어' : '다 냈다!'}`;
      else if (mine) mt = `<b>덱 ${deck}장</b>이번 차례<span class="uk-dots">${Array.from({ length: n }, (_, k) => `<i class="${k < s.played ? 'on' : ''}"></i>`).join('')}</span>${s.played < n && hand.length ? `${n - s.played}장 더` : '더 내도 돼'}`;
      else mt = `<b>덱 ${deck}장</b><span class="hl">${esc(ctx.names[cur])}</span> 차례 · ${s.played}장 냈어`;
      const canEnd = mine && (s.played >= n || !hand.length);
      $('.uk-mid').innerHTML = `<div class="uk-deck${deck ? '' : ' empty'}"><span></span><span></span><span></span></div>
        <div class="uk-mt">${mt}</div><button class="uk-end" data-a="end"${canEnd ? '' : ' disabled'}>차례 끝</button>`;

      // 손패 부채꼴
      const fan = $('.uk-fan');
      const cw = Math.round(Math.max(54, Math.min(74, W * 0.18))), ch = Math.round(cw * 1.45);
      fan.style.height = ch + 28 + 'px';
      desk.style.setProperty('--cw', cw + 'px');
      desk.style.setProperty('--ch', ch + 'px');
      desk.style.setProperty('--hfs', Math.round(cw * 0.45) + 'px');
      fan.classList.toggle('wait', !mine);
      const k = hand.length, FW = W + 4;
      const step = Math.min(cw - 6, (FW - cw - 24) / Math.max(1, k - 1)), x0 = (FW - (cw + step * (k - 1))) / 2;
      fan.innerHTML = k ? hand.map((c, j) => {
        const ang = (j - (k - 1) / 2) * 3.2, on = c === sel;
        return face(c, on ? 'sel' : '', `left:${x0 + j * step}px;transform:rotate(${ang}deg) translateY(${on ? -22 : 0}px);z-index:${on ? 20 : j}`, ` data-a="card" data-c="${c}"`);
      }).join('') : `<div class="uk-fanmsg">${me < 0 ? '구경하는 중이에요' : s.over ? '' : '손패를 다 냈어!<br>친구들을 응원해 줘'}</div>`;
      // 쪽지가 열려 있으면 새 더미 숫자·자리로 다시 그려요
      if (pop >= 0) { if (s.over || me < 0) closePop(); else openPop(pop); }
    }

    return {
      draw(s) {
        const old = S;
        S = s;
        // 다른 사람이 칩을 올리면 알려 줘요 (데구리 칩은 더미 위에서만 보여요)
        if (old && !s.over) {
          s.sig.forEach((m, i) => Object.entries(m).forEach(([q, k]) => {
            if (+q !== me && !ctx.isBot(+q) && old.sig[i][q] !== k) ctx.toast(`${ctx.names[+q]}: ${pileName(i)}에 ${k === 'no' ? '✋ 건드리지 마' : '✓ 써도 돼'}`);
          }));
          if (s.log && s.log.b && s.log.p !== me && JSON.stringify(s.log) !== JSON.stringify(old.log)) ctx.sound('good');
        }
        paint();
      },
      dispose() { ro.disconnect(); },
    };
  },
};
