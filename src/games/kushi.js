// 데구리 꼬치집: 주문 카드를 보고 셋이 동시에 꼬치를 만들어, 먼저 접시에 올리며 "맛있게 드세요!" 하는 실시간 게임이에요.
// 규칙 흐름은 꼬치 만들기 스피드 게임(꼬치의 달인)을 따르고, 이름·재료·주문 카드·그림은 새로 만들었어요.
//  - 각자 재료 큐브 4개(소시지·새우·떡·버섯)와 띠 2개(김·치즈). 띠는 재료를 감싸거나 재료 사이에 끼워요
//  - 먼저 접시에 올린 꼬치가 맞으면 주문 카드(점수)를 가져가고, 틀리면 그 주문은 쉬어요
//  - 새 주문이 나오면 모두 꼬치를 다 빼고 처음부터 만들어요 (사용자가 정한 규칙)
//  - 호객 카드: "꼬치!"를 먼저 누른 사람이 남의 카드 1장을 뺏어요(아무도 없으면 덱에서)
//  - 마지막 6장 사이에 섞인 가게 마감 카드가 나오면 끝나요
// 컴퓨터(마우스) 전용이에요. 화면에서 재료를 끌어 꼬치에 끼우고, 꼬치 손잡이를 잡아 접시로 끌어 놓아요.

const CUBES = ['sausage', 'shrimp', 'tteok', 'mush'];
const STRIPS = ['nori', 'cheese'];
const NAME = { sausage: '소시지', shrimp: '새우', tteok: '떡', mush: '버섯', nori: '김', cheese: '치즈' };
const JOSA = { nori: '으로', cheese: '로' }; // 김으로, 치즈로

