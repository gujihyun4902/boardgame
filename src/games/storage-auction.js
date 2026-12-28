// 데구리 창고 경매: 창고 안 물건을 각자 하나씩만 몰래 보고, 입으로 속이면서 값을 부르는 3~6명 경매 게임이에요.
//  - 돈 단위는 모두 '만 원'이에요. 값은 "얼마 더"가 아니라 "얼마!"로 보내서 여럿이 동시에 눌러도 안 꼬여요.
//  - 낙찰 초읽기는 화면이 재고, 규칙은 { t:'sold', k } 의 k(몇 번째 부른 값인지)가 맞을 때만 받아 줘요.

const START = 100, LOTS = 8, STEPS = [5, 10, 30];

// ---------- 물건 그림 (64x64) ----------
const K = '#3b2b3a';
const svg = (b) => `<svg viewBox="0 0 64 64" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ART = {
  chair: '<path d="M18 8h26l-2 26H20z" fill="#c98548"/><path d="M26 9v24M36 9v24"/><path d="M14 34h36v8H14z" fill="#e2a262"/><path d="M18 42l-3 15M46 42l3 15M21 50h22"/>',
  doll: '<path d="M17 23C11 12 20 6 25 14M47 23C53 12 44 6 39 14" fill="#ffb84d"/><ellipse cx="32" cy="46" rx="14" ry="12" fill="#ffb84d"/><circle cx="32" cy="27" r="16" fill="#ffd36e"/><ellipse cx="32" cy="47" rx="8" ry="7" fill="#fff1c9"/><path d="M26 25v3M38 25v3" stroke-width="3.4"/><path d="M29 33q3 3 6 0"/><path d="M22 41q10 6 20 0" stroke="#e2502f" stroke-width="4"/>',
  lp: '<path d="M8 12h36v40H8z" fill="#e2502f"/><circle cx="38" cy="32" r="20" fill="#2e2733"/><circle cx="38" cy="32" r="14" stroke="#5d5266" stroke-width="1.4"/><circle cx="38" cy="32" r="10" stroke="#5d5266" stroke-width="1.4"/><circle cx="38" cy="32" r="6" fill="#ffd15c"/><circle cx="38" cy="32" r="1" fill="#2e2733"/>',
  calf: '<path d="M14 30q2-8 12-8h18q8 0 8 10v8h-5v14h-7V44H27v10h-7V42q-6-2-6-12z" fill="#ffd042"/><path d="M8 20q4-9 12-6l6 5q1 13-8 14-9 0-10-13z" fill="#ffe07a"/><path d="M10 15L7 8M20 13l3-7M14 22v2M20 21v2"/><path d="M52 30q6 4 3 12"/><path d="M34 27h10" stroke="#fff8d6"/>',
  vase: '<path d="M26 7h12v7q-1 4 5 8 8 6 5 17-3 11-8 18H24q-5-7-8-18-3-11 5-17 6-4 5-8z" fill="#7fc4ae"/><path d="M25 14h14M19 44h26"/><path d="M24 32q8-9 16 0-8 7-16 0z" fill="#dff3ea" stroke-width="1.8"/><path d="M22 26q-3 4-2 9" stroke="#dff3ea"/>',
  ring: '<circle cx="32" cy="42" r="15" stroke="#3b2b3a" stroke-width="8"/><circle cx="32" cy="42" r="15" stroke="#ffd042" stroke-width="4"/><path d="M22 8h20l7 8-17 17-17-17z" fill="#aee6ff"/><path d="M15 16h34M26 16l6 17 6-17-6-8z" stroke-width="1.8"/><path d="M54 6v6M51 9h6M9 26v6M6 29h6" stroke="#e0a417"/>',
  paint: '<path d="M7 11h50v42H7z" fill="#d79a34"/><path d="M14 18h36v28H14z" fill="#3a6db0"/><circle cx="41" cy="26" r="5" fill="#ffe27a" stroke-width="1.6"/><path d="M14 46V37q9-9 17 0 8-7 19 2v7z" fill="#4c9a62"/><path d="M18 25q5-4 9 0t8 0" stroke="#bfe2ff" stroke-width="2"/>',
  watch: '<path d="M23 5h18l2 16H21zM21 43h22l-2 16H23z" fill="#7a4b32"/><circle cx="32" cy="32" r="16" fill="#ffd042"/><circle cx="32" cy="32" r="11" fill="#fffaf0"/><path d="M32 25v7l5 3"/><path d="M48 30h4v4h-4" fill="#ffd042"/>',
  crown: '<path d="M9 48L6 20l14 11L32 10l12 21 14-11-3 28z" fill="#ffd042"/><path d="M9 48h46v7H9z" fill="#e9ae22"/><circle cx="32" cy="40" r="4" fill="#e2502f"/><circle cx="19" cy="41" r="3" fill="#5bb8e8"/><circle cx="45" cy="41" r="3" fill="#5bb8e8"/>',
  piano: '<path d="M8 12h48v22H8z" fill="#4a3a52"/><path d="M5 34h54v10H5z" fill="#fffaf0"/><path d="M14 34v10M23 34v10M32 34v10M41 34v10M50 34v10" stroke-width="1.6"/><path d="M14 35v4M23 35v4M41 35v4M50 35v4" stroke-width="4"/><path d="M10 44v14M54 44v14"/><path d="M24 18h16v9H24z" fill="#fff1c9" stroke-width="1.8"/>',
  moto: '<circle cx="14" cy="45" r="10" fill="#55495c"/><circle cx="50" cy="45" r="10" fill="#55495c"/><circle cx="14" cy="45" r="4" fill="#e9e4da"/><circle cx="50" cy="45" r="4" fill="#e9e4da"/><path d="M14 45l8-16h20l8 16" /><path d="M18 26h14l5 4h8l-4 12H26z" fill="#e2502f"/><path d="M8 24h16l2 5H12z" fill="#3b2b3a"/><path d="M45 32L40 15h-6"/><circle cx="46" cy="24" r="4" fill="#ffe27a"/>',
  tv: '<path d="M6 13h52v35H6z" fill="#4a3f52"/><path d="M11 18h42v25H11z" fill="#8fd0f0"/><path d="M11 43l15-13 9 7 7-5 11 9v2z" fill="#61b274" stroke-width="1.6"/><path d="M22 56h20M32 48v8"/>',
  game: '<path d="M18 20h28q10 0 13 17 2 15-6 15-5 0-10-10H21q-5 10-10 10-8 0-6-15 3-17 13-17z" fill="#8c7ae6"/><path d="M20 26v10M15 31h10" stroke="#fff" stroke-width="4"/><circle cx="42" cy="34" r="2.6" fill="#ffd042" stroke-width="1.4"/><circle cx="48" cy="28" r="2.6" fill="#ff7a59" stroke-width="1.4"/><path d="M32 20q0-8 9-10"/>',
  bike: '<circle cx="15" cy="43" r="11"/><circle cx="49" cy="43" r="11"/><path d="M15 43l10-19h17l7 19M25 24l8 19H15M33 43l9-19" stroke="#2f9e8a" stroke-width="3.6"/><path d="M20 20h9M42 24l-2-8h8"/><circle cx="33" cy="43" r="3" fill="#ffd042"/>',
  guitar: '<path d="M37 27L52 8l5 4-15 19" fill="#7a4b32"/><path d="M36 25q9 2 8 11-1 5-5 6-1 14-15 15Q9 57 8 43q0-12 13-14 2-7 15-4z" fill="#e2934a"/><circle cx="27" cy="40" r="5" fill="#3b2b3a"/><path d="M16 48l7 6"/>',
  camera: '<path d="M22 13h18l4 7H18z" fill="#6c6074"/><path d="M6 20h52v32H6z" fill="#4a3f52"/><path d="M6 26h52v4H6z" fill="#e2502f" stroke-width="1.6"/><circle cx="32" cy="37" r="12" fill="#e9e4da"/><circle cx="32" cy="37" r="7" fill="#5bb8e8"/><circle cx="30" cy="35" r="1.6" fill="#fff" stroke="none"/>',
  washer: '<path d="M11 7h42v50H11z" fill="#f4f1ea"/><path d="M11 18h42"/><circle cx="32" cy="37" r="13" fill="#c9c3d1"/><circle cx="32" cy="37" r="9" fill="#8fd0f0"/><path d="M24 38q4-4 8 0t8 0" stroke="#fff"/><circle cx="46" cy="12.5" r="1.8" fill="#e2502f"/><path d="M17 12.500h10"/>',
  tent: '<path d="M32 11L5 53h54z" fill="#f59a3c"/><path d="M32 11l-9 42h18z" fill="#5a3d2b"/><path d="M32 11l-2-5M32 11l3-4M5 53l-2 4M59 53l2 4"/><path d="M32 11l-14 42" stroke="#ffd9a3" stroke-width="2"/>',
  fan: '<path d="M32 40v14M20 57h24q0-5-12-5t-12 5z" fill="#5bb8e8"/><circle cx="32" cy="24" r="18" fill="#eaf7fd"/><path d="M32 24q-10-14 0-15t0 15q15-5 13 4t-13-4q-3 16-10 10t10-10z" fill="#8fd0f0"/><circle cx="32" cy="24" r="3" fill="#ffd042"/>',
  ramen: '<path d="M7 22l25-10 25 10v27L32 58 7 49z" fill="#d9a066"/><path d="M7 22l25 9 25-9M32 31v27"/><path d="M12 31l14 5v11l-14-5z" fill="#e2502f" stroke-width="1.8"/><path d="M15 36q2-2 4 1t5 1" stroke="#ffe27a" stroke-width="2"/>',
  cat: '<path d="M18 56q-4-20 8-24h12q12 4 8 24z" fill="#f2a65a"/><path d="M15 12l8 5h18l8-5v16q-2 11-17 11T15 28z" fill="#f7b770"/><path d="M25 24v3M39 24v3" stroke-width="3.4"/><path d="M29 31q1.500 2 3 0 1.500 2 3 0M10 27l7 1M10 33l7-1M54 27l-7 1M54 33l-7-1" stroke-width="1.8"/><path d="M46 52q12 0 9-13"/>',
  sock: '<path d="M22 7h18v25l12 12q5 6-1 11-5 4-11-1L24 40q-2-2-2-6z" fill="#f0ece2"/><path d="M22 7h18v8H22z" fill="#e2502f"/><path d="M22 21h18" stroke="#5bb8e8" stroke-width="3"/><circle cx="46" cy="49" r="4" fill="#f7b9a0"/>',
  umbrella: '<path d="M8 30Q14 9 34 9t23 24l-9-4-7 6-8-6-8 5-8-7z" fill="#9b8bd6"/><path d="M33 9l-1-4M33 29l-3 22q-1 7-7 5t-3-7"/><path d="M41 35l6 9M57 33l3 8"/>',
  plant: '<path d="M18 38h28l-4 19H22z" fill="#cf7446"/><path d="M15 33h34v6H15z" fill="#e08a58"/><path d="M32 33q0-14-9-19-9-3-13 6M32 33q1-18 12-20 8 0 9 10"/><path d="M10 20q-3 8 2 11 4-5-2-11zM53 23q4 7 0 11-5-4 0-11z" fill="#b39a4a"/>',
  kimchi: '<path d="M8 17h48v36H8z" fill="#cfd6c4"/><path d="M8 17l5-8h38l5 8z" fill="#b5bda8"/><path d="M12 53v4M52 53v4M8 30h48"/><path d="M20 30q1 10 4 10t3-6 4 0 3 9 4-6 3-7" fill="#c93a2a"/><path d="M21 5q-4-3 0-6M33 5q-4-3 0-6M45 5q-4-3 0-6" transform="translate(0 4)" stroke="#7a9a3a"/>',
  tire: '<ellipse cx="32" cy="45" rx="25" ry="12" fill="#4a4250"/><ellipse cx="32" cy="34" rx="25" ry="12" fill="#5d5464"/><ellipse cx="32" cy="22" rx="25" ry="12" fill="#6e6476"/><ellipse cx="32" cy="22" rx="12" ry="5" fill="#2e2733"/><path d="M12 28l3 4M22 32l2 4M42 32l-2 4M52 28l-3 4" stroke-width="1.8"/>',
  hive: '<path d="M32 9q12 0 14 9 8 3 7 11 5 7-2 13-1 9-10 9-9 8-18 0-9 0-10-9-7-6-2-13-1-8 7-11 2-9 14-9z" fill="#e9ae22"/><path d="M18 19h28M12 30h40M13 42h38" stroke-width="1.8"/><circle cx="32" cy="36" r="5" fill="#3b2b3a"/><ellipse cx="54" cy="13" rx="5" ry="3.500" fill="#ffe27a" stroke-width="1.8"/><ellipse cx="9" cy="17" rx="5" ry="3.500" fill="#ffe27a" stroke-width="1.8"/><path d="M53 9l-3-4M56 9l2-4M8 13L5 9M11 13l2-4" stroke-width="1.6"/>',
  debt: '<path d="M13 6h30l9 9v43H13z" fill="#fffaf0"/><path d="M43 6v9h9"/><path d="M20 22h20M20 29h24M20 36h15" stroke-width="2"/><circle cx="41" cy="46" r="8" stroke="#d3322a" stroke-width="3"/><path d="M37 46h8M41 42v8" stroke="#d3322a" stroke-width="2.4"/>',
  toilet: '<path d="M12 7h18v24H12z" fill="#f4f1ea"/><path d="M12 31h40q0 14-14 16l3 10H18l2-11q-8-4-8-15z" fill="#fffdf8"/><path d="M28 31q12-7 24 0" fill="#e4dfd4"/><path d="M17 13h6M24 47l5-7-4-3 5-6M42 31l-3 6 4 3" stroke-width="2"/>',
  mattress: '<path d="M5 26l12-9h42v20l-12 12H5z" fill="#e8dcc0"/><path d="M5 26h42l12-9M47 26v23M5 37h42" /><circle cx="17" cy="33" r="5" fill="#7f9a55" stroke="none"/><circle cx="33" cy="42" r="6" fill="#6d8a48" stroke="none"/><circle cx="37" cy="21.500" r="3.500" fill="#7f9a55" stroke="none"/><path d="M12 49v5M42 49v5"/>',
  rats: '<path d="M8 46q0-17 17-17 12 0 17 17z" fill="#a9a0b3"/><circle cx="17" cy="28" r="6" fill="#f0b7b7"/><path d="M36 38v1M42 46l-3-3" stroke-width="3.4"/><path d="M8 45q-6-6 0-12" stroke="#c98b94"/><path d="M36 56q0-11 11-11 9 0 13 11z" fill="#c3bccb"/><circle cx="42" cy="44" r="4" fill="#f0b7b7"/><path d="M54 51v.5M8 56q0-7 8-7 7 0 10 7z" fill="#c3bccb"/>',
  safe: '<path d="M8 8h48v44H8z" fill="#7f8ea3"/><path d="M14 14h36v32H14z" fill="#9fb0c6"/><circle cx="32" cy="30" r="9" fill="#e9e4da"/><path d="M32 21v18M23 30h18"/><path d="M14 52v5M50 52v5M46 20v5M46 35v5"/>',
};
// 이름, 값, 종류(set 모으는 물건 / rich 보물 / good / meh / junk 쓰레기 / safe)
const ITEMS = {
  chair: ['짝 의자', 3, 'set'], doll: ['데구리 인형', 3, 'set'], lp: ['옛날 LP판', 3, 'set'],
  calf: ['금송아지', 55, 'rich'], ring: ['다이아 반지', 50, 'rich'], crown: ['누군가의 왕관', 48, 'rich'],
  vase: ['고려청자', 45, 'rich'], paint: ['유명한 그림', 40, 'rich'], watch: ['명품 시계', 40, 'rich'],
  moto: ['오토바이', 28, 'good'], piano: ['피아노', 25, 'good'], camera: ['카메라', 20, 'good'], game: ['게임기', 16, 'good'],
  tv: ['TV', 15, 'good'], guitar: ['기타', 14, 'good'], washer: ['세탁기', 12, 'good'], bike: ['자전거', 10, 'good'],
  tent: ['캠핑 텐트', 8, 'good'], fan: ['선풍기', 5, 'good'],
  ramen: ['라면 한 박스', 1, 'meh'], cat: ['길고양이', 0, 'meh'], sock: ['양말 한 짝', 0, 'meh'],
  umbrella: ['고장 난 우산', 0, 'meh'], plant: ['시든 화분', 1, 'meh'],
  debt: ['전 주인 빚 문서', -30, 'junk'], kimchi: ['썩은 김치냉장고', -20, 'junk'], rats: ['쥐 가족', -18, 'junk'],
  hive: ['벌집', -15, 'junk'], mattress: ['곰팡이 매트리스', -14, 'junk'], tire: ['폐타이어', -12, 'junk'], toilet: ['깨진 변기', -10, 'junk'],
  safe: ['잠긴 금고', 0, 'safe'],
};
const SETS = ['chair', 'doll', 'lp'];
const nameOf = (k) => ITEMS[k][0], valOf = (k) => ITEMS[k][1], kindOf = (k) => ITEMS[k][2];
const art = (k) => svg(ART[k]);
// 같은 것을 모으면 받는 덤: 2개 15만, 3개 60만, 4개부터 90만
const setBonus = (c) => (c >= 4 ? 90 : c === 3 ? 60 : c === 2 ? 15 : 0);
const count = (bag, k) => bag.filter((x) => x === k).length;
const bagWorth = (bag) => SETS.reduce((t, k) => t + setBonus(count(bag, k)) + 3 * count(bag, k), 0);
const total = (s, i) => s.money[i] - s.loan[i] + bagWorth(s.bag[i]) + (s.safeOwner === i ? s.safe : 0);
const won = (v) => (v < 0 ? '-' : '') + Math.abs(v) + '만';
const signed = (v) => (v > 0 ? '+' : '') + won(v);

// ---------- 규칙 (순수 함수) ----------
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HINTS = {
  rich: '번쩍! 보물이 있어!',
  norich: '비싼 보물은 없대…',
  junk: '킁킁… 쓰레기가 2개 이상!',
  nojunk: '쓰레기는 하나도 없어!',
  set: '모으는 물건이 2개 이상!',
  none: '여긴 소문이 없네…',
};
function hintFor(items, r) {
  const c = (k) => items.filter((x) => kindOf(x) === k).length, ok = [];
  ok.push(c('rich') ? 'rich' : 'norich');
  if (c('junk') >= 2) ok.push('junk'); else if (!c('junk')) ok.push('nojunk');
  if (c('set') >= 2) ok.push('set');
  return r() < 0.2 ? 'none' : ok[Math.floor(r() * ok.length)];
}
function setup(n, r) {
  const k = n + 2, last = Math.min(12, k * 2), T = (LOTS - 1) * k + last;
  const byKind = (kind) => shuffle(Object.keys(ITEMS).filter((x) => kindOf(x) === kind), r);
  const take = (kind, c) => { const src = byKind(kind); return Array.from({ length: c }, (_, i) => src[i % src.length]); };
  const sets = take('set', n >= 5 ? 15 : 12), rich = take('rich', Math.round(T * 0.13));
  const junk = take('junk', Math.round(T * 0.2)), meh = take('meh', Math.round(T * 0.11));
  const deck = [...sets, ...rich, ...junk, ...meh, 'safe'];
  deck.push(...take('good', T - deck.length));
  shuffle(deck, r);
  const lots = Array.from({ length: LOTS }, (_, i) => {
    const items = deck.splice(0, i === LOTS - 1 ? last : k);
    return {
      items, hint: hintFor(items, r),
      mood: Array.from({ length: n }, () => Math.round((0.65 + r() * 0.65) * 100) / 100),   // 데구리의 씀씀이
      lie: Array.from({ length: n }, () => r() < 0.4), line: Array.from({ length: n }, () => Math.floor(r() * 3)),
    };
  });
  const z = (v) => Array(n).fill(v);
  return {
    n, lots, i: 0, phase: 'bid', price: 0, top: -1, k: 0, out: z(false), extra: z(-1),
    money: z(START), loan: z(0), bag: Array.from({ length: n }, () => []),
    peeked: z(false), dumped: z(false), gift: null, hist: [],
    safe: [0, 5, 50, 90][Math.floor(r() * 4)], safeOwner: -1,
  };
}
// p가 이 창고에서 본 물건 번호들 (마지막 창고는 두 개씩)
function seen(s, p) {
  const len = s.lots[s.i].items.length, a = [p];
  if (s.i === LOTS - 1 && p + s.n < len) a.push(p + s.n);
  if (s.extra[p] >= 0) a.push(s.extra[p]);
  return a;
}
const canBid = (s, p) => !s.out[p] && p !== s.top && s.money[p] >= s.price + 5;
function settleBid(s) {
  if (s.out.some((_, p) => canBid(s, p))) return s;
  return close(s);
}
function close(s) {
  if (s.top >= 0) s.money[s.top] -= s.price;
  s.phase = 'open'; s.gift = null;
  return s;
}
const lotSum = (items) => items.reduce((t, k) => t + valOf(k), 0);
function nextLot(s) {
  const { items } = s.lots[s.i];
  if (s.top >= 0) {
    items.forEach((k, i) => {
      const to = s.gift && s.gift.i === i ? s.gift.to : s.top;
      if (kindOf(k) === 'set') s.bag[to].push(k);
      else if (k === 'safe') s.safeOwner = to;
      else s.money[to] += valOf(k);
    });
  }
  s.hist.push({ p: s.top, price: s.price, sum: lotSum(items), gift: s.gift ? s.gift.to : -1 });
  s.i++; s.price = 0; s.top = -1; s.k = 0; s.gift = null;
  s.out = s.out.map(() => false); s.extra = s.extra.map(() => -1);
  if (s.i >= LOTS) { s.phase = 'final'; return s; }
  s.phase = 'bid';
  s.money.forEach((_, p) => { while (s.money[p] < 20) { s.money[p] += 30; s.loan[p] += 30; } });
  return s;
}
function play(state, p, a) {
  if (!a || p < 0 || p >= state.n) return null;
  const s = structuredClone(state);
  if (a.t === 'next') {
    if (a.i !== s.i) return null;
    if (s.phase === 'open') return nextLot(s);
    if (s.phase === 'final') { s.phase = 'end'; return s; }
    return null;
  }
  if (s.phase === 'bid') {
    if (a.i !== s.i) return null;
    if (a.t === 'bid') {
      if (s.out[p] || p === s.top || !Number.isInteger(a.v) || a.v % 5 || a.v <= s.price || a.v > s.price + 30 || a.v > s.money[p]) return null;
      s.price = a.v; s.top = p; s.k++;
      return settleBid(s);
    }
    if (a.t === 'pass') {
      if (s.out[p] || p === s.top) return null;
      s.out[p] = true;
      return settleBid(s);
    }
    if (a.t === 'peek') {
      if (s.peeked[p] || s.out[p]) return null;
      const mine = seen(s, p), len = s.lots[s.i].items.length;
      const known = s.n * (s.i === LOTS - 1 ? 2 : 1);
      let pool = []; for (let i = known; i < len; i++) pool.push(i);      // 아무도 못 본 것부터
      if (!pool.length) for (let i = 0; i < len; i++) if (!mine.includes(i)) pool.push(i);
      s.peeked[p] = true; s.extra[p] = pool[(p * 5 + s.i * 3) % pool.length];
      return s;
    }
    if (a.t === 'sold') return a.k === s.k ? close(s) : null;
    return null;
  }
  if (s.phase === 'open' && a.t === 'dump') {
    if (p !== s.top || s.dumped[p] || s.gift || a.i !== s.i) return null;
    if (!Number.isInteger(a.x) || a.x < 0 || a.x >= s.lots[s.i].items.length) return null;
    if (!Number.isInteger(a.to) || a.to < 0 || a.to >= s.n || a.to === p) return null;
    s.dumped[p] = true; s.gift = { i: a.x, to: a.to };
    return s;
  }
  return null;
}

// ---------- 데구리 ----------
const worthFor = (s, p, k) => (kindOf(k) === 'set' ? bagWorth([...s.bag[p], k]) - bagWorth(s.bag[p]) + 4 : k === 'safe' ? 30 : valOf(k));
function limit(s, p) {
  const lot = s.lots[s.i], mine = seen(s, p);
  let v = mine.reduce((t, i) => t + worthFor(s, p, lot.items[i]), 0) + (lot.items.length - mine.length) * 8;
  v += { rich: 22, norich: -14, junk: -14, nojunk: 14, set: 8, none: 0 }[lot.hint];
  return Math.min(s.money[p], v * lot.mood[p]);
}
const worst = (items) => items.reduce((b, k, i) => (valOf(k) < valOf(items[b]) ? i : b), 0);
const canDump = (s) => s.phase === 'open' && s.top >= 0 && !s.dumped[s.top] && !s.gift && valOf(s.lots[s.i].items[worst(s.lots[s.i].items)]) < 0;
function bot(s, p, r) {
  if (s.phase === 'final') return { t: 'next', i: s.i };
  if (s.phase === 'open') {
    const { items } = s.lots[s.i], w = worst(items);
    if (p === s.top && canDump(s) && valOf(items[w]) <= (s.i >= 5 ? -10 : -18)) {
      let to = -1;
      for (let q = 0; q < s.n; q++) if (q !== p && (to < 0 || total(s, q) > total(s, to))) to = q;
      return { t: 'dump', i: s.i, x: w, to };
    }
    return { t: 'next', i: s.i };
  }
  if (s.phase !== 'bid' || !(!s.out[p] && p !== s.top)) return null;
  const L = limit(s, p);
  if (!s.peeked[p] && s.i >= 2 && s.lots[s.i].mood[p] > 1.1) return { t: 'peek', i: s.i };
  const room = L - s.price;
  if (room < 5) return { t: 'pass', i: s.i };
  const step = room >= 45 && r() < 0.25 ? 30 : room >= 15 && r() < 0.45 ? 10 : 5;
  return { t: 'bid', i: s.i, v: s.price + step };
}

// 문이 열리고 물건이 다 나올 때까지 걸리는 시간
const stepMs = (len) => (len > 9 ? 560 : 780);
const openMs = (s) => 1500 + s.lots[s.i].items.length * stepMs(s.lots[s.i].items.length);
const FINAL_MS = 7000;

// ---------- 화면 ----------
const FACES = ['#ff7a59', '#5b7cff', '#2fae86', '#e39512', '#9a70ee', '#f0587f'];
const SHOUTS = ['이거 대박 😍', '쓰레기야 🤢', '사지 마 ✋', '너 가져 😏', '쫄? 🐥', '헐 😱', '제발 🙏', 'ㅋㅋㅋㅋ'];
const BARK = {
  good: ['나 엄청난 거 봤다!', '이건 꼭 사야 돼!', '오… 이거 비싼 건데?'],
  bad: ['으… 나라면 안 사', '냄새나는데?', '이 창고 별로야'],
  meh: ['음… 모르겠는데', '그냥 그래', '비밀이야!'],
};
const THEME = {
  '--bg': '#f8e6c4', '--check': '#efd6a888', '--card': '#fffaf0', '--ink': '#3b2b3a', '--soft': '#8a7568', '--shade': '#dcbf8f',
  '--chip': '#ffe3a1', '--line': '#ecdcbc', '--accent': '#d9472b', '--on': '#fff0bf',
};
const CSS = `
.sa{flex:1;min-height:0;display:flex;flex-direction:column;gap:9px;color:var(--ink);position:relative}
.sa-say{flex:none;height:52px;display:flex;align-items:center;gap:9px;padding:7px 10px}
.sa-say .m{flex:none}.sa-say b{display:block;font-size:13px;line-height:1.3;white-space:nowrap}.sa-say span{display:block;font-size:12px;color:var(--soft);line-height:1.35}
.sa-say .no{margin-left:auto;flex:none;font-size:12px;font-weight:700;background:var(--chip);padding:3px 8px;white-space:nowrap}
.sa-ware{flex:1;min-height:170px;margin:3px;position:relative;overflow:hidden;background:#4b3a4c;
  box-shadow:0 -3px 0 var(--ink),0 3px 0 var(--ink),-3px 0 0 var(--ink),3px 0 0 var(--ink),6px 6px 0 var(--shade)}
