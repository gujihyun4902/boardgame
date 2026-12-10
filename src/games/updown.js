// 오르락내리락: 친구들(2~3명)이 한 팀이 되어 숫자 카드 2~99를 더미 네 개에 모두 내 보는 협동 카드 게임이에요.
// ▲ 오름 더미 두 개(1에서 시작)에는 더 큰 수만, ▼ 내림 더미 두 개(100에서 시작)에는 더 작은 수만 내요.
// 딱 10 차이 나는 카드는 거꾸로 낼 수 있어요(되돌리기). 숫자는 말하면 안 되고, 더미에 이모티콘 스티커만 막 찍어요(1초 뒤에 사라져요).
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

// 데구리가 아끼고 싶은 더미: 되돌리기 카드나 아주 가까운 카드(3 이내)가 있으면 true. 화면이 데구리 대신 ❌ 스티커를 찍을 때 써요
function wantSignals(s, p) {
  return s.piles.map((top, i) => s.hands[p].some((c) => legal(i, top, c) && (isBack(i, top, c) || Math.abs(c - top) <= 3)));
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
// 스티커 이모티콘: ❌ 건드리지 마 · ⭕ 써도 돼 · ✋ 멈춰 · 🙏 부탁해 · 😱 헉 · 😭 눈물 · 💀 망했다 · 👍 좋아
// 번호는 친구 폰과 주고받는 값이라 새 이모티콘은 뒤에 붙이고, 쟁반 순서는 TRAY로 정해요
const EMO = ['❌', '⭕', '🙏', '😱', '👍', '✋', '😭', '💀', '제발', '멈춰', '그만해', '진정해', '알겠어', '에바', '이거', '망쳐', '?', '인사해', '안녕', '이제 어쩌지'];
const TRAY = [0, 1, 5, 2, 3, 6, 7, 4];   // 윗줄 이모티콘
const WORDS = [[8, 9, 10, 11], [12, 18, 17, 13], [14, 15, 16, 19]]; // 아랫줄 한글 스티커 (두 줄)
const INK = { 8: '#d81b60', 9: '#c62828', 10: '#5e2a84', 11: '#1e7a4c', 12: '#1565c0', 13: '#e65100', 14: '#2f3e66', 15: '#212121', 16: '#6a1b9a', 17: '#558b2f', 18: '#00838f', 19: '#455a64' }; // 한글 스티커 글자색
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
/* 스티커 쟁반과 찍힌 스티커 (1초 뒤에 사라져요) */
.uk-tray{flex:none;display:flex;flex-direction:column;gap:3px;padding:4px 5px 5px;margin:0 2px;border-radius:22px;background:rgba(0,0,0,.22);box-shadow:inset 0 2px 6px rgba(0,0,0,.35)}
.uk-tray .row{display:flex;align-items:center;gap:2px}
.uk-tray[hidden]{display:none}
.uk-desk .uk-tray button{flex:1;min-width:0;height:44px;border:0;border-radius:22px;background:transparent;padding:0;font-size:24px;line-height:1;
  font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;transition:transform .08s}
.uk-desk .uk-tray .words button{height:30px;border-radius:15px;font:900 15px/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;
  color:var(--ink);background:rgba(255,243,223,.9);margin:0 3px;letter-spacing:-.3px;white-space:nowrap}
.uk-desk .uk-tray button.on{background:rgba(255,243,223,.92);transform:translateY(-3px);box-shadow:0 0 0 3px #c0392b,0 6px 12px rgba(0,0,0,.4)}
.uk-tray.hint{animation:ukhint .7s}
@keyframes ukhint{30%,70%{box-shadow:inset 0 2px 6px rgba(0,0,0,.35),0 0 0 3px #ffd9a8}}
.uk-desk>.uk-stk{position:absolute;inset:0;pointer-events:none;z-index:25;overflow:hidden}
.uk-st{position:absolute;width:0;height:0}
.uk-st span{position:absolute;left:0;top:0;font-size:var(--sts,38px);line-height:1;transform:translate(-50%,-50%) rotate(var(--r));
  font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;
  filter:drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)
    drop-shadow(1.5px 0 0 var(--pc)) drop-shadow(-1.5px 0 0 var(--pc)) drop-shadow(0 1.5px 0 var(--pc)) drop-shadow(0 -1.5px 0 var(--pc))
    drop-shadow(0 4px 4px rgba(0,0,0,.45));
  animation:ukst 1s ease-out forwards}
.uk-st span.w{font:900 calc(var(--sts,38px) * .56)/1 -apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;white-space:nowrap;letter-spacing:-.5px;
  color:var(--ink);background:#fff;padding:.28em .5em .32em;border-radius:.6em;filter:none;
  box-shadow:0 0 0 2.5px var(--pc),0 5px 8px rgba(0,0,0,.45)}
@keyframes ukst{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--r)) scale(1.7)}10%{opacity:1;transform:translate(-50%,-50%) rotate(var(--r)) scale(.92)}
  18%{transform:translate(-50%,-50%) rotate(var(--r)) scale(1)}72%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--r)) scale(.9)}}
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
    '숫자는 말하면 안 돼요! 대신 스티커(❌ 건드리지 마 · ⭕ 써도 돼 · ✋ 멈춰 · 🙏 · 😱 · 😭 · 💀 · 👍 · 제발 · 멈춰 · 그만해 · 진정해 · 알겠어 · 에바 · 이거 · 망쳐 · ? · 안녕 · 인사해 · 이제 어쩌지)를 골라 더미나 빈 곳을 막 눌러요. 누를 때마다 찍히고 1초 뒤에 사라져요.',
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
    return { n, hs, deck, piles: [1, 1, 100, 100], hands, turn: 0, played: 0, log: null, over: false, left: 0 };
  },
  current(s) { return s.over ? -1 : s.turn; },

  // action: { t: 'p', c: 카드, i: 더미 } 카드 내기 · { t: 'e' } 차례 끝 (스티커는 저장하지 않고 ctx.peek로만 보내요)
  play(s, p, a) {
    if (!s || s.over || !a || typeof a !== 'object' || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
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

  // 데구리 팀원: 되돌리기와 차이가 작은 수부터 내고, 내야 할 만큼 낸 뒤에는 아주 좋은 수만 더 내요
  bot(s, p, rng) {
    let best = null;
    for (const c of s.hands[p]) for (let i = 0; i < 4; i++) {
      const top = s.piles[i];
      if (!legal(i, top, c)) continue;
      const cost = (isBack(i, top, c) ? -10 : Math.abs(c - top)) + rng() * 0.5;
      if (!best || cost < best.cost) best = { c, i, cost };
    }
    if (best && (s.played < need(s) || best.cost <= 2)) return { t: 'p', c: best.c, i: best.i };
    return { t: 'e' };
  },

  // ---------- 화면 ----------
  view(ctx) {
    const { kit } = ctx;
    ctx.theme(THEME);
    ctx.board.innerHTML = `<style>${CSS}</style><div class="uk-desk">
      <div class="uk-msg"><div class="m"></div><div><b></b><span></span></div></div>
      <div class="uk-piles"></div><div class="uk-space"></div>
      <div class="uk-tray"${ctx.me < 0 ? ' hidden' : ''}><div class="row">${TRAY.map((k) => `<button data-a="emo" data-e="${k}">${EMO[k]}</button>`).join('')}</div>
        ${WORDS.map((row) => `<div class="row words">${row.map((k) => `<button data-a="emo" data-e="${k}" style="--ink:${INK[k]}${EMO[k].length > 3 ? ';flex:1.7' : ''}">${EMO[k]}</button>`).join('')}</div>`).join('')}</div>
      <div class="uk-mid"></div><div class="uk-fan"></div><div class="uk-stk"></div></div>`;
    const desk = ctx.board.querySelector('.uk-desk');
    const $ = (sel) => desk.querySelector(sel);
    const tray = $('.uk-tray'), layer = $('.uk-stk');
    const me = ctx.me;
    let S = null, sel = null, lastMsg = '', emo = -1;
    const tilt = [-1.5, 1, -0.5, 1.8];

    desk.addEventListener('click', (e) => {
      if (!S) return;
      const el = e.target.closest('[data-a]');
      const a = el ? el.dataset.a : '';
      if (a === 'emo') { setEmo(emo === +el.dataset.e ? -1 : +el.dataset.e); if (emo >= 0 && sel != null) { sel = null; paint(); } }
      else if (a === 'card') { setEmo(-1); pick(+el.dataset.c); }
      else if (a === 'end') { sel = null; ctx.send({ t: 'e' }); }
      else if (emo >= 0 && me >= 0) { if (!e.target.closest('.uk-tray')) stampAt(e); } // 스티커는 더미든 빈 곳이든 찍혀요
      else if (a === 'pile') tapPile(+el.dataset.i);
    });
    const ro = new ResizeObserver(() => { if (S) paint(); });
    ro.observe(desk);

    function setEmo(k) {
      emo = k;
      tray.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.e === k));
    }
    function pick(c) {
      if (S.over) return;
      if (S.turn !== me) { ctx.toast(`지금은 ${ctx.names[S.turn]} 차례야`); return; }
      sel = sel === c ? null : c;
      ctx.sound('tap');
      paint();
    }
    // 스티커: 누른 자리에 한 장 찍고 친구 폰에도 보내요. 더미 위면 그 더미 기준(i 0~3), 아니면 책상 기준(i 4)
    function stampAt(e) {
      const pile = e.target.closest('.uk-pile');
      const i = pile ? +pile.dataset.i : 4, m = pile ? 8 : 3;
      const r = (pile || desk).getBoundingClientRect();
      const at = (v, a, b) => Math.max(m, Math.min(100 - m, Math.round(((v - a) / b) * 100)));
      const x = at(e.clientX, r.left, r.width), y = at(e.clientY, r.top, r.height);
      stick(me, i, emo, x, y);
      share(i, emo, x, y);
    }
    async function tapPile(i) {
      if (S.over) return;
      if (S.turn === me && sel != null) {
        const top = S.piles[i];
        if (!legal(i, top, sel)) { ctx.sound('bad'); ctx.toast(UP[i] ? `오름 더미엔 ${top}보다 큰 수만 돼` : `내림 더미엔 ${top}보다 작은 수만 돼`); return; }
        const c = sel;
        sel = null;
        if (!(await ctx.send({ t: 'p', c, i }))) { sel = c; paint(); }
        return;
      }
      if (me >= 0) { tray.classList.remove('hint'); void tray.offsetWidth; tray.classList.add('hint'); } // 스티커 쟁반을 알려 줘요
    }

    // 스티커 한 장: p가 더미 i(4면 책상)의 (x%, y%) 자리에 찍은 것, 1초 뒤에 사라져요
    function stick(p, i, e, x, y) {
      const box = i < 4 ? $('.uk-piles').children[i] : desk;
      if (!box) return;
      const d = desk.getBoundingClientRect(), r = box.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'uk-st';
      el.style.left = r.left - d.left + (x / 100) * r.width + 'px';
      el.style.top = r.top - d.top + (y / 100) * r.height + 'px';
      el.innerHTML = `<span${INK[e] ? ` class="w"` : ''} style="--r:${Math.round(Math.random() * 30 - 15)}deg;--pc:${FACES[p % FACES.length]};--ink:${INK[e] || '#000'}">${EMO[e]}</span>`;
      layer.appendChild(el);
      // 넓은 한글 스티커가 책상 밖으로 잘리지 않게 안쪽으로 당겨요
      const half = el.firstChild.offsetWidth / 2 + 6, L = parseFloat(el.style.left);
      el.style.left = Math.max(half, Math.min(desk.clientWidth - half, L)) + 'px';
      setTimeout(() => el.remove(), 1000);
      while (layer.children.length > 40) layer.firstChild.remove();
    }
    // 친구 폰에 보내기: 엔진이 0.25초에 한 번 마지막 것만 보내서, 최근 1.2초 동안 찍은 것을 묶어 보내요(받는 쪽은 번호로 새것만 찍어요)
    let out = [], nid = Date.now();
    function share(i, e, x, y) {
      const now = Date.now();
      out = out.filter((o) => now - o.at < 1200).slice(-11);
      out.push({ at: now, v: [++nid, i, e, x, y] });
      if (ctx.peek) ctx.peek({ st: out.map((o) => o.v) });
    }
    const seen = {};
    function received(p, d) {
      if (!Number.isInteger(p) || p < 0 || p === me || !d || !Array.isArray(d.st)) return;
      const ok = (v) => Array.isArray(v) && v.length === 5 && v.every(Number.isInteger) && v[0] > (seen[p] || 0)
        && v[1] >= 0 && v[1] <= 4 && v[2] >= 0 && v[2] < EMO.length && v[3] >= 0 && v[3] <= 100 && v[4] >= 0 && v[4] <= 100;
      const fresh = d.st.filter(ok).slice(-12);
      if (!fresh.length) return;
      seen[p] = Math.max(...fresh.map((v) => v[0]));
      fresh.forEach((v, k) => setTimeout(() => stick(p, v[1], v[2], v[3], v[4]), k * (240 / fresh.length)));
    }
    // 데구리 스티커: 데구리는 서버로 못 보내서 폰마다 데구리 손패를 보고 대신 찍어요(차례를 넘긴 뒤 아끼고 싶은 더미에 ❌)
    let botWant = null;
    function botStickers(s) {
      const now = s.hands.map((h, q) => (ctx.isBot(q) && !s.over && s.turn !== q ? wantSignals(s, q) : [false, false, false, false]));
      if (botWant) now.forEach((w, q) => w.forEach((on, i) => {
        if (on && !botWant[q][i]) for (let k = 0; k < 3; k++) setTimeout(() => stick(q, i, 0, 25 + Math.round(Math.random() * 50), 20 + Math.round(Math.random() * 55)), 300 + k * 140);
      }));
      botWant = now;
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
        : me >= 0 ? '스티커를 골라 아무 데나 막 눌러 봐' : '구경하는 중이야';
      return [`${ctx.names[cur]} 차례야`, sub, 'wink'];
    }

    function paint() {
      const s = S, cur = s.over ? -1 : s.turn, mine = cur === me && me >= 0;
      const hand = me >= 0 ? s.hands[me] : [];
      if (sel != null && (!mine || !hand.includes(sel))) sel = null;
      const W = desk.clientWidth - 20;
      desk.style.setProperty('--pfs', Math.round(Math.max(26, Math.min(44, W / 10.2))) + 'px');
      desk.style.setProperty('--sts', Math.round(Math.max(30, Math.min(56, W / 9.5))) + 'px');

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
        return `<div class="uk-pile${tag ? ' can' : ''}" data-a="pile" data-i="${i}">${tag}
          <div class="uk-mat">${face(top, top === 1 || top === 100 ? 'start' : '', `transform:rotate(${tilt[i]}deg)`)}</div>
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
    }

    return {
      draw(s) {
        const old = S;
        S = s;
        if (old && !s.over && s.log && s.log.b && s.log.p !== me && JSON.stringify(s.log) !== JSON.stringify(old.log)) ctx.sound('good');
        paint();
        botStickers(s);
      },
      peek: received,
      dispose() { ro.disconnect(); },
    };
  },
};