// ---------- 주문 카드 27장: 고정된 순서로 만들어요(모든 폰에서 같아요) ----------
const CARDS = (() => {
  let a = 20261209;
  const r = () => { a = (a * 1103515245 + 12345) >>> 0; return (a >>> 8) / 16777216; };
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const shuffled = (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const out = [], seen = new Set();
  const add = (items, pts) => { const k = keyOf(items); if (seen.has(k)) return false; seen.add(k); out.push({ items, pts }); return true; };
  // 가: 큐브만 / 나: 띠 하나 / 다: 띠 둘
  for (const [kind, want] of [[0, 9], [1, 9], [2, 9]]) {
    let made = 0, guard = 0;
    while (made < want && guard++ < 5000) {
      const k = kind === 2 ? 3 + Math.floor(r() * 2) : 2 + Math.floor(r() * 3);
      const cubes = shuffled(CUBES).slice(0, k).map((c) => ({ c }));
      const strips = shuffled(STRIPS).slice(0, kind);
      let items = cubes;
      for (const st of strips) {
        const plain = items.map((it, i) => (it.c && !it.w ? i : -1)).filter((i) => i >= 0);
        const gaps = [];
        for (let i = 1; i < items.length; i++) if (!items[i].s && !items[i - 1].s) gaps.push(i);
        if (r() < 0.5 && plain.length) { const i = pick(plain); items = items.map((it, j) => (j === i ? { c: it.c, w: st } : it)); }
        else if (gaps.length) { const i = pick(gaps); items = [...items.slice(0, i), { s: st }, ...items.slice(i)]; }
        else if (plain.length) { const i = pick(plain); items = items.map((it, j) => (j === i ? { c: it.c, w: st } : it)); }
      }
      if (add(items, 3 + kind + (k >= 4 ? 1 : 0) - (kind === 0 && k === 2 ? 0 : 0))) made++;
    }
  }
  return out;
})();
const TOUT = 'T', CLOSE = 'E';

// 꼬치를 글자 하나로: 비교·확인용
function keyOf(items) { return items.map((i) => (i.s ? '|' + i.s : i.c + (i.w ? '+' + i.w : ''))).join(','); }

// 받은 꼬치가 모양이 맞는지(재료·띠는 하나씩만)
function validSk(sk) {
  if (!Array.isArray(sk) || sk.length > 8) return false;
  const used = new Set();
  for (const it of sk) {
    if (!it || typeof it !== 'object') return false;
    if (it.s !== undefined) { if (!STRIPS.includes(it.s) || used.has(it.s) || Object.keys(it).length !== 1) return false; used.add(it.s); continue; }
    if (!CUBES.includes(it.c) || used.has(it.c)) return false;
    used.add(it.c);
    if (it.w !== undefined) { if (!STRIPS.includes(it.w) || used.has(it.w)) return false; used.add(it.w); }
    if (Object.keys(it).some((k) => k !== 'c' && k !== 'w')) return false;
  }
  return true;
}

// 틀린 까닭 한 줄
function whyWrong(sk, want) {
  const cubes = (x) => x.filter((i) => i.c).map((i) => i.c).join(',');
  if (cubes(sk) !== cubes(want)) {
    const a = new Set(sk.filter((i) => i.c).map((i) => i.c)), b = want.filter((i) => i.c).map((i) => i.c);
    const miss = b.find((c) => !a.has(c));
    if (miss) return NAME[miss] + '이(가) 빠졌어';
    const extra = [...a].find((c) => !b.includes(c));
    if (extra) return NAME[extra] + '은(는) 주문에 없어';
    return '재료 순서가 달라';
  }
  const wraps = (x) => x.filter((i) => i.c).map((i) => i.w || '').join(',');
  if (wraps(sk) !== wraps(want)) {
    const wi = want.filter((i) => i.c), si = sk.filter((i) => i.c);
    for (let k = 0; k < wi.length; k++) if ((wi[k].w || '') !== (si[k].w || '')) return wi[k].w ? `${NAME[wi[k].c]}을(를) ${NAME[wi[k].w]}${JOSA[wi[k].w]} 감싸야 해` : `${NAME[wi[k].c]}은(는) 감싸지 않아`;
  }
  return '사이에 끼운 띠 자리가 달라';
}

const cardOf = (s) => s.deck[s.at];
const phaseOf = (c) => (c === CLOSE ? 'over' : c === TOUT ? 'tout' : 'build');
const ptsOf = (id) => (typeof id === 'number' ? CARDS[id].pts : 0);
const total = (s, i) => s.got[i].reduce((a, id) => a + ptsOf(id), 0);
const copy = (s) => JSON.parse(JSON.stringify(s));

export default {
  id: 'kushi',
  name: '데구리 꼬치집',
  desc: '주문대로 꼬치를 먼저 만들어 접시에 올리고 "맛있게 드세요!"',
  author: '지현',
  minutes: '15분',
  wide: true,                       // 컴퓨터 전용, 넓은 화면
  cards: CARDS,                     // 주문 카드 목록 (시험·설명용)
  players: { min: 2, max: 4 },
  rules: [
    '각자 재료 4개(소시지·새우·떡·버섯)와 띠 2개(김·치즈)가 있어요.',
    '주문 카드가 나오면 모두 동시에 카드와 똑같이 꼬치를 만들어요. 띠는 재료 위에 놓으면 감싸고, 재료 사이에 놓으면 끼워져요.',
    '다 만들면 꼬치 손잡이를 잡고 가운데 접시로 끌어 놓아요. "맛있게 드세요!"',
    '맞으면 주문 카드(점수)를 가져가요. 틀리면 이번 주문은 쉬고, 나머지는 계속 만들어요.',
    '새 주문이 나오면 모두 꼬치가 다 빠져서 처음부터 다시 만들어요.',
    '호객 카드가 나오면 "꼬치!"(또는 스페이스)를 먼저 누른 사람이 다른 사람 카드 1장을 뺏어요. 뺏을 카드가 없으면 덱에서 1장 가져가요.',
    '마지막 6장 사이 어딘가에 섞인 가게 마감 카드가 나오면 끝나요. 점수가 가장 높은 사람이 이겨요(같으면 같이 이겨요).',
  ],
  score: { label: '이긴 판 점수', order: 'high', format: (v) => v + '점' },
  thumb() { return `<div style="width:60px;height:40px">${skSvgThumb()}</div>`; },

  setup(n, rng) {
    const sh = (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const main = sh([...CARDS.map((_, i) => i), TOUT, TOUT]);
    const last5 = main.splice(-5);
    const deck = [...main, ...sh([...last5, CLOSE])];
    const s = { n, deck, at: 0, phase: phaseOf(deck[0]), got: Array.from({ length: n }, () => []), out: Array(n).fill(false), win: -1, thief: -1, over: false, ev: { k: 0, type: 'start' } };
    return s;
  },
  current(s) { return s.over ? -1 : s.phase === 'steal' ? s.thief : Math.max(0, s.win); },
  actors(s) {
    if (s.over) return [];
    const all = s.got.map((_, i) => i);
    if (s.phase === 'build') return all.filter((i) => !s.out[i]);
    if (s.phase === 'steal') return [s.thief];
    return all;
  },
  play(s, p, a) {
    if (s.over || !a || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
    const k = s.ev.k + 1;
    if (a.t === 'serve') {
      if (s.phase !== 'build' || s.out[p] || !validSk(a.sk)) return null;
      const id = cardOf(s), want = CARDS[id].items, ok = keyOf(a.sk) === keyOf(want);
      const n = copy(s);
      n.ev = { k, type: 'serve', p, ok, card: id, sk: a.sk, why: ok ? '' : whyWrong(a.sk, want) };
      if (ok) { n.got[p].push(id); n.phase = 'show'; n.win = p; }
      else { n.out[p] = true; if (n.out.every(Boolean)) { n.phase = 'show'; n.win = -1; } }
      return n;
    }
    if (a.t === 'next') {
      if (s.phase !== 'show') return null;
      const n = copy(s);
      n.at++;
      n.out = n.out.map(() => false); n.win = -1; n.thief = -1;
      if (n.at >= n.deck.length) { n.phase = 'over'; n.over = true; } else { n.phase = phaseOf(cardOf(n)); n.over = n.phase === 'over'; }
      n.ev = { k, type: 'reveal', card: n.deck[n.at] };
      return n;
    }
    if (a.t === 'tout') {
      if (s.phase !== 'tout') return null;
      const n = copy(s);
      n.thief = p;
      if (n.got.some((g, q) => q !== p && g.length)) { n.phase = 'steal'; n.ev = { k, type: 'tout', p }; return n; }
      // 뺏을 카드가 없으면 덱에서 다음 주문 카드 1장
      const j = n.deck.findIndex((c, i) => i > n.at && typeof c === 'number');
      if (j > 0) { const [c] = n.deck.splice(j, 1); n.got[p].push(c); n.ev = { k, type: 'steal', p, from: -1, card: c }; }
      else n.ev = { k, type: 'steal', p, from: -1, card: -1 };
      n.phase = 'show'; n.win = p;
      return n;
    }
    if (a.t === 'steal') {
      if (s.phase !== 'steal' || p !== s.thief) return null;
      const q = a.from, i = a.i;
      if (!Number.isInteger(q) || q === p || !s.got[q] || !Number.isInteger(i) || i < 0 || i >= s.got[q].length) return null;
      const n = copy(s);
      const [c] = n.got[q].splice(i, 1);
      n.got[p].push(c);
      n.ev = { k, type: 'steal', p, from: q, card: c };
      n.phase = 'show'; n.win = p;
      return n;
    }
    return null;
  },
  result(s) {
    if (!s.over) return null;
    const scores = s.got.map((_, i) => total(s, i));
    const best = Math.max(...scores);
    return { winners: scores.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0), scores };
  },
  points(s, i) { return total(s, i) + '점'; },
  detail(s, i) { return `<p class="small">가진 주문 카드: ${s.got[i].map(ptsOf).join(', ') || '없음'}</p>`; },

  // 데구리: 주문 길이만큼 시간이 걸리고, 가끔(12%) 실수해요
  botKey(s, p) { return s.at + ':' + s.phase + ':' + s.out[p]; },
  botDelay(s, p, r) {
    if (s.phase === 'build') return 2600 + CARDS[cardOf(s)].items.length * 900 + r() * 3000;
    if (s.phase === 'show') return p === s.win ? 2600 : 4400 + r() * 600;
    if (s.phase === 'tout') return 700 + r() * 1500;
    return 1000;
  },
  bot(s, p, r) {
    if (s.phase === 'build') {
      if (s.out[p]) return null;
      let sk = copy(CARDS[cardOf(s)].items);
      if (r() < 0.12) {
        const w = sk.findIndex((i) => i.w);
        if (w >= 0) delete sk[w].w;
        else { const cs = sk.map((it, i) => (it.c ? i : -1)).filter((i) => i >= 0); if (cs.length >= 2) [sk[cs[0]], sk[cs[1]]] = [sk[cs[1]], sk[cs[0]]]; else sk = sk.filter((i) => !i.s); }
      }
      return { t: 'serve', sk };
    }
    if (s.phase === 'show') return { t: 'next' };
    if (s.phase === 'tout') return { t: 'tout' };
    if (s.phase === 'steal' && p === s.thief) {
      let best = null;
      s.got.forEach((g, q) => { if (q === p) return; g.forEach((c, i) => { const v = ptsOf(c) * 10 + total(s, q); if (!best || v > best.v) best = { v, q, i }; }); });
      return best ? { t: 'steal', from: best.q, i: best.i } : null;
    }
    return null;
  },

  view(ctx) { return makeView(ctx); },
};

// ---------- 그림 ----------
const CUBE_SVG = {
  sausage: '<svg viewBox="0 0 60 60"><rect x="6" y="8" width="48" height="46" rx="10" fill="#c9524c"/><rect x="6" y="6" width="48" height="40" rx="10" fill="#e0605a"/><path d="M18 12 l-5 28 M30 12 l-5 28 M42 12 l-5 28" stroke="#b8403b" stroke-width="2.5" stroke-linecap="round"/><rect x="12" y="10" width="16" height="5" rx="2.5" fill="#fff" opacity=".45"/></svg>',
  shrimp: '<svg viewBox="0 0 60 60"><rect x="6" y="8" width="48" height="46" rx="10" fill="#e0623a"/><rect x="6" y="6" width="48" height="40" rx="10" fill="#ff9a6b"/><path d="M18 8 v38 M30 7 v39 M42 8 v38" stroke="#e0623a" stroke-width="2"/><circle cx="46" cy="16" r="3" fill="#2f3e66"/></svg>',
  tteok: '<svg viewBox="0 0 60 60"><rect x="6" y="8" width="48" height="46" rx="12" fill="#e3cf9f"/><rect x="6" y="6" width="48" height="40" rx="12" fill="#fffaf0"/><rect x="12" y="11" width="18" height="6" rx="3" fill="#fff"/></svg>',
  mush: '<svg viewBox="0 0 60 60"><rect x="6" y="8" width="48" height="46" rx="10" fill="#8a5632"/><rect x="6" y="6" width="48" height="40" rx="10" fill="#a8693f"/><circle cx="20" cy="18" r="4" fill="#fff" opacity=".7"/><circle cx="38" cy="14" r="3" fill="#fff" opacity=".7"/><circle cx="34" cy="32" r="3.5" fill="#fff" opacity=".6"/></svg>',
};
function skSvgThumb() {
  return '<svg viewBox="0 0 60 40"><rect x="2" y="18" width="54" height="4" rx="2" fill="#b07a46"/><rect x="6" y="10" width="14" height="20" rx="4" fill="#a8693f"/><rect x="22" y="10" width="14" height="20" rx="4" fill="#fffaf0" stroke="#e3cf9f"/><rect x="21" y="16" width="16" height="8" rx="2" fill="#f6c33c"/><rect x="38" y="10" width="14" height="20" rx="4" fill="#e0605a"/></svg>';
}

const CSS = `
.kx{display:grid;grid-template-columns:minmax(0,1fr) 290px;grid-template-rows:auto minmax(0,1fr);gap:14px;height:100%;position:relative;user-select:none;-webkit-user-select:none}
.kx-top{display:flex;gap:14px;min-height:0}
.kx-card{width:46%;min-width:340px;background:#fffdf6;padding:12px 14px;display:flex;flex-direction:column;gap:6px;margin:3px}
.kx-card .hd{display:flex;align-items:center;gap:8px;font:700 15px var(--font)}
.kx-card .pt{margin-left:auto;font:700 26px var(--font);color:var(--accent)}
.kx-card .pic{flex:1;min-height:96px;display:flex;align-items:center;background:#f6efe2;border-radius:10px;padding:0 10px;overflow:hidden}
.kx-card .desc{font-size:12px;color:var(--soft)}
.kx-card .left{font-size:11px;color:var(--soft)}
.kx-plate{flex:1;background:#eef6ff;margin:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;position:relative;transition:background .15s}
.kx-plate.over{background:#dff3ea}
.kx-dish{width:min(100%,400px);height:132px;border-radius:50%;background:radial-gradient(ellipse at 50% 42%,#fff 55%,#e3ebf6 56%,#fff 68%,#d3deed 69%);display:grid;place-items:center;box-shadow:0 8px 0 #0001;overflow:hidden}
.kx-dish .ph{font-size:13px;color:var(--soft);text-align:center}
.kx-plate .st{font:700 13px var(--font);text-align:center}
.kx-bench{background:#f3e1c3;margin:3px;padding:12px 16px;display:flex;flex-direction:column;gap:10px;min-height:0;position:relative}
.kx-bench h2{font:700 15px var(--font);display:flex;gap:10px;align-items:baseline}
.kx-bench h2 small{font-weight:400;color:#8a6a4a;font-size:12px}
.kx-zone{flex:1;min-height:130px;display:flex;align-items:center;border-radius:12px;transition:background .15s}
.kx-zone.over{background:#fff3}
.kx-tray{display:flex;gap:14px;align-items:flex-end;padding:10px 14px;background:#fff8ee;border-radius:12px;min-height:104px}
.kx-tray .lb{font-size:12px;color:var(--soft);width:56px;align-self:center}
.kx-slot{display:flex;flex-direction:column;align-items:center;gap:2px;cursor:grab}
.kx-slot .nm{font-size:11px;color:var(--soft)}
.kx-slot.gone{visibility:hidden}
.kx-tray .sp{flex:1}
.kx-tray .btn{flex:none;padding:10px 16px}
.kx-sk{position:relative;display:flex;align-items:center;height:var(--h,110px);padding-left:calc(var(--c,90px) * .34);gap:var(--gap,8px);width:100%;min-width:0}
.kx-sk .stick{position:absolute;left:0;right:22px;top:50%;height:var(--sh,10px);transform:translateY(-50%);border-radius:5px;background:linear-gradient(#d9a066,#b07a46)}
.kx-sk .stick::after{content:"";position:absolute;right:-22px;top:50%;transform:translateY(-50%);border-left:24px solid #c48a52;border-top:7px solid transparent;border-bottom:7px solid transparent}
.kx-sk .handle{position:absolute;left:0;top:50%;width:calc(var(--c,90px) * .3);height:calc(var(--c,90px) * .3);transform:translateY(-50%);border-radius:6px;background:#8a5a33}
.kx-zone .handle{cursor:grab;width:30px;height:46px;border-radius:8px;box-shadow:0 0 0 3px #fff8}
.kx-zone .handle::after{content:"잡기";position:absolute;left:-2px;top:50px;font-size:10px;color:#8a6a4a;white-space:nowrap}
.kx-cube{width:var(--c,90px);height:var(--c,90px);position:relative;z-index:1;flex:none}
.kx-cube svg{width:100%;height:100%;filter:drop-shadow(0 4px 0 #0002);pointer-events:none}
.kx-band{position:absolute;left:-7%;right:-7%;top:30%;height:40%;border-radius:6px;box-shadow:0 2px 0 #0003}
.kx-sep{width:calc(var(--c,90px) * .24);height:calc(var(--c,90px) * 1.05);border-radius:5px;position:relative;z-index:1;flex:none;box-shadow:0 3px 0 #0002}
.nori{background:repeating-linear-gradient(0deg,#24452f 0 6px,#2f5a3c 6px 12px)}
.cheese{background:linear-gradient(#ffe27a,#f6c33c)}
.cheese::after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(circle at 30% 30%,#e9b52b 3px,#0000 4px),radial-gradient(circle at 65% 70%,#e9b52b 3px,#0000 4px)}
.kx-gap{width:calc(var(--c,90px) * .3);height:calc(var(--c,90px) * 1.05);border:3px dashed var(--accent);border-radius:8px;flex:none;z-index:1;background:#ff7a5922}
.kx-cube.wraphint{outline:3px dashed var(--accent);outline-offset:4px;border-radius:10px}
.kx-zone [data-i],.kx-zone .kx-band{cursor:grab}
.kx-ghost{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-50%) rotate(-8deg);filter:drop-shadow(6px 10px 0 #0003)}
.kx-side{grid-column:2;grid-row:1/3;display:flex;flex-direction:column;gap:12px;min-height:0}
.kx-p{padding:10px 12px;display:flex;flex-direction:column;gap:5px;margin:3px}
.kx-p .hd{display:flex;align-items:center;gap:8px;font-size:13px}
.kx-p .hd b{margin-left:auto;font:700 17px var(--font)}
.kx-p .mini{height:40px;--h:40px;--c:28px;--gap:3px;--sh:5px;overflow:hidden}
.kx-p .st{font-size:11px;color:var(--soft)}
.kx-p .st.bad{color:var(--accent)}
.kx-p .st.good{color:#2f9e7c}
.kx-face{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:700 13px var(--font);color:#fff;flex:none}
.kx-players{display:flex;flex-direction:column;gap:12px}
.kx-log{flex:1;padding:10px 12px;font-size:12px;line-height:1.8;overflow:hidden;margin:3px;min-height:0}
.kx-log b{font:700 13px var(--font)}
.kx-pop{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:20;padding:18px 26px;text-align:center;min-width:360px;pointer-events:none}
.kx-pop .big{font:700 30px var(--font);color:var(--accent);margin:4px 0}
.kx-pop .mid{font:700 18px var(--font)}
.kx-pop .sub{font-size:13px;color:var(--soft);margin-top:4px}
.kx-pop.serve .big{font-size:36px}
.kx-dim{position:absolute;inset:0;background:#2f3e6633;z-index:19;pointer-events:none}
.kx-tout{font:700 40px var(--font);padding:18px 40px;background:var(--accent);color:#fff;animation:kxpulse .5s ease-in-out infinite alternate}
@keyframes kxpulse{to{transform:scale(1.06)}}
.kx-steal{display:flex;flex-direction:column;gap:8px;width:100%;padding:0 10px}
.kx-steal .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.kx-steal button{padding:6px 10px;font:700 14px var(--font);background:var(--chip)}
.kx-outmsg{position:absolute;inset:0;display:grid;place-items:center;background:#f3e1c3cc;z-index:5;font:700 18px var(--font);color:var(--accent);border-radius:4px;text-align:center}
`;

const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821'];

function makeView(ctx) {
  const { me, names, kit } = ctx;
  const root = ctx.board;
  root.innerHTML = `<style>${CSS}</style>
  <div class="kx">
    <div class="kx-top">
      <div class="pb kx-card" data-card></div>
      <div class="pb kx-plate" data-plate><div class="kx-dish" data-dish></div><div class="st" data-pst></div></div>
    </div>
    <div class="pb kx-bench">
      <h2>내 꼬치 <small>재료를 끌어 원하는 자리에 끼워요 · 꼬치 위 재료를 끌어 순서 바꾸기 · 밖으로 끌면 빠져요 · 띠를 재료 위에 놓으면 감싸고, 사이에 놓으면 끼워져요 · 감싼 띠를 끌면 벗겨져요</small></h2>
      <div class="kx-zone" data-zone></div>
      <div class="kx-tray" data-tray></div>
      <div data-outmsg></div>
    </div>
    <div class="kx-side"><div class="kx-players" data-side></div><div class="pb kx-log" data-log></div></div>
  </div>`;
  const $ = (sel) => root.querySelector(sel);
  const els = { log: $('[data-log]'), card: $('[data-card]'), plate: $('[data-plate]'), dish: $('[data-dish]'), pst: $('[data-pst]'), zone: $('[data-zone]'), tray: $('[data-tray]'), outmsg: $('[data-outmsg]'), side: $('[data-side]') };

  let S = null;            // 지금 판
  let sk = [];             // 내가 만드는 꼬치 (이 컴퓨터에만)
  let lastEv = -1;         // 마지막으로 보여 준 사건 번호
  let lock = 0;            // "맛있게 드세요!" 동안 손 멈춤
  let nextFor = -1;        // 다음 주문 넘기기를 건 카드 번호
  let drag = null;         // 끌고 있는 것
  const peeks = {};        // 친구들 꼬치 (실시간으로 받은 것)
  const log = [];

  const name = (p) => (p >= 0 ? names[p] : '');
  const canBuild = () => S && S.phase === 'build' && me >= 0 && !S.out[me] && Date.now() > lock;
  const usedSet = () => { const u = new Set(); for (const it of sk) { if (it.s) u.add(it.s); else { u.add(it.c); if (it.w) u.add(it.w); } } return u; };

  // ---------- 그리기 ----------
  function itemHTML(it, i, mine) {
    if (it.s) return `<div class="kx-sep ${it.s}"${mine ? ` data-i="${i}"` : ''}></div>`;
    return `<div class="kx-cube"${mine ? ` data-i="${i}"` : ''}>${CUBE_SVG[it.c]}${it.w ? `<div class="kx-band ${it.w}"${mine ? ` data-band="${i}"` : ''}></div>` : ''}</div>`;
  }
  function skHTML(items, style = '', mine = false, hint = null) {
    let parts = items.map((it, i) => itemHTML(it, i, mine));
    if (hint && hint.gap !== undefined) parts.splice(hint.gap, 0, '<div class="kx-gap"></div>');
    return `<div class="kx-sk" style="${style}"><div class="stick"></div><div class="handle"${mine ? ' data-handle' : ''}></div>${parts.join('')}</div>`;
  }
  function descOf(items) {
    return items.map((it) => (it.s ? `${NAME[it.s]} 끼우기` : it.w ? `${NAME[it.w]}${JOSA[it.w]} 감싼 ${NAME[it.c]}` : NAME[it.c])).join(' → ');
  }

  function drawCard() {
    const c = cardOf(S), left = S.deck.length - S.at - 1;
    const leftTxt = `<div class="left">남은 카드 ${left}장 · 마지막 6장 사이 어딘가에 '가게 마감'</div>`;
    if (S.over) { els.card.innerHTML = `<div class="hd">가게 마감!</div><div class="pic" style="justify-content:center">오늘 장사 끝!</div>`; return; }
    if (c === TOUT) {
      els.card.innerHTML = `<div class="hd">${kit.mascot(2.2, 'wow')}호객 카드!</div><div class="pic" style="justify-content:center;flex-direction:column;gap:4px;font:700 15px var(--font)">"꼬치!"를 먼저 누르면<br><span style="font-weight:400;font-size:12px;color:var(--soft)">다른 사람 카드 1장을 뺏어요 (스페이스도 돼요)</span></div>${leftTxt}`;
      return;
    }
    const card = CARDS[c];
    els.card.innerHTML = `<div class="hd">${kit.mascot(2.2)}주문 ${S.at + 1}번째<span class="pt">${card.pts}점</span></div>
      <div class="pic">${skHTML(card.items, '--c:54px;--h:80px;--gap:5px;--sh:7px')}</div>
      <div class="desc">손잡이 쪽부터: ${descOf(card.items)}</div>${leftTxt}`;
  }

  function drawPlate() {
    els.plate.classList.remove('over');
    if (S.phase === 'tout') {
      els.dish.innerHTML = `<button class="pb kx-tout" type="button" data-tout>꼬치!</button>`;
      els.dish.querySelector('[data-tout]').onclick = tout;
      els.pst.textContent = '먼저 누른 사람이 카드 1장을 뺏어요';
      return;
    }
    if (S.phase === 'steal') {
      if (S.thief === me) {
        els.dish.innerHTML = `<div class="kx-steal">${S.got.map((g, q) => (q === me || !g.length ? '' : `<div class="row"><b>${esc(name(q))}</b>${g.map((c, i) => `<button class="pb" data-from="${q}" data-idx="${i}">${ptsOf(c)}점</button>`).join('')}</div>`)).join('')}</div>`;
        els.dish.querySelectorAll('[data-from]').forEach((b) => { b.onclick = () => ctx.send({ t: 'steal', from: +b.dataset.from, i: +b.dataset.idx }); });
        els.pst.textContent = '뺏을 카드를 골라!';
      } else {
        els.dish.innerHTML = `<div class="ph">${esc(name(S.thief))}이(가) 뺏을 카드를 고르는 중…</div>`;
        els.pst.textContent = '';
      }
      return;
    }
    if (S.phase === 'show' && S.ev.type === 'serve' && S.ev.ok) {
      els.dish.innerHTML = skHTML(S.ev.sk, '--c:46px;--h:70px;--gap:4px;--sh:6px;width:86%');
      els.pst.textContent = `${name(S.ev.p)}의 꼬치! 곧 다음 주문이 나와요`;
      return;
    }
    els.dish.innerHTML = `<div class="ph">다 만든 꼬치의 <b>손잡이</b>를 잡고<br>여기로 끌어다 놓아요</div>`;
    els.pst.textContent = S.phase === 'build' ? '먼저 올린 꼬치가 맞으면 주문 카드를 가져가요' : '';
  }

  function drawMine(hint = null) {
    els.zone.innerHTML = skHTML(sk, '--c:112px;--h:150px;--gap:10px;--sh:13px', true, hint);
    if (hint && hint.wrap !== undefined) { const c = els.zone.querySelector(`[data-i="${hint.wrap}"]`); if (c) c.classList.add('wraphint'); }
    const used = usedSet();
    els.tray.innerHTML = `<span class="lb">내 재료</span>${CUBES.map((c) => `<div class="kx-slot${used.has(c) ? ' gone' : ''}" data-tc="${c}"><div class="kx-cube" style="--c:76px">${CUBE_SVG[c]}</div><span class="nm">${NAME[c]}</span></div>`).join('')}
      <span style="width:10px"></span>${STRIPS.map((st) => `<div class="kx-slot${used.has(st) ? ' gone' : ''}" data-ts="${st}"><div class="kx-sep ${st}" style="--c:76px"></div><span class="nm">${NAME[st]}</span></div>`).join('')}
      <span class="sp"></span><button class="pb btn" type="button" data-clear>다 빼기</button>`;
    els.tray.querySelector('[data-clear]').onclick = () => { if (!canBuild()) return; sk = []; changedMine(); };
    const out = S && me >= 0 && S.out[me] && S.phase === 'build';
    els.outmsg.innerHTML = out ? `<div class="kx-outmsg">틀린 꼬치를 올려서 이번 주문은 쉬어요<br><span style="font-size:13px;color:var(--soft);font-weight:400">다음 주문을 기다려요</span></div>` : '';
  }

  function drawSide() {
    els.side.innerHTML = names.map((nm, p) => {
      const isMe = p === me;
      let st = '', cls = '';
      if (S.over) st = '';
      else if (S.phase === 'build') { if (S.out[p]) { st = '틀려서 쉬는 중'; cls = 'bad'; } else st = isMe ? '만드는 중' : ctx.isBot(p) ? '열심히 만드는 중…' : '만드는 중…'; }
      else if (S.phase === 'show' && S.win === p) { st = '주문을 가져갔어!'; cls = 'good'; }
      const items = isMe ? sk : peeks[p] || [];
      return `<div class="pb kx-p"${isMe ? ' style="background:var(--on)"' : ''}><div class="hd"><span class="kx-face" style="background:${FACES[p % 4]}">${esc(nm[0])}</span>${esc(nm)}${isMe ? ' (나)' : ''}<b>${total(S, p)}점</b></div>
        ${!isMe && !ctx.isBot(p) ? `<div class="mini">${skHTML(items, '--c:28px;--h:40px;--gap:3px;--sh:5px')}</div>` : ''}
        <div class="st ${cls}">${st ? st + ' · ' : ''}카드 ${S.got[p].length}장</div></div>`;
    }).join('');
  }
  // 가게 소식: 방 게임이면 대화창 안에 작은 글씨로, 연습이면 이 칸에
  const chatMode = !!(ctx.chat && ctx.chat.mount(els.log));
  function addLog(t) { if (chatMode) ctx.chat.system(t); else { log.push(t); drawLog(); } }
  function drawLog() { if (!chatMode) els.log.innerHTML = `<b>가게 소식</b><br>${log.slice(-9).map(esc).join('<br>')}`; }

  function popup(html, cls, ms) {
    root.querySelectorAll('.kx-pop,.kx-dim').forEach((e) => e.remove());
    const box = document.createElement('div');
    box.className = 'pb kx-pop ' + (cls || '');
    box.innerHTML = html;
    const dim = document.createElement('div');
    dim.className = 'kx-dim';
    root.querySelector('.kx').append(dim, box);
    ctx.later(ms, () => { box.remove(); dim.remove(); });
  }

  // ---------- 사건 보여 주기 ----------
  function showEvent(ev) {
    if (ev.type === 'serve') {
      const who = name(ev.p);
      lock = Date.now() + 1300;
      ctx.sound('step');
      popup(`<div style="display:flex;justify-content:center">${kit.mascot(4, 'wow')}</div><div class="mid">${esc(who)}</div><div class="big">"맛있게 드세요!"</div><div class="sub">확인하는 중…</div>`, 'serve', 1250);
      ctx.later(1300, () => {
        if (ev.ok) { ctx.sound(ev.p === me ? 'win' : 'good'); popup(`<div class="mid">정답!</div><div class="big">${esc(who)} +${ptsOf(ev.card)}점</div><div class="sub">곧 다음 주문이 나와요. 모두 처음부터!</div>`, '', 1700); }
        else { ctx.sound('bad'); popup(`<div class="mid">앗, 틀렸어!</div><div class="big" style="font-size:22px">${esc(ev.why)}</div><div class="sub">${esc(who)}은(는) 이번 주문을 쉬어요</div>`, '', 1700); }
        drawAll();
      });
      addLog(`${who}: 맛있게 드세요! → ${ev.ok ? `정답 +${ptsOf(ev.card)}점` : `틀림 (${ev.why})`}`);
      if (ev.ok && ev.p === me) sk = [];   // 가져간 사람은 바로 비워요
    } else if (ev.type === 'reveal') {
      sk = [];   // 새 주문: 모두 꼬치를 다 빼고 처음부터
      ctx.peek({ sk });
      if (ev.card === TOUT) { ctx.sound('good'); popup(`<div class="big">호객 시간!</div><div class="sub">"꼬치!"를 먼저 눌러!</div>`, '', 900); addLog('호객 카드가 나왔어!'); }
      else if (ev.card !== CLOSE) { ctx.sound('flip'); addLog(`새 주문: ${ptsOf(ev.card)}점`); }
      else addLog('가게 마감!');
    } else if (ev.type === 'tout') {
      ctx.sound('good');
      popup(`<div class="mid">${esc(name(ev.p))}이(가) 제일 먼저</div><div class="big">"꼬치!"</div>`, '', 1100);
      addLog(`${name(ev.p)}이(가) 제일 먼저 "꼬치!"`);
    } else if (ev.type === 'steal') {
      const what = ev.card >= 0 ? `${ptsOf(ev.card)}점 카드` : '카드';
      const from = ev.from >= 0 ? `${name(ev.from)}의 ${what}를 뺏었어!` : `덱에서 ${what}를 가져갔어`;
      popup(`<div class="mid">${esc(name(ev.p))}</div><div class="big" style="font-size:22px">${esc(from)}</div>`, '', 1500);
      addLog(`${name(ev.p)}: ${from}`);
    }
  }

  function drawAll() { if (!S) return; drawCard(); drawPlate(); drawMine(); drawSide(); drawLog(); }

  function changedMine() { drawMine(); drawSide(); ctx.peek({ sk }); }

  function tout() { if (S && S.phase === 'tout' && me >= 0) ctx.send({ t: 'tout' }, { quiet: true }); }
  const onKey = (e) => { if (e.target && e.target.closest && e.target.closest('input,textarea')) return; if (e.code === 'Space' && S && S.phase === 'tout') { e.preventDefault(); tout(); } };
  document.addEventListener('keydown', onKey);

  // ---------- 끌어 놓기 ----------
  // 어디에 놓일지 계산: { where: 'zone', gap } | { where: 'zone', wrap } | { where: 'plate' } | { where: 'out' }
  function targetAt(x, y, kind, from) {
    const inside = (el) => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    if (kind === 'handle') return inside(els.plate) ? { where: 'plate' } : { where: 'out' };
    if (!inside(els.zone)) return { where: 'out' };
    const items = [...els.zone.querySelectorAll('[data-i]')];
    if (kind === 'strip') {
      for (const el of items) {
        if (!el.classList.contains('kx-cube')) continue;
        const i = +el.dataset.i, r = el.getBoundingClientRect();
        if (x >= r.left + r.width * 0.2 && x <= r.right - r.width * 0.2 && (!sk[i].w || from === 'band:' + i)) return { where: 'zone', wrap: i };
      }
    }
    let gap = 0;
    for (const el of items) { const r = el.getBoundingClientRect(); if (x > r.left + r.width / 2) gap = +el.dataset.i + 1; }
    return { where: 'zone', gap };
  }

  function startDrag(e, src, ghostHTML, kind) {
    if (!canBuild() && kind !== 'handle') return;
    if (kind === 'handle' && (!canBuild() || !sk.length)) { if (canBuild()) ctx.toast('꼬치가 비어 있어요'); return; }
    e.preventDefault();
    const ghost = document.createElement('div');
    ghost.className = 'kx-ghost';
    ghost.innerHTML = ghostHTML;
    document.body.appendChild(ghost);
    drag = { src, kind, ghost, t: null };
    move(e);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', cancel);
  }
  // 끄는 동안의 꼬치: 옮기는 재료는 원래 자리에서 빼고 보여 줘요
  function skWithout(src) {
    if (src.startsWith('sk:')) { const i = +src.slice(3); return { list: sk.filter((_, j) => j !== i), shift: i }; }
    if (src.startsWith('band:')) { const i = +src.slice(5); return { list: sk.map((it, j) => (j === i ? { c: it.c } : it)), shift: -1 }; }
    return { list: sk, shift: -1 };
  }
  function move(e) {
    if (!drag) return;
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const t = targetAt(e.clientX, e.clientY, drag.kind, drag.src);
    drag.t = t;
    els.plate.classList.toggle('over', t.where === 'plate');
    els.zone.classList.toggle('over', t.where === 'zone');
    if (drag.kind !== 'handle') {
      // 미리보기: 옮기는 재료를 빼고 다시 그린 뒤 자리 표시
      const keep = sk;
      sk = skWithout(drag.src).list;
      const t2 = targetAt(e.clientX, e.clientY, drag.kind, drag.src);
      drawMine(t2.where === 'zone' ? t2 : null);
      drag.t = t2;
      sk = keep;
    }
  }
  function cleanup() {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', cancel);
    if (drag) drag.ghost.remove();
    els.plate.classList.remove('over'); els.zone.classList.remove('over');
    drag = null;
  }
  function cancel() { cleanup(); drawMine(); }
  function up() {
    const d = drag; cleanup();
    if (!d || !d.t) return drawMine();
    if (d.kind === 'handle') {
      if (d.t.where === 'plate' && canBuild()) { ctx.sound('tap'); ctx.send({ t: 'serve', sk: JSON.parse(JSON.stringify(sk)) }); }
      return drawMine();
    }
    if (!canBuild()) return drawMine();
    const base = skWithout(d.src).list.map((it) => ({ ...it }));
    let piece = null;
    if (d.src.startsWith('tc:')) piece = { c: d.src.slice(3) };
    else if (d.src.startsWith('ts:')) piece = { s: d.src.slice(3) };
    else if (d.src.startsWith('sk:')) piece = { ...sk[+d.src.slice(3)] };
    else if (d.src.startsWith('band:')) piece = { s: sk[+d.src.slice(5)].w };
    if (d.t.where === 'zone' && piece) {
      if (d.t.wrap !== undefined && piece.s && base[d.t.wrap] && base[d.t.wrap].c && !base[d.t.wrap].w) base[d.t.wrap].w = piece.s;
      else if (d.t.gap !== undefined) base.splice(Math.min(d.t.gap, base.length), 0, piece);
      ctx.sound('step');
    }
    sk = base;   // 밖에 놓으면 빠진 채로 (재료함으로 돌아가요)
    changedMine();
  }

  root.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-tc],[data-ts],[data-band],[data-i],[data-handle]');
    if (!t || !root.contains(t)) return;
    if (t.dataset.handle !== undefined) return startDrag(e, 'handle', skHTML(sk, '--c:44px;--h:60px;--gap:4px;--sh:6px;width:auto'), 'handle');
    if (t.dataset.band !== undefined) { const i = +t.dataset.band; return startDrag(e, 'band:' + i, `<div class="kx-sep ${sk[i].w}" style="--c:80px"></div>`, 'strip'); }
    if (t.dataset.tc) return startDrag(e, 'tc:' + t.dataset.tc, `<div class="kx-cube" style="--c:104px">${CUBE_SVG[t.dataset.tc]}</div>`, 'cube');
    if (t.dataset.ts) return startDrag(e, 'ts:' + t.dataset.ts, `<div class="kx-sep ${t.dataset.ts}" style="--c:80px"></div>`, 'strip');
    if (t.dataset.i !== undefined) {
      const i = +t.dataset.i, it = sk[i];
      return startDrag(e, 'sk:' + i, it.s ? `<div class="kx-sep ${it.s}" style="--c:80px"></div>` : `<div class="kx-cube" style="--c:84px">${CUBE_SVG[it.c]}${it.w ? `<div class="kx-band ${it.w}"></div>` : ''}</div>`, it.s ? 'strip' : 'cube');
    }
  });

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  return {
    draw(state) {
      const first = S === null;
      S = state;
      if (first) lastEv = S.ev.k;
      else if (S.ev.k !== lastEv) { lastEv = S.ev.k; showEvent(S.ev); }
      if (drag && !canBuild() && drag.kind !== 'handle') cancel();
      drawAll();
      // 다음 주문 넘기기: 주문을 가져간 사람이 먼저, 안 되면 다른 사람이 조금 뒤에
      if (S.phase === 'show' && nextFor !== S.at && me >= 0) {
        nextFor = S.at;
        const at = S.at;
        ctx.later(S.win === me ? 2800 : 4800 + me * 400, () => { if (S.phase === 'show' && S.at === at) ctx.send({ t: 'next' }, { quiet: true }); });
      }
    },
    peek(p, data) { if (data && Array.isArray(data.sk) && validSk(data.sk)) { peeks[p] = data.sk; if (S) drawSide(); } },
    dispose() { document.removeEventListener('keydown', onKey); cleanup(); },
  };
}