.sa-in{position:absolute;inset:0;display:flex;flex-direction:column;padding:8px 10px 24px;background:radial-gradient(90% 70% at 50% 0,#8a6a5c,#4b3a4c 75%)}
.sa-items{flex:1;min-height:0;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:6px 4px}
.sa-it{position:relative;width:var(--w);text-align:center;color:#fff;visibility:hidden}
.sa-it.on{visibility:visible;animation:sapop .38s ease-out}
.sa-it .pic{width:var(--p);height:var(--p);margin:0 auto;border-radius:12px;padding:4px;background:#fff3d6}
.sa-it.rich .pic{background:#ffe27a;box-shadow:0 0 0 3px #fff,0 0 18px 4px #ffd042}
.sa-it.junk .pic{background:#c9d1a6}.sa-it.set .pic{background:#cfe9ff}
.sa-it svg{width:100%;height:100%;display:block}
.sa-it small{display:block;font-size:10px;line-height:1.25;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sa-it b{display:block;font-size:13px;line-height:1.2;color:#ffe9a8}.sa-it.junk b{color:#ffab98}
.sa-it .to{position:absolute;inset:auto 0 26px;font-size:10px;font-weight:700;background:var(--accent);color:#fff;padding:2px 0}
.sa-it.gone .pic{opacity:.35}
.sa-sum{flex:none;height:28px;display:flex;justify-content:center;align-items:center;gap:8px;color:#fff;font-size:13px;white-space:nowrap}
.sa-sum b{font-size:18px}.sa-sum b.up{color:#a9f0c4}.sa-sum b.dn{color:#ffab98}
.sa-door{position:absolute;inset:0;transition:transform .9s cubic-bezier(.6,0,.3,1);border-bottom:8px solid #2b5d68;
  background:repeating-linear-gradient(#4d9aa6 0 13px,#3f8793 13px 17px,#62afba 17px 19px)}
.sa-ware.open .sa-door{transform:translateY(-101%)}
.sa-ware.shake .sa-door{animation:sashake .35s}
.sa-num{position:absolute;left:12px;top:10px;font:700 34px/1 var(--font);color:#ffffffb8}
.sa-plate{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(230px,70%);text-align:center;padding:12px 10px 11px;background:#fffaf0;
  box-shadow:0 0 0 3px var(--ink),0 6px 0 3px #0003}
.sa-plate small{display:block;font-size:12px;color:var(--soft)}
.sa-plate .pr{font:700 42px/1.15 var(--font);color:var(--accent);white-space:nowrap}
.sa-plate .wh{display:inline-block;font-size:13px;font-weight:700;color:#fff;background:var(--c,#8a7568);padding:3px 10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sa-plate.hit{animation:sahit .28s}
.sa-cnt{position:absolute;right:12px;top:10px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:700 28px var(--font);background:#ffd042;box-shadow:0 0 0 3px var(--ink);visibility:hidden}
.sa-cnt.on{visibility:visible}.sa-cnt.hot{background:var(--accent);color:#fff}
.sa-ppl{flex:none;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:6px;margin:0 3px}
.sa-p{position:relative;min-height:46px;padding:5px 4px 4px;background:var(--card);box-shadow:inset 0 0 0 2px var(--line),inset 0 4px 0 var(--c);text-align:center}
.sa-p .nm{font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.sa-p .mo{font-size:12px;color:var(--accent);font-weight:700}
.sa-p .st{display:flex;justify-content:center;gap:2px;height:19px;align-items:center;font-size:10px;color:var(--soft)}
.sa-p .st span{display:flex;align-items:center;font-weight:700;color:var(--ink)}.sa-p .st svg{width:17px;height:17px}
.sa-p.lead{background:#fff0bf;box-shadow:inset 0 0 0 3px var(--c),inset 0 4px 0 var(--c)}
.sa-p.out{opacity:.5}
.sa-b{position:absolute;left:50%;bottom:calc(100% + 3px);transform:translateX(-50%);z-index:4;background:#fff;padding:5px 8px;font-size:12px;font-weight:700;line-height:1.25;white-space:nowrap;box-shadow:0 0 0 2px var(--ink);animation:sapop .2s ease-out;pointer-events:none}
.sa-p:first-child .sa-b{left:0;transform:none}.sa-p:last-child .sa-b{left:auto;right:0;transform:none}
.sa-me{flex:none;display:flex;gap:9px;align-items:stretch;margin:0 3px}
.sa-mine{flex:1;display:flex;gap:6px;align-items:center;padding:6px 9px;background:#fff;box-shadow:inset 0 0 0 2px var(--ink);min-height:66px}
.sa-mine .one{display:flex;align-items:center;gap:7px;flex:1}
.sa-mine .one>i{flex:none;width:48px;height:48px;border-radius:10px;padding:3px;background:#fff3d6}.sa-mine .one.junk>i{background:#dbe0bd}.sa-mine .one.rich>i{background:#ffe27a}.sa-mine .one.set>i{background:#cfe9ff}
.sa-mine svg{width:100%;height:100%;display:block}
.sa-mine small{display:block;font-size:10.5px;color:var(--soft);line-height:1.3}.sa-mine b{display:block;font-size:13px;line-height:1.3}
.sa-mine .v{color:#2b8a5e}.sa-mine .junk .v{color:var(--accent)}
.sa-mine.many .one{flex-direction:column;gap:1px;text-align:center}.sa-mine.many .one>i{width:34px;height:34px}.sa-mine.many b{font-size:11px}.sa-mine.many small{display:none}
.sa-peek{flex:none;width:74px;font-size:12px;font-weight:700;line-height:1.35;background:#cfe9ff;box-shadow:inset 0 0 0 2px var(--ink)}
.sa-peek small{display:block;font-weight:400;font-size:10px}
.sa-peek:disabled{opacity:.4}
.sa-act{flex:none;display:grid;grid-template-columns:1fr 1.25fr 1.25fr 1.25fr;gap:9px;height:62px;margin:3px}
.sa-act.two{grid-template-columns:1fr 1fr}.sa-act.one{grid-template-columns:1fr}.sa-act.who{grid-template-columns:repeat(var(--m),minmax(0,1fr))}
.sa-act.who button span{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 3px}
.sa-ware.pick .sa-it{cursor:pointer}.sa-ware.pick .pic{outline:3px dashed #ffe9a8;outline-offset:2px}.sa-ware.pick .sel .pic{outline:4px solid var(--accent)}
.sa-act button{margin:0;font-weight:700;font-size:18px;line-height:1.2;background:var(--accent);color:#fff}
.sa-act button small{display:block;font-size:11px;font-weight:400}
.sa-act button.q{background:var(--card);color:var(--ink);font-size:14px}
.sa-act button:disabled{background:#d9cdbb;color:#96877c;cursor:default}
.sa-act .note{grid-column:1/-1;display:grid;place-items:center;text-align:center;font-size:14px;font-weight:700;color:var(--soft)}
.sa-sh{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:2px 3px 0}
.sa-sh button{height:32px;font-size:11.5px;font-weight:700;background:var(--chip);white-space:nowrap}
.sa-sh button:active{transform:scale(.94)}
.sa-fin{position:absolute;inset:0;overflow:auto;padding:10px;display:flex;flex-direction:column;justify-content:center;gap:7px;background:#4b3a4c;z-index:3}
.sa-fr{display:flex;align-items:center;gap:8px;background:#fffaf0;padding:7px 10px;border-left:7px solid var(--c);animation:sain .4s backwards;animation-delay:var(--d)}
.sa-fr .w{flex:1}.sa-fr b{font-size:14px}.sa-fr small{display:block;font-size:11px;color:var(--soft);line-height:1.35}.sa-fr>b{font-size:19px;color:var(--accent);white-space:nowrap}
@keyframes sapop{0%{scale:.3;opacity:0}70%{scale:1.12;opacity:1}100%{scale:1}}
@keyframes sahit{0%{scale:1}40%{scale:1.13}100%{scale:1}}
@keyframes sashake{25%{transform:translateX(-4px)}50%{transform:translateX(4px)}75%{transform:translateX(-3px)}}
@keyframes sain{from{opacity:0;transform:translateY(14px)}}
`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const valText = (k) => (k === 'safe' ? '끝날 때 열려요' : kindOf(k) === 'set' ? '모으기' : signed(valOf(k)));
const loanText = (s, i) => (s.loan[i] ? ` · 빌린 돈 -${won(s.loan[i])}` : '');

function view(ctx) {
  const { me, names, kit } = ctx, N = names.length;
  ctx.theme(THEME);
  ctx.board.innerHTML = `<style>${CSS}</style><div class="sa">
    <div class="pb sa-say"><div class="m">${kit.mascot(2.2)}</div><div><b></b><span></span></div><div class="no"></div></div>
    <div class="sa-ware"><div class="sa-in"><div class="sa-items"></div><div class="sa-sum"></div></div>
      <div class="sa-door"><div class="sa-num"></div><div class="sa-plate"><small></small><div class="pr"></div><div class="wh"></div></div><div class="sa-cnt"></div></div></div>
    <div class="sa-ppl" style="--n:${N}">${names.map((nm, i) => `<div class="sa-p" style="--c:${FACES[i % 6]}"><div class="nm">${esc(nm)}</div><div class="mo"></div><div class="st"></div></div>`).join('')}</div>
    <div class="sa-me"><div class="sa-mine"></div><button class="sa-peek" type="button">엿보기<small>한 판에 한 번</small></button></div>
    <div class="sa-act"></div>
    <div class="sa-sh">${SHOUTS.map((t, i) => `<button type="button" data-s="${i}">${t}</button>`).join('')}</div></div>`;
  const $ = (q) => ctx.board.querySelector(q);
  const ware = $('.sa-ware'), act = $('.sa-act'), mine = $('.sa-mine'), cnt = $('.sa-cnt'), plate = $('.sa-plate');
  const ppl = [...ctx.board.querySelectorAll('.sa-p')];
  if (me < 0) $('.sa-sh').hidden = true;
  let S = null, lotKey = '', bidKey = '', openKey = -1, deadline = 0, lastTick = 0, shown = false, pick = null;

  const say = (a, b) => { $('.sa-say b').textContent = a; $('.sa-say span').textContent = b; };
  function bubble(p, text, ms = 2400) {
    const old = ppl[p].querySelector('.sa-b'); if (old) old.remove();
    const b = document.createElement('div'); b.className = 'sa-b'; b.textContent = text;
    ppl[p].append(b); ctx.later(ms, () => b.remove());
  }
  // 이 폰이 데구리 수를 보내는 중이면 내 수가 한 번 밀릴 수 있어서, 아직 되는 수면 잠깐 뒤 다시 보내요
  async function push(a, tries = 8) {
    if (me < 0) return;
    if (!play(S, me, a)) return;
    if (await ctx.send(a, { quiet: true })) return;
    if (tries > 0) ctx.later(110, () => push(a, tries - 1));
  }

  ctx.board.querySelector('.sa-sh').onclick = (e) => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    bubble(me, SHOUTS[+b.dataset.s]); ctx.peek({ s: +b.dataset.s, at: Date.now() }, 100); ctx.sound('tap');
  };
  $('.sa-peek').onclick = () => push({ t: 'peek', i: S.i });
  act.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.v) push({ t: 'bid', i: S.i, v: +b.dataset.v });
    else if (b.dataset.a === 'pass') push({ t: 'pass', i: S.i });
    else if (b.dataset.a === 'next') push({ t: 'next', i: S.i });
    else if (b.dataset.a === 'dump') pickItem(-1);
    else if (b.dataset.a === 'cancel') pickItem(null);
    else if (b.dataset.to) { const x = pick; pickItem(null); push({ t: 'dump', i: S.i, x, to: +b.dataset.to }); }
  };
  // 떠넘기기: 물건을 누르고, 받을 사람을 눌러요
  function pickItem(x) {
    pick = x;
    ware.classList.toggle('pick', pick !== null);
    ctx.board.querySelectorAll('.sa-it').forEach((el) => el.classList.toggle('sel', +el.dataset.i === pick));
    drawAct(S);
  }
  $('.sa-items').onclick = (e) => {
    const el = e.target.closest('.sa-it');
    if (el && pick !== null) { ctx.sound('tap'); pickItem(+el.dataset.i); }
  };

  // 초읽기: 아무도 더 안 부르면 낙찰. 한 폰이 멈춰 있어도 다른 폰이 조금 뒤에 대신 쳐요
  function tick() {
    ctx.later(100, tick);
    if (!S || S.phase !== 'bid') { cnt.classList.remove('on'); return; }
    const left = deadline - Date.now(), sec = Math.ceil(left / 1000);
    cnt.classList.toggle('on', sec >= 1 && (S.k > 0 ? sec <= 3 : sec <= 10));
    if (sec >= 1) cnt.textContent = sec;
    cnt.classList.toggle('hot', sec <= 1);
    if (sec !== lastTick) { lastTick = sec; if (S.k > 0 && sec >= 1 && sec <= 2) ctx.sound('step'); }
    if (left < -300 - Math.max(0, me) * 500 && me >= 0) {
      ctx.send({ t: 'sold', i: S.i, k: S.k }, { quiet: true });
      deadline = Date.now() + 700;
    }
  }
  tick();

  function drawPeople(s) {
    ppl.forEach((el, i) => {
      el.classList.toggle('lead', s.top === i && s.phase !== 'final');
      el.classList.toggle('out', s.phase === 'bid' && s.out[i]);
      el.querySelector('.mo').textContent = N > 4 ? won(s.money[i]) : '';
      const sets = SETS.filter((k) => count(s.bag[i], k)).map((k) => `<span>${art(k)}${count(s.bag[i], k)}</span>`).join('');
      const safe = s.safeOwner === i ? `<span>${art('safe')}</span>` : '';
      el.querySelector('.st').innerHTML = s.phase === 'bid' && s.out[i] ? '빠졌어' : sets + safe || (N > 4 ? '-' : '모은 것 없음');
    });
  }
  function drawMine(s) {
    if (me < 0) { mine.innerHTML = '<b>구경하는 중이에요</b>'; $('.sa-peek').hidden = true; return; }
    if (s.i >= LOTS) { $('.sa-me').hidden = true; return; }
    const ks = seen(s, me).map((i) => s.lots[s.i].items[i]);
    mine.classList.toggle('many', ks.length > 1);
    mine.innerHTML = ks.map((k) => {
      const c = count(s.bag[me], k);
      const v = kindOf(k) === 'set' ? (c ? `지금 ${c}개 → 사면 ${c + 1}개` : '모으면 비싸져') : k === 'safe' ? '뭐가 들었을까?' : signed(valOf(k)) + (valOf(k) < 0 ? ' 버리는 값' : '');
      return `<div class="one ${kindOf(k)}"><i>${art(k)}</i><div><small>나만 본 물건</small><b>${nameOf(k)}</b><b class="v">${v}</b></div></div>`;
    }).join('');
    $('.sa-peek').disabled = s.peeked[me] || s.phase !== 'bid' || s.out[me];
  }
  function drawAct(s) {
    act.className = 'sa-act';
    const note = (t) => { act.innerHTML = `<div class="note">${t}</div>`; };
    if (me < 0) return note('구경 중');
    if (s.phase === 'bid') {
      if (s.out[me]) return note('이번 창고는 빠졌어. 입으로 방해해 봐!');
      if (s.top === me) return note('지금 내가 최고! 아무도 안 부르면 내 거야…');
      act.innerHTML = `<button class="pb q" type="button" data-a="pass">빠지기</button>` + STEPS.map((d) =>
        `<button class="pb" type="button" data-v="${s.price + d}"${s.price + d > s.money[me] ? ' disabled' : ''}>${won(s.price + d)}!<small>+${d}</small></button>`).join('');
      return undefined;
    }
    if (s.phase === 'open') {
      if (!shown) return note(s.top === me ? '두근두근…' : '과연…');
      const mineLot = s.top === me, nextOk = mineLot || s.top < 0 || ctx.isBot(s.top);
      if (mineLot && canDump(s) && pick !== null) {
        if (pick < 0) { act.classList.add('two'); act.innerHTML = '<div class="note" style="grid-column:auto">위에서 떠넘길<br>물건을 눌러 봐</div><button class="pb q" type="button" data-a="cancel">안 할래</button>'; return undefined; }
        act.style.setProperty('--m', N - 1); act.classList.add('who');
        act.innerHTML = names.map((nm, i) => (i === me ? '' : `<button class="pb" type="button" data-to="${i}" style="background:${FACES[i % 6]}"><span>${esc(nm)}</span><small>에게!</small></button>`)).join('');
        return undefined;
      }
      if (mineLot && canDump(s)) { act.classList.add('two'); act.innerHTML = '<button class="pb" type="button" data-a="dump">떠넘기기<small>물건 하나를 친구에게</small></button><button class="pb q" type="button" data-a="next">다음 창고</button>'; return undefined; }
      if (nextOk) { act.classList.add('one'); act.innerHTML = '<button class="pb q" type="button" data-a="next">다음 창고</button>'; return undefined; }
      return note(`${esc(names[s.top])} 차례를 기다리는 중`);
    }
    return note(s.phase === 'final' ? '금고도 열고, 모은 것도 계산하는 중…' : '경매 끝!');
  }

  function openDoor(s) {
    const lot = s.i, { items } = s.lots[lot], len = items.length, box = $('.sa-items');
    shown = false; pick = null; ware.classList.remove('pick');
    const cols = len <= 5 ? 3 : len <= 8 ? 4 : 5, rows = Math.ceil(len / cols);
    const pic = Math.max(34, Math.min(66, Math.floor((ware.clientHeight - 66) / rows) - 36));
    box.style.setProperty('--w', `calc(${100 / cols}% - 5px)`); box.style.setProperty('--p', pic + 'px');
    // 시시한 것부터, 큰 건 마지막에
    const heat = (k) => (k === 'safe' ? 29 : Math.abs(valOf(k)));
    const order = items.map((_, i) => i).sort((a, b) => heat(items[a]) - heat(items[b]));
    box.innerHTML = order.map((i) => `<div class="sa-it ${kindOf(items[i])}" data-i="${i}"><div class="pic">${art(items[i])}</div><small>${nameOf(items[i])}</small><b>${valText(items[i])}</b></div>`).join('');
    $('.sa-sum').innerHTML = '';
    const buyer = s.top >= 0 ? names[s.top] : '';
    say(s.top >= 0 ? `낙찰! ${buyer}, ${won(s.price)}!` : '유찰! 아무도 안 샀어', '문을 열어 볼까…');
    ware.classList.add('shake'); ctx.sound('roll');
    ctx.later(450, () => { ware.classList.remove('shake'); ware.classList.add('open'); });
    let sum = 0;
    order.forEach((i, j) => ctx.later(1400 + j * stepMs(len), () => {
      if (S.i !== lot || S.phase !== 'open') return;
      const k = items[i], el = box.children[j]; sum += valOf(k);
      el.classList.add('on');
      ctx.sound(valOf(k) >= 25 || k === 'safe' ? 'good' : valOf(k) < 0 ? 'bad' : 'step');
      $('.sa-sum').innerHTML = `물건값 <b>${won(sum)}</b>`;
    }));
    ctx.later(openMs(s), () => {
      if (S.i !== lot || S.phase !== 'open') return;
      shown = true;
      const net = sum - s.price, sets = items.filter((k) => kindOf(k) === 'set').length;
      if (s.top >= 0) {
        $('.sa-sum').innerHTML = `${won(sum)} - ${won(s.price)} = <b class="${net < 0 ? 'dn' : 'up'}">${signed(net)}</b>`;
        say(net <= -25 ? `${buyer}… 완전히 망했어!` : net < 0 ? `${buyer}, 손해 봤네` : net >= 25 ? `${buyer} 대박!!` : `${buyer}, 나쁘지 않아`, sets ? `모으는 물건 ${sets}개는 따로 챙겼어` : '산 물건은 바로 돈으로 바꿔 줄게');
        ctx.sound(net < 0 ? 'lose' : 'win');
        names.map((_, q) => q).filter((q) => ctx.isBot(q) && q !== s.top).filter((_, j, a) => !j || j === a.length - 1).forEach((q, j) => { ctx.later(200 + j * 500, () => bubble(q, net < 0 ? 'ㅋㅋㅋㅋ 고마워' : net >= 25 ? '아 내가 살걸…' : '흠, 그 정도면 뭐')); });
      } else say(sum >= 30 ? `헐, ${won(sum)}어치였는데!` : '안 사길 잘했네', '이 창고는 아무도 못 가져가');
      drawAct(S); showGift(S);
    });
    // 아무도 안 누르면 저절로 다음으로. 떠넘길 수 있으면 더 기다려요
    const wait = openMs(s) + (canDump(s) ? 15000 : 5500) + Math.max(0, me) * 600;
    ctx.later(wait, () => { if (S.i === lot && S.phase === 'open') push({ t: 'next', i: lot }); });
  }
  let giftKey = -1;
  function showGift(s) {
    if (!shown || !s.gift || giftKey === s.i) return;
    giftKey = s.i;
    const k = s.lots[s.i].items[s.gift.i], el = ware.querySelector(`.sa-it[data-i="${s.gift.i}"]`);
    if (el) { el.classList.add('gone'); el.insertAdjacentHTML('beforeend', `<div class="to">${esc(names[s.gift.to])}에게!</div>`); }
    say(`${names[s.top]}: "${names[s.gift.to]}, 선물이야!"`, `${nameOf(k)} ${valText(k)} 떠넘기기!`);
    ctx.sound('bad');
    if (ctx.isBot(s.gift.to)) bubble(s.gift.to, '야!!! 😡');
  }

  function drawFinal(s) {
    if (ware.querySelector('.sa-fin')) return;
    const order = names.map((_, i) => i).sort((a, b) => total(s, a) - total(s, b));   // 꼴찌부터 발표
    const rows = order.map((i, j) => {
      const parts = [`현금 ${won(s.money[i])}`];
      SETS.forEach((k) => { const c = count(s.bag[i], k); if (c) parts.push(`${nameOf(k)} ${c}개 +${won(setBonus(c) + 3 * c)}`); });
      if (s.safeOwner === i) parts.push(`금고 ${s.safe ? '+' + won(s.safe) : '텅 비었어!'}`);
      return `<div class="sa-fr" style="--c:${FACES[i % 6]};--d:${0.5 + j * 0.8}s;order:${-j}"><div class="w"><b>${esc(names[i])}</b><small>${parts.join(' · ')}${loanText(s, i)}</small></div><b>${won(total(s, i))}</b></div>`;
    }).join('');
    ware.insertAdjacentHTML('beforeend', `<div class="sa-fin">${rows}</div>`);
    say('경매 끝! 다 계산해 볼게', '꼴찌부터 발표할게');
    order.forEach((_, j) => ctx.later(500 + j * 800, () => ctx.sound(j === N - 1 ? 'win' : 'step')));
    ctx.later(FINAL_MS + Math.max(0, me) * 600, () => { if (S.phase === 'final') push({ t: 'next', i: LOTS }); });
  }

  function draw(s) {
    const prev = S; S = s;
    $('.sa-say .no').textContent = s.i < LOTS ? (s.i === LOTS - 1 ? '마지막 창고!' : `창고 ${s.i + 1}/${LOTS}`) : '끝';
    if (s.phase === 'bid' && lotKey !== 'L' + s.i) {
      lotKey = 'L' + s.i; ware.classList.remove('open', 'shake'); $('.sa-num').textContent = s.i + 1;
      say(s.i === LOTS - 1 ? '물건 두 배! 두 개씩 봤어' : HINTS[s.lots[s.i].hint], s.i === LOTS - 1 ? HINTS[s.lots[s.i].hint] : '소문은 진짜야. 친구 말은 글쎄?');
      if (prev && prev.i !== s.i) s.loan.forEach((v, i) => { if (v > prev.loan[i]) ctx.toast(`${names[i]}, 돈이 모자라서 ${won(v - prev.loan[i])} 빌렸어`); });
      const lot = s.lots[s.i], at = s.i;
      names.forEach((_, p) => {
        if (!ctx.isBot(p)) return;
        const v = valOf(lot.items[p]), kd = kindOf(lot.items[p]);
        let mood = v >= 14 || kd === 'set' || kd === 'safe' ? 'good' : v < 0 ? 'bad' : 'meh';
        if (lot.lie[p]) mood = mood === 'good' ? 'bad' : 'good';
        ctx.later(1100 + p * 1300, () => { if (S.i === at && S.phase === 'bid') bubble(p, BARK[mood][lot.line[p]], 2900); });
      });
    }
    if (s.phase === 'bid' && bidKey !== s.i + ':' + s.k) {
      bidKey = s.i + ':' + s.k; lastTick = 0;
      deadline = Date.now() + (s.k ? 3300 : 20000);
      plate.style.setProperty('--c', s.top >= 0 ? FACES[s.top % 6] : '#8a7568');
      plate.querySelector('small').textContent = s.k ? '지금 값' : '먼저 부르는 사람?';
      plate.querySelector('.pr').textContent = s.k ? won(s.price) : '5만부터';
      plate.querySelector('.wh').textContent = s.top >= 0 ? names[s.top] : '아직 없음';
      if (s.k) { plate.classList.remove('hit'); void plate.offsetWidth; plate.classList.add('hit'); }
    }
    if (prev && prev.i === s.i && s.phase === 'bid') s.peeked.forEach((v, i) => { if (v && !prev.peeked[i]) bubble(i, '하나 더 엿봤지롱 👀'); });
    if (s.phase === 'open' && openKey !== s.i) { openKey = s.i; openDoor(s); }
    if (s.phase === 'open') showGift(s);
    if (s.phase === 'final' || s.phase === 'end') drawFinal(s);
    drawPeople(s); drawMine(s); drawAct(s);
  }
  return { draw, peek(p, d) { if (p >= 0 && p < N && d && SHOUTS[d.s]) bubble(p, SHOUTS[d.s]); } };
}

export default {
  id: 'storage-auction',
  name: '데구리 창고 경매',
  desc: '각자 하나씩만 몰래 본 창고! 쓰레기를 보물인 척 속이고, 친구가 비싸게 사게 만들어요.',
  author: '지닝',
  mode: '속이기 경매',
  minutes: '10분',
  players: { min: 3, max: 6 },
  rules: [
    '100만 원으로 시작해요. 창고 8개가 차례로 나오고, 각자 서로 다른 물건을 하나씩만 몰래 봐요.',
    '뭘 봤는지는 마음대로 말해요. 거짓말도 돼요! 맨 위 데구리 소문만 진짜예요.',
    '값은 아무나 먼저 불러요. 3초 동안 아무도 더 안 부르면 낙찰! "빠지기"를 누르면 그 창고는 더 못 불러요.',
    '문이 열리면 물건값만큼 돈을 받고, 쓰레기는 버리는 값을 내요.',
    '의자·인형·LP판은 모아 둬요. 같은 게 2개면 15만, 3개면 60만, 4개면 90만을 끝날 때 더 받아요.',
    '엿보기(물건 하나 더 보기)와 떠넘기기(내가 산 물건 하나를 친구에게)는 한 판에 한 번씩 쓸 수 있어요.',
    '돈이 모자라면 데구리가 빌려주고 끝날 때 돌려받아요. 마지막에 제일 부자가 이겨요!',
  ],
  score: { label: '마지막 재산', order: 'high', format: (v) => v + '만 원' },
  thumb() {
    return `<svg viewBox="0 0 64 64" width="64" height="64" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"><path d="M5 20L32 6l27 14v38H5z" fill="#d9472b"/><path d="M12 24h40v34H12z" fill="#4d9aa6"/><path d="M12 31h40M12 38h40M12 45h40" stroke-width="1.8"/><path d="M18 47h28v11H18z" fill="#4b3a4c"/><circle cx="27" cy="54" r="4" fill="#ffd042"/><circle cx="37" cy="54" r="4" fill="#ffe27a"/><path d="M36 14l18 4-3 13-18-4z" fill="#fffaf0"/><text x="43.500" y="26" font-size="10" font-weight="700" text-anchor="middle" fill="#d9472b" stroke="none" transform="rotate(12 43 23)">?만</text></svg>`;
  },
  setup, play, bot,
  current: () => -1,
  actors(s) {
    if (s.phase === 'end') return [];
    const all = s.out.map((_, p) => p);
    if (s.phase === 'bid') return all.filter((p) => !s.out[p] && p !== s.top);
    if (s.phase === 'open' && s.top >= 0) return [s.top, ...all.filter((p) => p !== s.top)];
    return all;
  },
  botKey: (s, p) => [s.i, s.phase, s.k, s.gift ? 1 : 0, s.peeked[p] ? 1 : 0].join(':'),
  botDelay(s, p, r) {
    if (s.phase === 'bid') return s.k === 0 ? 5500 + r() * 5000 : 900 + r() * 1700;
    if (s.phase === 'final') return FINAL_MS + 400;
    if (s.gift) return 4500;
    if (s.top === p) return openMs(s) + 2200 + (canDump(s) ? 0 : 2800);
    return openMs(s) + (canDump(s) ? 16000 : 6500);
  },
  result(s) {
    if (s.phase !== 'end') return null;
    const scores = s.money.map((_, i) => total(s, i)), best = Math.max(...scores);
    return { winners: scores.map((_, i) => i).filter((i) => scores[i] === best), scores };
  },
  points: (s, i) => (s.n > 4 ? '' : won(s.money[i])),
  detail(s, i) {
    const got = s.hist.map((h, j) => ({ ...h, j })).filter((h) => h.p === i);
    const line = got.map((h) => `<li>${h.j + 1}번 창고: ${won(h.price)}에 사서 물건값 ${won(h.sum)}</li>`).join('') || '<li>아직 산 창고가 없어요</li>';
    const sets = SETS.map((k) => `${nameOf(k)} ${count(s.bag[i], k)}개`).join(' · ');
    return `<p class="small">현금 ${won(s.money[i])}${loanText(s, i)}</p><p class="small">${sets}</p><ol style="list-style:none;padding:0">${line}</ol>`;
  },
  view,
};
