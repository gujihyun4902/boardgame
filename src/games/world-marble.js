// 데구리 월드마블: 모두의마블 감성의 3D 입체 다이아몬드 보드(START 아래 꼭짓점!) + 3D 캐릭터 4명 선택 & 고유 능력 +
// 강도 연동 주사위 파워 게이지 + 진짜 3D 정육면체 주사위 굴림 + 건물 1~3개 선택 건설 & 랜드마크 건설 + "마이 턴~!" 음성·VFX!
// 규칙은 화면과 상관없는 순수 함수로 써요 (docs/게임-만들기.md 6번).

const START_CASH = 250;
const SALARY = 30;
const PCOLORS = ['#EF4444', '#3B82F6', '#10B981', '#8B5CF6'];

// 3D 캐릭터 4명 & 고유 능력 (색상·말·건물 p1~p4 1:1 통일)
const CHARS = [
  { id: 'leo',  name: '레오',   title: '건축왕 엔지니어', color: '#EF4444', badge: '건설·구매 20% 할인', desc: '땅 구매와 건물·랜드마크 건설 비용이 20% 저렴해요!' },
  { id: 'aria', name: '아리아', title: '주사위 마술사',   color: '#3B82F6', badge: '주사위 컨트롤 +30%', desc: '게이지 강도에 맞춰 원하는 주사위 눈이 훨씬 잘 나와요!' },
  { id: 'kai',  name: '카이',   title: '황금 거상',       color: '#10B981', badge: '시작+50만 · 월급+15만', desc: '시작 자금 +50만원, 출발지 통과 시 월급 +15만원 보너스!' },
  { id: 'luna', name: '루나',   title: '세계 탐험가',     color: '#8B5CF6', badge: '통행료·인수 20% 할인', desc: '남의 땅 통행료와 인수 비용을 20% 아낄 수 있어요!' },
];
const charOf = (id) => CHARS.find((c) => c.id === id) || CHARS[0];
const CHAR_IDX = { leo: 0, aria: 1, kai: 2, luna: 3 };
const playerSlot = (s, i) => {
  const ch = s?.players?.[i]?.char;
  return ch && ch in CHAR_IDX ? CHAR_IDX[ch] : (i % 4);
};
const playerColor = (s, i) => PCOLORS[playerSlot(s, i)];
const playerTok = (s, i) => `./assets/tokens/token_p${playerSlot(s, i) + 1}.png`;

const TILES = [
  { id: 0,  type: 'start',  name: '시작',     flag: '🚩', sub: '+30만' },
  { id: 1,  type: 'city',   name: '타이베이', cc: 'tw', flag: '🇹🇼', grp: 0, color: '#22c55e', price: 14, toll: [4, 10, 22, 38, 64] },
  { id: 2,  type: 'city',   name: '방콕',     cc: 'th', flag: '🇹🇭', grp: 0, color: '#22c55e', price: 16, toll: [5, 12, 24, 42, 70] },
  { id: 3,  type: 'chance', name: '찬스',     flag: '🔑', sub: '찬스!' },
  { id: 4,  type: 'city',   name: '싱가포르', cc: 'sg', flag: '🇸🇬', grp: 0, color: '#22c55e', price: 18, toll: [6, 14, 28, 46, 76] },
  { id: 5,  type: 'resort', name: '발리',     cc: 'id', flag: '🏝️', color: '#06b6d4', price: 24, toll: [18] },
  { id: 6,  type: 'city',   name: '오사카',   cc: 'jp', flag: '🇯🇵', grp: 1, color: '#3b82f6', price: 22, toll: [7, 16, 34, 56, 90] },
  { id: 7,  type: 'city',   name: '교토',     cc: 'jp', flag: '🇯🇵', grp: 1, color: '#3b82f6', price: 23, toll: [7, 17, 36, 59, 94] },
  { id: 8,  type: 'island', name: '무인도',   flag: '🌴', sub: '3턴 휴식' },

  { id: 9,  type: 'city',   name: '도쿄',     cc: 'jp', flag: '🇯🇵', grp: 1, color: '#3b82f6', price: 24, toll: [8, 18, 38, 62, 98] },
  { id: 10, type: 'city',   name: '시드니',   cc: 'au', flag: '🇦🇺', grp: 2, color: '#8b5cf6', price: 26, toll: [9, 20, 40, 66, 104] },
  { id: 11, type: 'chance', name: '찬스',     flag: '🔑', sub: '찬스!' },
  { id: 12, type: 'city',   name: '베니스',   cc: 'it', flag: '🇮🇹', grp: 2, color: '#8b5cf6', price: 28, toll: [10, 22, 44, 72, 112] },
  { id: 13, type: 'city',   name: '로마',     cc: 'it', flag: '🇮🇹', grp: 2, color: '#8b5cf6', price: 30, toll: [11, 24, 48, 78, 120] },
  { id: 14, type: 'resort', name: '타히티',   cc: 'pf', flag: '🐚', color: '#06b6d4', price: 26, toll: [20] },
  { id: 15, type: 'city',   name: '마드리드', cc: 'es', flag: '🇪🇸', grp: 3, color: '#f59e0b', price: 32, toll: [12, 26, 52, 84, 128] },
  { id: 16, type: 'fest',   name: '올림픽',   flag: '🏅', sub: '통행료×2' },

  { id: 17, type: 'city',   name: '베를린',   cc: 'de', flag: '🇩🇪', grp: 3, color: '#f59e0b', price: 34, toll: [13, 28, 56, 90, 138] },
  { id: 18, type: 'city',   name: '파리',     cc: 'fr', flag: '🇫🇷', grp: 3, color: '#f59e0b', price: 36, toll: [14, 30, 60, 96, 146] },
  { id: 19, type: 'chance', name: '찬스',     flag: '🔑', sub: '찬스!' },
  { id: 20, type: 'city',   name: '런던',     cc: 'gb', flag: '🇬🇧', grp: 4, color: '#ec4899', price: 38, toll: [15, 34, 66, 104, 156] },
  { id: 21, type: 'resort', name: '하와이',   cc: 'us', flag: '🌺', color: '#06b6d4', price: 30, toll: [22] },
  { id: 22, type: 'city',   name: '토론토',   cc: 'ca', flag: '🇨🇦', grp: 4, color: '#ec4899', price: 40, toll: [16, 36, 70, 110, 166] },
  { id: 23, type: 'city',   name: 'LA',       cc: 'us', flag: '🇺🇸', grp: 4, color: '#ec4899', price: 42, toll: [17, 38, 74, 116, 174] },
  { id: 24, type: 'travel', name: '세계여행', flag: '✈️', sub: '다음 턴!' },

  { id: 25, type: 'city',   name: '뉴욕',     cc: 'us', flag: '🇺🇸', grp: 5, color: '#ef4444', price: 45, toll: [19, 42, 82, 126, 190] },
  { id: 26, type: 'chance', name: '찬스',     flag: '🔑', sub: '찬스!' },
  { id: 27, type: 'city',   name: '부산',     cc: 'kr', flag: '🇰🇷', grp: 5, color: '#ef4444', price: 48, toll: [20, 46, 90, 138, 208] },
  { id: 28, type: 'resort', name: '독도',     cc: 'kr', flag: '🌊', color: '#06b6d4', price: 34, toll: [26] },
  { id: 29, type: 'city',   name: '제주',     cc: 'kr', flag: '🇰🇷', grp: 5, color: '#ef4444', price: 50, toll: [22, 50, 96, 146, 222] },
  { id: 30, type: 'tax',    name: '국세청',   flag: '⚖️', sub: '보유세' },
  { id: 31, type: 'city',   name: '서울',     cc: 'kr', flag: '🇰🇷', grp: 5, color: '#ef4444', price: 56, toll: [26, 58, 110, 168, 255] },
];
const flagHtml = (t) => (t.cc
  ? `<img class="wm-flag" src="https://flagcdn.com/w40/${t.cc}.png" alt="${t.name}" onerror="this.style.display='none'">`
  : `<span class="wm-fl">${t.flag}</span>`);

const CHAR_TOK = { leo: './assets/tokens/token_p1.png', aria: './assets/tokens/token_p2.png', kai: './assets/tokens/token_p3.png', luna: './assets/tokens/token_p4.png' };
const BLDG_KEY = ['', 'villa', 'building', 'hotel', 'landmark'];
const bldgPng = (lv, s, own) => `./assets/buildings/${BLDG_KEY[lv]}_p${playerSlot(s, own) + 1}.png`;
const flagPng = (s, own) => `./assets/extra/flag_p${playerSlot(s, own) + 1}.png`;
const TOURIST_PNG = {
  5: './assets/tourists/tourist_bali.png',
  14: './assets/tourists/tourist_tahiti.png',
  21: './assets/tourists/tourist_hawaii.png',
  28: './assets/tourists/tourist_dokdo.png',
  29: './assets/tourists/tourist_jeju.png',
};
const TILE_PNG = { start: './assets/tiles/tile_start.png', island: './assets/tiles/tile_island.png', fest: './assets/tiles/tile_olympic.png', travel: './assets/tiles/tile_travel.png', tax: './assets/tiles/tile_tax.png' };

const BLDG_VISUAL = ['', '🏠', '🏠🏢', '🏠🏢🏨', '🗼'];
const BLDG_NAME = ['땅만', '별장(1)', '빌딩(2)', '호텔(3)', '랜드마크'];

const CHANCES = [
  { id: 'angel',        img: './assets/cards/card_angel.png',        title: '천사 카드',   desc: '다음 통행료 1회를 면제해 주는 천사 카드를 보관해요.', target: false },
  { id: 'forced_sale',  img: './assets/cards/card_forced_sale.png',  title: '강제 매각',   desc: '상대 도시(랜드마크 제외) 1곳을 직접 골라 강제 매각해요!', target: true },
  { id: 'world_travel', img: './assets/cards/card_world_travel.png', title: '세계 여행',   desc: '세계여행 칸으로 이동해 다음 턴 원하는 곳으로 날아가요!', target: false },
  { id: 'city_swap',    img: './assets/cards/card_city_swap.png',    title: '도시 교환',   desc: '내 도시와 바꿀 상대 도시(랜드마크 제외) 1곳을 직접 선택해요!', target: true },
  { id: 'olympic',      img: './assets/cards/card_olympic.png',      title: '올림픽 개최', desc: '통행료 배수를 올릴 내 도시 1곳을 직접 선택해요!', target: true },
  { id: 'free_build',   img: './assets/cards/card_back.png',         title: '무료 건설',   desc: '무료로 1단계 업그레이드할 내 도시 1곳을 직접 선택해요!', target: true },
];
const chanceOf = (id) => CHANCES.find((c) => c.id === id) || CHANCES[0];

function chanceTargets(s, p, cid) {
  if (cid === 'forced_sale') return TILES.filter((t) => (t.type === 'city' || t.type === 'resort') && s.owners[t.id] >= 0 && s.owners[t.id] !== p && (s.levels[t.id] || 0) < 4).map((t) => t.id);
  if (cid === 'city_swap') {
    const mine = TILES.filter((t) => t.type === 'city' && s.owners[t.id] === p && (s.levels[t.id] || 0) < 4);
    if (!mine.length) return [];
    return TILES.filter((t) => t.type === 'city' && s.owners[t.id] >= 0 && s.owners[t.id] !== p && (s.levels[t.id] || 0) < 4).map((t) => t.id);
  }
  if (cid === 'olympic') return TILES.filter((t) => s.owners[t.id] === p).map((t) => t.id);
  if (cid === 'free_build') return TILES.filter((t) => t.type === 'city' && s.owners[t.id] === p && (s.levels[t.id] || 0) < 3).map((t) => t.id);
  return [];
}

const copy = (x) => JSON.parse(JSON.stringify(x));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function nextRand(s) {
  s.seed = (Math.imul(s.seed | 0, 1664525) + 1013904223) >>> 0;
  return (s.seed >>> 8) / 16777216;
}

// 게이지 강도(power 0~100 → 목표 합 2~12) 가중치로 주사위 2개 굴림 (아리아 컨트롤 보너스)
function rollWeightedPair(s, power, isAria) {
  const p = Math.max(0, Math.min(100, Number.isFinite(power) ? power : 50));
  const target = 2 + (p / 100) * 10;
  const k = isAria ? 0.55 : 0.34;
  const pairs = [];
  let total = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      const w = Math.exp(-Math.abs(a + b - target) * k);
      total += w;
      pairs.push([a, b, w]);
    }
  }
  let r = nextRand(s) * total;
  for (const [a, b, w] of pairs) {
    r -= w;
    if (r <= 0) return [a, b];
  }
  return [6, 6];
}

function salaryOf(u) { return SALARY + (u.char === 'kai' ? 15 : 0); }
function discBuild(u, cost) { return u.char === 'leo' ? Math.round(cost * 0.8) : cost; }
function discToll(u, cost) { return u.char === 'luna' ? Math.round(cost * 0.8) : cost; }

function stepCost(tile, lv) { return Math.round(tile.price * (0.4 + lv * 0.22)); }
// fromLv -> toLv (빈 땅이면 fromLv = -1로 땅값 포함!)
function totalBuildCost(tile, fromLv, toLv, u) {
  let sum = fromLv < 0 ? tile.price : 0;
  const start = Math.max(1, fromLv + 1);
  for (let lv = start; lv <= toLv; lv++) sum += stepCost(tile, lv);
  return discBuild(u, sum);
}

const LINES = [[1, 2, 4, 5, 6, 7], [9, 10, 12, 13, 14, 15], [17, 18, 20, 21, 22, 23], [25, 27, 28, 29, 31]];
function hasColorMono(s, p, grp) { return TILES.filter((t) => t.type === 'city' && t.grp === grp).every((t) => s.owners[t.id] === p); }
function countMonos(s, p) { let c = 0; for (let g = 0; g <= 5; g++) if (hasColorMono(s, p, g)) c++; return c; }
function hasResortMono(s, p) { return TILES.filter((t) => t.type === 'resort').every((t) => s.owners[t.id] === p); }
function lineIdxOf(tid) { return LINES.findIndex((ln) => ln.includes(tid)); }
function hasTileLineMono(s, p, tid) { const idx = lineIdxOf(tid); return idx >= 0 && LINES[idx].every((id) => s.owners[id] === p); }
function warnTiles(s) {
  const set = new Set();
  for (let p = 0; p < s.n; p++) {
    if (s.players[p].bankrupt) continue;
    const res = TILES.filter((t) => t.type === 'resort').map((t) => t.id);
    const rMiss = res.filter((id) => s.owners[id] !== p);
    if (rMiss.length === 1) set.add(rMiss[0]);
    if (countMonos(s, p) === 2) {
      for (let g = 0; g <= 5; g++) {
        const cs = TILES.filter((t) => t.type === 'city' && t.grp === g).map((t) => t.id);
        const m = cs.filter((id) => s.owners[id] !== p);
        if (m.length === 1) set.add(m[0]);
      }
    }
  }
  return set;
}

function calcToll(s, tid) {
  const t = TILES[tid], own = s.owners[tid];
  if (own < 0) return 0;
  let base = t.type === 'resort' ? t.toll[0] : t.toll[s.levels[tid] || 0];
  if (t.type === 'city' && hasColorMono(s, own, t.grp)) base *= 2;
  if (t.type === 'resort' && hasResortMono(s, own)) base *= 2;
  if (hasTileLineMono(s, own, tid)) base *= 2;
  base *= (s.festMult?.[tid] || 1);
  return base;
}

function takeoverCost(s, tid, buyer) {
  const t = TILES[tid], lv = s.levels[tid] || 0;
  let val = t.price;
  for (let k = 1; k <= lv; k++) val += stepCost(t, k);
  return discToll(buyer, val * 2);
}

function netWorth(s, p) {
  const u = s.players[p];
  if (u.bankrupt) return 0;
  let sum = u.cash;
  for (let i = 0; i < TILES.length; i++) {
    if (s.owners[i] === p) {
      sum += TILES[i].price;
      for (let k = 1; k <= (s.levels[i] || 0); k++) sum += stepCost(TILES[i], k);
    }
  }
  return Math.max(0, sum - (u.loanAmount || 0));
}

function sellValue(s, tid) {
  return Math.round(TILES[tid].price * 0.7) + (s.levels[tid] || 0) * 10;
}

// 자금 부족 시 자동 매각 금지 → 직접 매각 선택 또는 1회 긴급 대출 선택(phase: 'debt')
function chargeOrLoan(s, p, amt, creditor, tid) {
  const u = s.players[p];
  if (u.cash >= amt) {
    u.cash -= amt;
    if (creditor >= 0 && !s.players[creditor].bankrupt) s.players[creditor].cash += amt;
    return true;
  }
  const hasCities = TILES.some((t) => s.owners[t.id] === p);
  if (hasCities || !u.loanUsed) {
    const deficit = Math.max(0, amt - u.cash);
    const loanAmt = Math.max(deficit + 50, 100);
    s.phase = 'debt';
    s.pending = { amt, creditor, tid, loanAmt };
    s.log = `💸 자금 ${deficit}만원 부족! 매각할 도시를 직접 고르거나 1회 긴급 대출을 받으세요!`;
    return false;
  }
  const paid = Math.max(0, u.cash);
  if (creditor >= 0 && !s.players[creditor].bankrupt) s.players[creditor].cash += paid;
  u.cash = 0; u.bankrupt = true;
  for (let i = 0; i < TILES.length; i++) if (s.owners[i] === p) { s.owners[i] = -1; s.levels[i] = 0; }
  return true;
}

function payBank(s, u, amt) { u.cash -= amt; if (u.cash < 0) liquidate(s, u); }

function liquidate(s, u) {
  const p = s.players.indexOf(u);
  const mine = TILES.filter((t) => s.owners[t.id] === p).sort((a, b) => a.price - b.price);
  for (const t of mine) {
    if (u.cash >= 0) break;
    u.cash += Math.round(t.price * 0.7) + (s.levels[t.id] || 0) * 10;
    s.owners[t.id] = -1; s.levels[t.id] = 0;
    if (s.festTile === t.id) s.festTile = -1;
  }
  if (u.cash < 0) {
    u.cash = 0; u.bankrupt = true;
    for (let i = 0; i < TILES.length; i++) if (s.owners[i] === p) { s.owners[i] = -1; s.levels[i] = 0; }
  }
}

function checkWin(s) {
  for (let i = 0; i < s.n; i++) {
    if (s.players[i].bankrupt) continue;
    if (countMonos(s, i) >= 3) { s.over = true; s.winner = i; s.winReason = '트리플 컬러 독점 승리!'; return true; }
    if (hasResortMono(s, i)) { s.over = true; s.winner = i; s.winReason = '관광지 독점 승리!'; return true; }
  }
  const alive = s.players.map((u, i) => (!u.bankrupt ? i : -1)).filter((i) => i >= 0);
  if (alive.length <= 1) {
    s.over = true; s.winner = alive[0] ?? 0; s.winReason = '모든 경쟁자 파산! 최후의 승자!'; return true;
  }
  return false;
}

function endTurn(s) {
  if (checkWin(s)) return;
  const u = s.players[s.turn];
  if (s.extraTurn && !u.bankrupt && u.jail === 0 && !u.travelReady) {
    s.extraTurn = false; s.phase = 'roll'; s.pending = null;
    s.log += ' · 🎲 더블! 한 번 더!';
    return;
  }
  s.doubles = 0; s.extraTurn = false; s.pending = null;
  let next = s.turn;
  for (let k = 0; k < s.n; k++) {
    next = (next + 1) % s.n;
    if (next === 0) s.round += 1;
    if (!s.players[next].bankrupt) break;
  }
  s.turn = next;
  if (s.players[next].travelReady) {
    s.players[next].travelReady = false;
    s.phase = 'travel';
    s.pending = { any: true };
    s.log = '✈️ 세계여행 출발! 보드에서 날아갈 칸을 클릭하세요!';
  } else {
    s.phase = 'roll';
  }
  checkWin(s);
}

function resolveLanding(s, p) {
  const u = s.players[p], t = TILES[u.pos];
  if (t.type === 'start') { s.log = '🚩 START 도착! 월급 보너스!'; endTurn(s); return; }
  if (t.type === 'island') {
    u.jail = 3; s.doubles = 0; s.extraTurn = false;
    s.fx = { type: 'island', tid: 8 };
    s.log = '🌴 무인도에 갇혔어! (3턴 대기 또는 더블/비용 탈출)';
    endTurn(s); return;
  }
  if (t.type === 'tax') {
    const cnt = TILES.filter((x) => s.owners[x.id] === p).length;
    const tax = 10 + cnt * 5;
    if (!chargeOrLoan(s, p, tax, -1, 30)) return;
    s.fx = { type: 'coin', tid: 30, amt: tax, from: p, to: -1 };
    s.log = `⚖️ 국세청 세금 ${tax}만원 납부!`;
    endTurn(s); return;
  }
  if (t.type === 'chance') {
    const card = CHANCES[Math.floor(nextRand(s) * CHANCES.length)];
    const targets = chanceTargets(s, p, card.id);
    s.phase = 'chance_card';
    s.pending = { cardId: card.id, targets };
    s.fx = { type: 'chance', tid: t.id, title: card.title };
    s.log = `🔑 찬스 카드 [${card.title}] 획득! 확인을 눌러 진행하세요.`;
    return;
  }
  if (t.type === 'fest') {
    const mine = TILES.filter((x) => s.owners[x.id] === p).map((x) => x.id);
    if (mine.length) {
      s.phase = 'fest'; s.pending = { tiles: mine };
      s.log = '🏅 올림픽 개최! 통행료를 2배로 만들 내 도시를 골라!';
    } else { s.log = '🏅 올림픽에 왔지만 아직 내 도시가 없어!'; endTurn(s); }
    return;
  }
  if (t.type === 'travel') {
    u.travelReady = true; s.extraTurn = false;
    s.fx = { type: 'travel', tid: 24 };
    s.log = '✈️ 세계여행 예약 완료! 다음 턴에 원하는 칸으로 즉시 이동!';
    endTurn(s); return;
  }

  const own = s.owners[t.id];
  // 빈 땅 도착 → 땅만 또는 건물 1~3개까지 한 번에 선택 건설!
  if (own === -1) {
    const minCost = totalBuildCost(t, -1, 0, u);
    if (u.cash >= minCost) {
      s.phase = 'build';
      s.pending = { tid: t.id, fromLv: -1, maxLv: t.type === 'city' ? 3 : 0 };
      s.log = `${t.flag} ${t.name} 도착! 지을 건물을 골라 봐!`;
    } else { s.log = `${t.flag} ${t.name} 도착! (현금이 부족해)`; endTurn(s); }
    return;
  }

  // 내 땅 재도착 → 남은 건물(최대 3) 건설 또는 3개 다 지었으면 랜드마크(4) 건설!
  if (own === p) {
    const curLv = s.levels[t.id] || 0;
    if (t.type === 'city' && curLv < 4) {
      const nextMax = curLv === 3 ? 4 : 3;
      const minCost = totalBuildCost(t, curLv, curLv + 1, u);
      if (u.cash >= minCost) {
        s.phase = 'build';
        s.pending = { tid: t.id, fromLv: curLv, maxLv: nextMax };
        s.log = curLv === 3 ? `🗼 ${t.name}에 랜드마크를 세울 수 있어!` : `${t.flag} 내 도시 ${t.name}! 추가 건물을 지을까?`;
        return;
      }
    }
    s.log = `${t.flag} 내 도시 ${t.name}에서 잠시 쉬어 가!`;
    endTurn(s); return;
  }

  // 남의 땅 → 통행료 지불 (루나는 20% 할인, 천사 카드는 면제!)
  const toll = discToll(u, calcToll(s, t.id));
  if (u.angel) {
    u.angel = false;
    s.fx = { type: 'angel', tid: t.id };
    s.log = `😇 천사 카드 발동! ${t.name} 통행료 면제!`;
  } else {
    if (!chargeOrLoan(s, p, toll, own, t.id)) return;
    s.fx = { type: 'coin', tid: t.id, amt: toll, from: p, to: own };
    s.log = `💸 ${t.name} 통행료 ${toll}만원 지불!`;
  }

  if (!u.bankrupt && t.type === 'city' && (s.levels[t.id] || 0) < 4) {
    const cost = takeoverCost(s, t.id, u);
    if (u.cash >= cost) {
      s.phase = 'takeover'; s.pending = { tid: t.id, cost };
      s.log += ` · ${cost}만원에 인수할까?`;
      return;
    }
  }
  endTurn(s);
}

// ---------- 메인 게임 객체 ----------
export default {
  id: 'world-marble',
  name: '데구리 월드마블',
  desc: '3D 입체 다이아몬드 보드(START 아래 꼭짓점!) + 능력별 3D 캐릭터 4명 선택 + 강도 연동 3D 주사위 + 건물 1~3개 & 랜드마크 건설 + "마이 턴~!" 음성 연출!',
  author: '탐험대',
  minutes: '10~15분',
  wide: true,
  players: { min: 2, max: 4 },
  rules: [
    '시작 전 고유 능력을 가진 3D 캐릭터 4명(레오·아리아·카이·루나) 중 하나를 골라요.',
    '주사위 버튼을 꾹 누르면 파워 게이지가 차오르며, 강도가 셀수록 높은 주사위 눈(4~6)이 나올 확률이 올라가요!',
    '도시에 도착하면 건물 1~3개(별장·빌딩·호텔)를 원하는 만큼 지을 수 있고, 3개를 다 지은 내 도시에 다시 도착하면 🗼 랜드마크를 건설해요!',
    '더블이 나오면 한 번 더 굴리고, 3개 색상을 독점하거나 경쟁자가 모두 파산하면 즉시 승리해요.',
  ],
  score: { label: '최종 총자산', order: 'high', format: (v) => v + '만원' },
  thumb: () => `<img src="./assets/buildings/landmark_p1.png" alt="" style="width:64px;height:64px;object-fit:contain;display:block">`,

  setup(n, rng) {
    const seed = Math.floor(rng() * 0x7fffffff) || 8882026;
    return {
      n, seed, round: 1, turn: 0,
      phase: 'pick', // 'pick' | 'roll' | 'build' | 'takeover' | 'fest' | 'travel'
      dice: [1, 1], rollCount: 0, doubles: 0, extraTurn: false, festTile: -1,
      festMult: Array(TILES.length).fill(1),
      pending: null, fx: null,
      owners: Array(TILES.length).fill(-1),
      levels: Array(TILES.length).fill(0),
      players: Array.from({ length: n }, () => ({
        char: null, pos: 0, cash: START_CASH, jail: 0, angel: false, travelReady: false, loanUsed: false, loanAmount: 0, bankrupt: false,
      })),
      over: false, winner: -1, winReason: '', ev: 0, lastAnimMs: 0,
      log: '함께 세계여행을 떠날 3D 캐릭터를 선택하세요!',
    };
  },

  current(s) { return s.over ? -1 : s.turn; },

  play(s, p, a) {
    if (s.over || p !== s.turn || !a || typeof a.t !== 'string') return null;
    const ns = copy(s);
    const u = ns.players[p];
    if (!u || u.bankrupt) return null;
    ns.ev += 1;
    ns.fx = null;
    ns.lastAnimMs = 0;

    // 0. 캐릭터 선택 (중복 선택 방지)
    if (a.t === 'pick') {
      if (ns.phase !== 'pick' || !CHARS.some((c) => c.id === a.char) || ns.players.some((x) => x.char === a.char)) return null;
      u.char = a.char;
      if (a.char === 'kai') u.cash += 50; // 카이 시작 자금 +50만 보너스!
      if (ns.turn + 1 < ns.n) {
        ns.turn += 1;
        ns.log = `${charOf(a.char).name} 선택 완료! 다음 플레이어가 캐릭터를 고를 차례야!`;
      } else {
        ns.turn = 0;
        ns.phase = 'roll';
        ns.log = '모두 준비 완료! 주사위를 꾹 눌러 세계여행을 시작하자!';
      }
      return ns;
    }

    if (a.t === 'bail') {
      if (ns.phase !== 'roll' || u.jail <= 0 || u.cash < 20) return null;
      u.cash -= 20; u.jail = 0;
      ns.log = '💸 탈출 비용 20만원으로 감옥 탈출! 주사위를 굴려!';
      return ns;
    }

    if (a.t === 'roll') {
      if (ns.phase !== 'roll') return null;
      const power = Number.isFinite(a.power) ? Math.max(0, Math.min(100, a.power)) : 50;
      const isAria = u.char === 'aria';
      const [d1, d2] = rollWeightedPair(ns, power, isAria);
      ns.dice = [d1, d2];
      ns.rollCount += 1;
      const isDouble = d1 === d2;

      if (u.jail > 0) {
        if (isDouble) { u.jail = 0; ns.log = `🎲 더블(${d1},${d2})! 감옥 극적 탈출!`; }
        else { u.jail -= 1; ns.lastAnimMs = 1150; ns.log = `🏛️ (${d1},${d2}) 탈출 실패… 남은 턴 ${u.jail}`; endTurn(ns); return ns; }
      }
      if (isDouble) {
        ns.doubles += 1;
        if (ns.doubles >= 3) {
          u.pos = 8; u.jail = 3; ns.doubles = 0; ns.extraTurn = false;
          ns.lastAnimMs = 1350;
          ns.fx = { type: 'island', tid: 8 };
          ns.log = '🚨 3연속 더블! 과속으로 무인도행 (3턴)!';
          endTurn(ns); return ns;
        }
        ns.extraTurn = true;
        ns.fx = { type: 'double', d1, d2 };
      } else { ns.doubles = 0; ns.extraTurn = false; }

      const prev = u.pos;
      const steps = d1 + d2;
      ns.lastAnimMs = 740 + steps * 155 + 420;
      u.pos = (u.pos + steps) % TILES.length;
      if (u.pos < prev || u.pos === 0) u.cash += salaryOf(u);
      resolveLanding(ns, p);
      if (isDouble && !ns.fx) ns.fx = { type: 'double', d1, d2 };
      return ns;
    }

    // 건물 0~3개 선택 건설 & 3개 다 지으면 랜드마크(4) 건설!
    if (a.t === 'build') {
      if (ns.phase !== 'build' || !ns.pending) return null;
      const { tid, fromLv, maxLv } = ns.pending;
      const toLv = a.toLv;
      if (toLv === -9) { // 패스/보류
        ns.log = `${TILES[tid].name} 건설을 건너뛰었어.`;
        endTurn(ns); return ns;
      }
      if (!Number.isInteger(toLv) || toLv <= fromLv || toLv > maxLv || (ns.pending.lmOnly && toLv !== 4)) return null;
      const cost = totalBuildCost(TILES[tid], fromLv, toLv, u);
      if (u.cash < cost) return null;
      u.cash -= cost;
      ns.owners[tid] = p;
      ns.levels[tid] = toLv;
      ns.fx = { type: toLv === 4 ? 'landmark' : fromLv < 0 ? 'buy' : 'build', tid, lv: toLv, name: TILES[tid].name };
      ns.log = `${BLDG_VISUAL[toLv] || '🚩'} ${TILES[tid].name} ${BLDG_NAME[toLv]} 완성! (-${cost}만)`;
      endTurn(ns); return ns;
    }

    if (a.t === 'sell') {
      if (ns.phase !== 'debt' || !ns.pending || !Number.isInteger(a.tid) || ns.owners[a.tid] !== p) return null;
      const { amt, creditor, tid } = ns.pending;
      const val = sellValue(ns, a.tid);
      u.cash += val;
      ns.owners[a.tid] = -1; ns.levels[a.tid] = 0; ns.festMult[a.tid] = 1;
      if (ns.festTile === a.tid) ns.festTile = -1;
      if (u.cash >= amt) {
        u.cash -= amt;
        if (creditor >= 0 && !ns.players[creditor].bankrupt) ns.players[creditor].cash += amt;
        ns.fx = { type: 'coin', tid, amt, from: p, to: creditor };
        ns.log = `🏠 ${TILES[a.tid].name} 매각(+${val}만)으로 ${amt}만원 정산 완료!`;
        if (creditor >= 0 && TILES[tid]?.type === 'city' && (ns.levels[tid] || 0) < 4) {
          const tCost = takeoverCost(ns, tid, u);
          if (u.cash >= tCost) { ns.phase = 'takeover'; ns.pending = { tid, cost: tCost }; return ns; }
        }
        endTurn(ns); return ns;
      }
      const deficit = amt - u.cash;
      ns.pending.loanAmt = Math.max(deficit + 50, 100);
      ns.log = `🏠 ${TILES[a.tid].name} 매각(+${val}만)! 아직 ${deficit}만원 부족해요.`;
      return ns;
    }

    if (a.t === 'loan') {
      // 평상시(roll)에도 1회 한정 긴급 대출(+100만) 가능
      if (ns.phase === 'roll' && a.accept && !u.loanUsed) {
        const loanAmt = 100;
        u.cash += loanAmt; u.loanUsed = true; u.loanAmount = (u.loanAmount || 0) + loanAmt;
        ns.fx = { type: 'loan', tid: u.pos, amt: 0, loanAmt, from: p, to: -1 };
        ns.log = `🏦 긴급 대출 1회 사용! (+${loanAmt}만원 지급)`;
        return ns;
      }
      if ((ns.phase !== 'debt' && ns.phase !== 'loan') || !ns.pending) return null;
      const { amt, creditor, tid, loanAmt } = ns.pending;
      if (a.accept) {
        if (u.loanUsed) return null;
        u.cash += loanAmt;
        u.loanUsed = true;
        u.loanAmount = (u.loanAmount || 0) + loanAmt;
        u.cash -= amt;
        if (creditor >= 0 && !ns.players[creditor].bankrupt) ns.players[creditor].cash += amt;
        ns.fx = { type: 'loan', tid, amt, loanAmt, from: p, to: creditor };
        ns.log = `🏦 긴급 대출 +${loanAmt}만원 사용! 미납 ${amt}만원 정산 완료!`;
        if (creditor >= 0 && TILES[tid]?.type === 'city' && (ns.levels[tid] || 0) < 4) {
          const tCost = takeoverCost(ns, tid, u);
          if (u.cash >= tCost) {
            ns.phase = 'takeover'; ns.pending = { tid, cost: tCost };
            return ns;
          }
        }
      } else {
        const paid = Math.max(0, u.cash);
        if (creditor >= 0 && !ns.players[creditor].bankrupt) ns.players[creditor].cash += paid;
        u.cash = 0; u.bankrupt = true;
        for (let i = 0; i < TILES.length; i++) if (ns.owners[i] === p) { ns.owners[i] = -1; ns.levels[i] = 0; }
        ns.fx = { type: 'coin', tid, amt: paid, from: p, to: creditor };
        ns.log = '💀 정산을 포기하고 파산했어요…';
      }
      endTurn(ns); return ns;
    }

    if (a.t === 'takeover') {
      if (ns.phase !== 'takeover' || !ns.pending) return null;
      const { tid, cost } = ns.pending;
      if (a.yes) {
        if (u.cash < cost) return null;
        const prevOwn = ns.owners[tid];
        const payout = Math.round(cost * 0.7);
        u.cash -= cost;
        if (prevOwn >= 0 && !ns.players[prevOwn].bankrupt) ns.players[prevOwn].cash += payout;
        ns.owners[tid] = p;
        ns.fx = { type: 'takeover', tid, name: TILES[tid].name, amt: cost, from: p, to: prevOwn };
        // 인수 직후 랜드마크 건설 기회!
        const curLv = ns.levels[tid] || 0;
        const lmCost = totalBuildCost(TILES[tid], curLv, 4, u);
        if (TILES[tid].type === 'city' && u.cash >= lmCost) {
          ns.phase = 'build';
          ns.pending = { tid, fromLv: curLv, maxLv: 4, lmOnly: true };
          ns.log = `🔥 ${TILES[tid].name} 인수 성공! 바로 🗼 랜드마크(${lmCost}만)를 세울까?`;
          return ns;
        }
        ns.log = `🔥 ${TILES[tid].flag} ${TILES[tid].name} 인수 성공!`;
      } else ns.log = '인수하지 않고 지나갔어.';
      endTurn(ns); return ns;
    }

    if (a.t === 'fest') {
      if (ns.phase !== 'fest' || !ns.pending || !ns.pending.tiles.includes(a.tid)) return null;
      ns.festTile = a.tid;
      const curM = ns.festMult[a.tid] || 1;
      const nextM = curM === 1 ? 2 : curM === 2 ? 4 : 5;
      ns.festMult[a.tid] = nextM;
      ns.fx = { type: 'fest', tid: a.tid, name: TILES[a.tid].name };
      ns.log = `🏅 ${TILES[a.tid].flag} ${TILES[a.tid].name} 올림픽 개최! (통행료 ×${nextM}!)`;
      endTurn(ns); return ns;
    }

    if (a.t === 'chance_ack') {
      if (ns.phase !== 'chance_card' || !ns.pending) return null;
      const { cardId, targets } = ns.pending;
      const card = chanceOf(cardId);
      if (cardId === 'angel') {
        u.angel = true;
        ns.log = '😇 천사 카드 보관 완료! 다음 통행료 1회 면제!';
        endTurn(ns); return ns;
      }
      if (cardId === 'world_travel') {
        u.pos = 24; u.travelReady = true; ns.extraTurn = false;
        ns.fx = { type: 'travel', tid: 24 };
        ns.log = '✈️ 세계여행 칸으로 이동! 다음 턴 원하는 곳으로!';
        endTurn(ns); return ns;
      }
      if (!targets.length) {
        ns.log = `🔑 [${card.title}] 적용 가능한 대상 도시가 없어 무효 처리되었어요.`;
        endTurn(ns); return ns;
      }
      ns.phase = 'chance_target';
      ns.pending = { cardId, targets };
      ns.log = `🔑 [${card.title}] 반짝이는 대상 타일을 직접 클릭하세요!`;
      return ns;
    }

    if (a.t === 'chance_pick') {
      if (ns.phase !== 'chance_target' || !ns.pending || !ns.pending.targets.includes(a.tid)) return null;
      const { cardId } = ns.pending;
      const tid = a.tid, t = TILES[tid];
      if (cardId === 'forced_sale') {
        const own = ns.owners[tid];
        if (own >= 0) ns.players[own].cash += Math.round(t.price * 0.5);
        ns.owners[tid] = -1; ns.levels[tid] = 0; ns.festMult[tid] = 1;
        ns.fx = { type: 'chance_done', tid, note: `🔨 ${t.name} 강제 매각!` };
        ns.log = `🔨 찬스 [강제 매각] ${t.name}이(가) 빈 땅이 되었어요!`;
      } else if (cardId === 'city_swap') {
        const mine = TILES.filter((x) => x.type === 'city' && ns.owners[x.id] === p && (ns.levels[x.id] || 0) < 4)
          .sort((x, y) => x.price - y.price)[0];
        if (mine) {
          const opp = ns.owners[tid];
          ns.owners[tid] = p; ns.owners[mine.id] = opp;
          ns.fx = { type: 'chance_done', tid, note: `🔄 ${mine.name} ↔ ${t.name} 교환!` };
          ns.log = `🔄 찬스 [도시 교환] 내 ${mine.name} ↔ 상대 ${t.name} 교환 완료!`;
        }
      } else if (cardId === 'olympic') {
        const curM = ns.festMult[tid] || 1;
        const nextM = curM === 1 ? 2 : curM === 2 ? 4 : 5;
        ns.festTile = tid; ns.festMult[tid] = nextM;
        ns.fx = { type: 'fest', tid, name: t.name };
        ns.log = `🏅 찬스 [올림픽] ${t.name} 통행료 ×${nextM}!`;
      } else if (cardId === 'free_build') {
        ns.levels[tid] = Math.min(3, (ns.levels[tid] || 0) + 1);
        ns.fx = { type: 'build', tid, lv: ns.levels[tid], name: t.name };
        ns.log = `🏗️ 찬스 [무료 건설] ${t.name} ${BLDG_NAME[ns.levels[tid]]} 무료 업그레이드!`;
      }
      endTurn(ns); return ns;
    }

    if (a.t === 'travel') {
      if (ns.phase !== 'travel' || !Number.isInteger(a.tid) || a.tid < 0 || a.tid >= TILES.length || a.tid === 24) return null;
      const steps = (a.tid - u.pos + TILES.length) % TILES.length;
      ns.lastAnimMs = steps * 52 + 450;
      if (steps > 0 && u.pos + steps >= TILES.length) u.cash += salaryOf(u);
      u.pos = a.tid; ns.extraTurn = false;
      resolveLanding(ns, p); return ns;
    }
    return null;
  },

  result(s) {
    if (!s.over) return null;
    return { winners: s.winner >= 0 ? [s.winner] : [], scores: s.players.map((_, i) => netWorth(s, i)) };
  },

  points(s, i) { return s.players[i].bankrupt ? '💀 파산' : `${s.players[i].cash}만`; },

  detail(s, i) {
    const u = s.players[i], ch = charOf(u.char);
    const isWin = s.over && s.winner === i;
    const emb = isWin
      ? (s.winReason?.includes('독점') ? './assets/extra/emblem_monopoly.png' : './assets/extra/emblem_victory.png')
      : (u.bankrupt || s.over ? './assets/extra/emblem_bankrupt.png' : '');
    const cities = TILES.filter((t) => s.owners[t.id] === i).map((t) => `${t.name}${BLDG_VISUAL[s.levels[t.id]]}`);
    return `<div style="display:flex;align-items:center;gap:10px">${emb ? `<img src="${emb}" alt="" style="width:48px;height:48px;object-fit:contain;flex:none">` : ''}<p class="small" style="margin:0"><b>${ch.name}</b> (${ch.badge})<br>현금: <b>${u.cash}만원</b> · 총자산: <b>${netWorth(s, i)}만원</b><br>보유 도시(${cities.length}): ${cities.join(', ') || '없음'}</p></div>`;
  },

  botDelay(s) {
    if (s.phase === 'pick') return 350;
    return Math.max(950, (s.lastAnimMs || 0) + 550);
  },

  bot(s, p, rng) {
    if (s.over) return null;
    const u = s.players[p];
    if (s.phase === 'pick') {
      const taken = new Set(s.players.map((x) => x.char).filter(Boolean));
      const avail = CHARS.filter((c) => !taken.has(c.id));
      return { t: 'pick', char: (avail.length ? avail[0] : CHARS[p % 4]).id };
    }
    if (s.phase === 'roll') {
      if (u.jail > 0 && u.cash >= 60) return { t: 'bail' };
      return { t: 'roll', power: Math.round(35 + rng() * 55) };
    }
    if (s.phase === 'build') {
      const { tid, fromLv, maxLv, lmOnly } = s.pending;
      if (lmOnly) return u.cash >= totalBuildCost(TILES[tid], fromLv, 4, u) + 15 ? { t: 'build', toLv: 4 } : { t: 'build', toLv: -9 };
      for (let lv = maxLv; lv > fromLv; lv--) {
        if (u.cash >= totalBuildCost(TILES[tid], fromLv, lv, u) + 15) return { t: 'build', toLv: lv };
      }
      return { t: 'build', toLv: -9 };
    }
    if (s.phase === 'takeover') return { t: 'takeover', yes: u.cash >= s.pending.cost + 35 };
    if (s.phase === 'debt' || s.phase === 'loan') {
      if (!u.loanUsed) return { t: 'loan', accept: true };
      const mine = TILES.filter((t) => s.owners[t.id] === p).sort((a, b) => sellValue(s, a.id) - sellValue(s, b.id));
      if (mine.length) return { t: 'sell', tid: mine[0].id };
      return { t: 'loan', accept: false };
    }
    if (s.phase === 'chance_card') return { t: 'chance_ack' };
    if (s.phase === 'chance_target') {
      const { cardId, targets } = s.pending;
      const pick = cardId === 'forced_sale' || cardId === 'city_swap'
        ? targets.slice().sort((a, b) => TILES[b].price - TILES[a].price)[0]
        : targets.slice().sort((a, b) => calcToll(s, b) - calcToll(s, a))[0];
      return { t: 'chance_pick', tid: pick };
    }
    if (s.phase === 'fest') return { t: 'fest', tid: s.pending.tiles.slice().sort((a, b) => calcToll(s, b) - calcToll(s, a))[0] };
    if (s.phase === 'travel') {
      const open = TILES.filter((t) => (t.type === 'city' || t.type === 'resort') && s.owners[t.id] === -1 && u.cash >= t.price).sort((a, b) => b.price - a.price);
      if (open.length) return { t: 'travel', tid: open[0].id };
      const mine = TILES.filter((t) => t.type === 'city' && s.owners[t.id] === p && (s.levels[t.id] || 0) < 4);
      return { t: 'travel', tid: mine.length ? mine[0].id : 0 };
    }
    return null;
  },

  // ---------- 3D 다이아몬드 보드 + 3D 주사위 + 3D 캐릭터 말 + 음성·VFX ----------
  view(ctx) {
    ctx.theme({
      '--bg': '#1e293b',
      '--check': 'rgba(255,255,255,0.03)',
      '--card': '#ffffff',
      '--ink': '#1E293B',
      '--soft': '#475569',
      '--shade': '#0f172a',
      '--chip': '#fde047',
      '--line': '#cbd5e1',
      '--accent': '#f97316',
      '--on': '#fef08a',
    });

    let voiceOn = true, ac = null;
    function tone(freqs, dur = 0.14, type = 'triangle', vol = 0.14) {
      if (!voiceOn) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const t0 = ac.currentTime;
        freqs.forEach((f, idx) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = type; o.frequency.value = f;
          g.gain.setValueAtTime(vol, t0 + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.08 + dur);
          o.connect(g); g.connect(ac.destination);
          o.start(t0 + idx * 0.08); o.stop(t0 + idx * 0.08 + dur + 0.02);
        });
      } catch {}
    }
    function speak(text) {
      if (!voiceOn || typeof speechSynthesis === 'undefined') return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR'; u.rate = 1.18; u.pitch = 1.25; u.volume = 0.85;
        speechSynthesis.speak(u);
      } catch {}
    }

    // 32칸 9×9 외곽 배치 (rotateZ(-45deg) 기준: 0 시작=아래, 8 무인도=왼쪽, 16 올림픽=위, 24 세계여행=오른쪽)
    const posOf = (id) => {
      if (id <= 8)  return { r: 9 - id, c: 1 };
      if (id <= 16) return { r: 1, c: 1 + (id - 8) };
      if (id <= 24) return { r: 1 + (id - 16), c: 9 };
      return { r: 9, c: 9 - (id - 24) };
    };

    // 3D 정육면체 주사위: 결과 눈이 윗면(-Y)을 향하도록 회전 [rx, ry, rz]
    const DIE_ROT = {
      1: [90, 0, 0],
      2: [0, 0, -90],
      3: [0, 0, 0],
      4: [180, 0, 0],
      5: [0, 0, 90],
      6: [-90, 0, 0],
    };
    const dieFaceHtml = (n) => {
      const pips = {
        1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
      }[n];
      return `<div class="wm-f f${n}">${Array.from({ length: 9 }, (_, i) => `<i class="${pips.includes(i) ? 'on' : ''}${n === 1 ? ' red' : ''}"></i>`).join('')}</div>`;
    };
    const cubeHtml = (idx) => `<div class="wm-dwrap"><div class="wm-dscene"><div class="wm-dtilter"><div class="wm-cube" data-cube="${idx}">${[1, 2, 3, 4, 5, 6].map(dieFaceHtml).join('')}</div></div></div><div class="wm-dshad"></div></div>`;
    const landIconSvg = (col) => `<svg class="wm-bcard-img" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="52" rx="22" ry="7" fill="rgba(0,0,0,.35)"/><polygon points="32,34 54,44 32,54 10,44" fill="${col}" stroke="#fff" stroke-width="2.5"/><rect x="30" y="12" width="4" height="32" rx="2" fill="#f8fafc"/><polygon points="34,13 54,21 34,29" fill="${col}" stroke="#fff" stroke-width="2"/></svg>`;
    const logWithFlags = (msg) => {
      let out = esc(msg);
      for (const t of TILES) {
        if (t.cc && t.flag && out.includes(t.flag)) out = out.replaceAll(t.flag, flagHtml(t));
      }
      return out;
    };

    ctx.board.innerHTML = `<style>${CSS}</style>
      <div class="wm-root">
        <div class="wm-topbar">
          <div class="wm-pill" data-rd>1턴 · 생존 2명</div>
          <div class="wm-tbtns">
            <button type="button" class="wm-tbtn on" data-iso>📐 3D 입체</button>
            <button type="button" class="wm-tbtn on" data-snd>🔊 음성 ON</button>
          </div>
        </div>

        <div class="wm-stage">
          <div class="wm-iso-wrap iso" data-isowrap>
            <div class="wm-board" data-board>
              ${TILES.map((t) => {
                const { r, c } = posOf(t.id);
                const spImg = TILE_PNG[t.type];
                const sd = (t.id % 8 === 0) ? -1 : Math.floor(t.id / 8);
                return `<button type="button" class="wm-tile ${t.type}${sd >= 0 ? ` side-${sd}` : ''}" style="grid-row:${r};grid-column:${c}" data-tid="${t.id}">
                  ${t.color ? `<div class="wm-bar" style="background:${t.color}"></div>` : ''}
                  ${spImg ? `<img class="wm-spimg" src="${spImg}" alt="${t.name}">` : ''}
                  <div class="wm-tname">${spImg ? '' : flagHtml(t)}<b>${t.name}</b></div>
                  <div class="wm-tinfo" data-ti="${t.id}">${t.price ? t.price + '만' : t.sub || ''}</div>
                  <div class="wm-tbldg" data-tb="${t.id}"></div>
                  <div class="wm-tpawns" data-tp="${t.id}"></div>
                </button>`;
              }).join('')}
              <div class="wm-pond-hole">
                <img class="wm-cmap" src="./assets/board_center_map.png" alt="">
                <div class="wm-turn-ban" data-turnban>1턴</div>
                <div class="wm-dice-tray"><div class="wm-dice3d" data-dicebox>${cubeHtml(0)}${cubeHtml(1)}</div></div>
                <div class="wm-toast" data-log>캐릭터를 선택하세요!</div>
              </div>
            </div>
          </div>

          <div class="wm-banner" data-banner hidden></div>
          <div class="wm-vfx" data-vfx></div>
          <div class="wm-dock" data-dock></div>
          <div class="wm-pick-ov" data-pick hidden></div>
        </div>

        <div class="wm-corners" data-plist></div>
      </div>`;

    const elIsoWrap = ctx.board.querySelector('[data-isowrap]');
    const elBoard = ctx.board.querySelector('[data-board]');
    const elRd = ctx.board.querySelector('[data-rd]');
    const elTurnBan = ctx.board.querySelector('[data-turnban]');
    const elLog = ctx.board.querySelector('[data-log]');
    const elDock = ctx.board.querySelector('[data-dock]');
    const elPick = ctx.board.querySelector('[data-pick]');
    const elBanner = ctx.board.querySelector('[data-banner]');
    const elVfx = ctx.board.querySelector('[data-vfx]');
    const elPlist = ctx.board.querySelector('[data-plist]');
    const cubes = [ctx.board.querySelector('[data-cube="0"]'), ctx.board.querySelector('[data-cube="1"]')];
    const btnIso = ctx.board.querySelector('[data-iso]');
    const btnSnd = ctx.board.querySelector('[data-snd]');

    let S = null, lastEv = -1, lastTurn = -1, lastRollCount = 0, isoMode = true, gaugeRaf = 0;
    let visPos = null, prevCash = null, hopping = new Set(), flying = new Set(), seqToken = 0;
    let prevColorMonos = new Set(), prevLineMonos = new Set();

    const wait = (ms) => new Promise((res) => ctx.later(ms, res));

    function flashTilesSeq(tids) {
      tids.forEach((tid, idx) => {
        ctx.later(idx * 70, () => {
          const el = elBoard.querySelector(`[data-tid="${tid}"]`);
          if (!el) return;
          el.classList.remove('mono-flash'); void el.offsetWidth; el.classList.add('mono-flash');
          ctx.later(950, () => el.classList.remove('mono-flash'));
        });
      });
    }

    function drawPawns(s) {
      for (const t of TILES) {
        const here = s.players.map((u, i) => ({ u, i })).filter((o) => !o.u.bankrupt && o.u.char && (visPos ? visPos[o.i] : o.u.pos) === t.id);
        elBoard.querySelector(`[data-tp="${t.id}"]`).innerHTML = here.map(({ i }) => `
          <div class="wm-fig ${i === s.turn ? 'cur' : ''} ${hopping.has(i) ? 'hop' : ''}" style="--pc:${playerColor(s, i)}">
            ${flying.has(i) ? '<img class="wm-plane" src="./assets/extra/icon_airplane.png" alt="">' : ''}
            <img src="${playerTok(s, i)}" alt="">
          </div>`).join('');
      }
    }

    function spawnRipple(tid, col) {
      const tile = elBoard.querySelector(`[data-tid="${tid}"]`);
      if (!tile) return;
      const r = document.createElement('span');
      r.className = 'wm-rip';
      r.style.setProperty('--rc', col);
      tile.appendChild(r);
      ctx.later(420, () => r.remove());
    }

    function spawnTileFloat(tid, text) {
      const tile = elBoard.querySelector(`[data-tid="${tid}"]`);
      if (!tile) return;
      const fl = document.createElement('div');
      fl.className = 'wm-sal';
      fl.textContent = text;
      tile.appendChild(fl);
      ctx.later(1050, () => fl.remove());
    }

    async function moveTokenStepByStep(i, targetPos, salary, mySeq, stepMs = 155, isFly = false) {
      if (!visPos || visPos[i] === targetPos) return;
      const steps = (targetPos - visPos[i] + TILES.length) % TILES.length;
      if (steps === 0) return;
      hopping.add(i);
      if (isFly) flying.add(i);
      let paidSalary = false;
      for (let k = 0; k < steps; k++) {
        await wait(stepMs);
        if (seqToken !== mySeq || !S) { hopping.delete(i); flying.delete(i); return; }
        visPos[i] = (visPos[i] + 1) % TILES.length;
        ctx.sound('step');
        drawPawns(S);
        spawnRipple(visPos[i], playerColor(S, i));
        if (visPos[i] === 0 && !paidSalary) { paidSalary = true; spawnTileFloat(0, `+${salary}만`); }
      }
      hopping.delete(i);
      flying.delete(i);
      if (S) drawPawns(S);
    }

    btnIso.onclick = () => {
      isoMode = !isoMode;
      elIsoWrap.classList.toggle('iso', isoMode);
      btnIso.classList.toggle('on', isoMode);
      btnIso.textContent = isoMode ? '📐 3D 입체' : '🗺️ 평면';
      ctx.sound('tap');
    };
    btnSnd.onclick = () => {
      voiceOn = !voiceOn;
      btnSnd.classList.toggle('on', voiceOn);
      btnSnd.textContent = voiceOn ? '🔊 음성 ON' : '🔇 음소거';
    };

    function spinDice3D(d1, d2, rc, instant = false) {
      [d1, d2].forEach((val, idx) => {
        const [rx, ry, rz] = DIE_ROT[val] || [90, 0, 0];
        const spins = instant ? 0 : (rc || 1) * 720;
        const wrap = cubes[idx].closest('.wm-dwrap');
        if (!instant && wrap) { wrap.classList.remove('toss'); void wrap.offsetWidth; wrap.classList.add('toss'); }
        cubes[idx].style.transform = `rotateX(${rx + spins + (instant ? 0 : idx * 360)}deg) rotateY(${ry + spins}deg) rotateZ(${rz + (instant ? 0 : (rc || 1) * 360)}deg)`;
      });
    }
    spinDice3D(1, 6, 0, true);

    function showBanner(title, sub, theme = 'gold', imgSrc = '') {
      elBanner.className = `wm-banner ${theme}`;
      elBanner.innerHTML = `${imgSrc ? `<img class="wm-bdg-img" src="${imgSrc}" alt="">` : ''}<strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}`;
      elBanner.hidden = false;
      ctx.later(1550, () => { elBanner.hidden = true; });
    }

    const elRoot = ctx.board.querySelector('.wm-root');
    function showCardFloat(pid, text, cls) {
      const card = elPlist.querySelector(`.wm-c${pid}`);
      if (!card) return;
      const sp = document.createElement('span');
      sp.className = `wm-cfx ${cls}`;
      sp.textContent = text;
      card.appendChild(sp);
      ctx.later(1150, () => sp.remove());
    }

    // 공용 돈 이동 애니메이션 (지불자 HUD → 수령자 HUD 포물선 코인/지폐 7개)
    function animateMoneyTransfer(fromPlayerId, toPlayerId, amount) {
      if (!Number.isInteger(fromPlayerId) || !Number.isInteger(toPlayerId) || fromPlayerId < 0 || toPlayerId < 0 || fromPlayerId === toPlayerId || amount <= 0) return;
      const fromEl = elPlist.querySelector(`.wm-c${fromPlayerId}`);
      const toEl = elPlist.querySelector(`.wm-c${toPlayerId}`);
      if (!fromEl || !toEl || !elRoot) return;
      const rb = elRoot.getBoundingClientRect();
      const fb = fromEl.getBoundingClientRect(), tb = toEl.getBoundingClientRect();
      const sx = fb.left + fb.width / 2 - rb.left, sy = fb.top + fb.height / 2 - rb.top;
      const ex = tb.left + tb.width / 2 - rb.left, ey = tb.top + tb.height / 2 - rb.top;
      const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 110;

      showCardFloat(fromPlayerId, `-${amount}만`, 'minus');
      tone([880, 1175], 0.1, 'sine', 0.11);

      const count = 7;
      for (let i = 0; i < count; i++) {
        ctx.later(i * 45, () => {
          const el = document.createElement('span');
          el.className = 'wm-fly';
          el.innerHTML = '<img class="wm-fly-img" src="./assets/extra/icon_money.png" alt="">';
          elVfx.appendChild(el);
          const dur = 680;
          const t0 = performance.now();
          const tick = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            const inv = 1 - p;
            const x = inv * inv * sx + 2 * inv * p * mx + p * p * ex;
            const y = inv * inv * sy + 2 * inv * p * my + p * p * ey;
            el.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%) scale(${0.85 + Math.sin(p * Math.PI) * 0.45}) rotate(${p * 360}deg)`;
            if (p < 1) requestAnimationFrame(tick);
            else {
              el.remove();
              if (i === count - 1) {
                showCardFloat(toPlayerId, `+${amount}만`, 'gold');
                const targetCard = elPlist.querySelector(`.wm-c${toPlayerId}`);
                if (targetCard) { targetCard.classList.remove('bump'); void targetCard.offsetWidth; targetCard.classList.add('bump'); }
                tone([1046, 1318], 0.12, 'triangle', 0.12);
              }
            }
          };
          requestAnimationFrame(tick);
        });
      }
    }

    function spawnBurst(kind, count = 14) {
      const icons = kind === 'coin' ? ['🪙', '💰', '✨'] : kind === 'landmark' ? ['🗼', '✨', '🎆', '⭐'] : kind === 'fire' ? ['🔥', '💥', '⚡'] : ['✨', '⭐', '🏠'];
      for (let i = 0; i < count; i++) {
        const sp = document.createElement('span');
        sp.className = 'wm-pt';
        sp.textContent = icons[i % icons.length];
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 70 + Math.random() * 110;
        sp.style.setProperty('--tx', `${Math.round(Math.cos(ang) * dist)}px`);
        sp.style.setProperty('--ty', `${Math.round(Math.sin(ang) * dist - 30)}px`);
        elVfx.appendChild(sp);
        ctx.later(950, () => sp.remove());
      }
    }

    elBoard.querySelectorAll('[data-tid]').forEach((btn) => {
      btn.onclick = () => {
        if (!S || S.over || S.turn !== ctx.me) return;
        const tid = +btn.dataset.tid;
        if (S.phase === 'travel' && tid !== 24) { ctx.sound('step'); ctx.send({ t: 'travel', tid }); }
        else if (S.phase === 'fest' && S.pending?.tiles.includes(tid)) { ctx.sound('good'); ctx.send({ t: 'fest', tid }); }
        else if (S.phase === 'chance_target' && S.pending?.targets.includes(tid)) { ctx.sound('good'); ctx.send({ t: 'chance_pick', tid }); }
        else if (S.phase === 'debt' && S.owners[tid] === ctx.me) { ctx.sound('tap'); ctx.send({ t: 'sell', tid }); }
      };
    });

    function clearDestPreview() {
      elBoard.querySelectorAll('.dest-mark').forEach((el) => el.classList.remove('dest-mark'));
      elBoard.querySelectorAll('.wm-dest-tag').forEach((el) => el.remove());
    }
    function showDestPreview(tid, steps) {
      clearDestPreview();
      const tile = elBoard.querySelector(`[data-tid="${tid}"]`);
      if (!tile) return;
      tile.classList.add('dest-mark');
      const tag = document.createElement('div');
      tag.className = 'wm-dest-tag';
      tag.textContent = `🎯 +${steps}칸 도착`;
      tile.appendChild(tag);
    }

    function renderBoardTiles(s, myTurn, isNewEv) {
      const warns = warnTiles(s);
      for (const t of TILES) {
        const el = elBoard.querySelector(`[data-tid="${t.id}"]`);
        const own = s.owners[t.id];
        const lv = s.levels[t.id] || 0;
        const mult = s.festMult?.[t.id] || 1;
        const isFest = mult > 1;
        const cMono = t.type === 'city' && own >= 0 && hasColorMono(s, own, t.grp);
        const lMono = own >= 0 && hasTileLineMono(s, own, t.id);
        const clickable = myTurn && ((s.phase === 'travel' && t.id !== 24) || (s.phase === 'fest' && s.pending?.tiles.includes(t.id)) || (s.phase === 'chance_target' && s.pending?.targets.includes(t.id)) || (s.phase === 'debt' && own === ctx.me));
        const justBuilt = isNewEv && s.fx && s.fx.tid === t.id && ['buy', 'build', 'landmark', 'takeover', 'chance_done', 'fest'].includes(s.fx.type);

        el.classList.toggle('pick', clickable);
        el.classList.toggle('fest-on', isFest);
        el.classList.toggle('owned', own >= 0);
        el.classList.toggle('mono-glow', cMono || lMono);
        el.classList.toggle('warn', warns.has(t.id));
        el.classList.toggle('pop-tile', !!justBuilt);
        el.style.setProperty('--own', own >= 0 ? playerColor(s, own) : 'transparent');

        const ti = el.querySelector(`[data-ti="${t.id}"]`);
        if (t.type === 'city' || t.type === 'resort') {
          const mBdg = cMono && lMono
            ? '<span class="wm-mbdg x4">×4</span>'
            : (lMono ? '<span class="wm-mbdg line">라인×2</span>' : (cMono ? '<span class="wm-mbdg col">컬러×2</span>' : ''));
          ti.innerHTML = own >= 0
            ? `${calcToll(s, t.id)}만${mBdg}${isFest ? `<span class="wm-ox"><img class="wm-oic" src="./assets/extra/icon_olympic_torch.png" alt="">×${mult}</span>` : ''}`
            : `${t.price}만`;
        }
        const tb = el.querySelector(`[data-tb="${t.id}"]`);
        const tSpot = TOURIST_PNG[t.id] || '';
        const bKey = `${own}:${lv}:${own >= 0 ? playerSlot(s, own) : -1}:${tSpot}`;
        if (tb.dataset.bkey !== bKey || justBuilt) {
          tb.dataset.bkey = bKey;
          if (lv > 0) {
            tb.innerHTML = `<div class="wm-b3d ${lv === 4 ? 'lm' : ''} ${justBuilt ? (lv === 4 ? 'drop' : 'drop-b') : ''}"><img class="wm-bimg" src="${bldgPng(lv, s, own)}" alt=""></div>`;
          } else if (tSpot) {
            tb.innerHTML = `<div class="wm-b3d wm-tpair ${justBuilt ? 'drop-b' : ''}"><img class="wm-tspot" src="${tSpot}" alt="">${own >= 0 ? `<img class="wm-fimg mini" src="${flagPng(s, own)}" alt="">` : ''}</div>`;
          } else if (own >= 0) {
            tb.innerHTML = `<div class="wm-b3d ${justBuilt ? 'drop-b' : ''}"><img class="wm-fimg" src="${flagPng(s, own)}" alt=""></div>`;
          } else {
            tb.innerHTML = '';
          }
        }
      }
    }

    function checkMonoCelebration(s) {
      const nextC = new Set(), nextL = new Set();
      let newColor = null, newLine = null;
      for (let p = 0; p < s.n; p++) {
        if (s.players[p].bankrupt) continue;
        for (let g = 0; g <= 5; g++) {
          if (hasColorMono(s, p, g)) {
            const k = `${p}:${g}`;
            nextC.add(k);
            if (!prevColorMonos.has(k)) newColor = { p, g };
          }
        }
        LINES.forEach((ln, li) => {
          if (ln.every((id) => s.owners[id] === p)) {
            const k = `${p}:${li}`;
            nextL.add(k);
            if (!prevLineMonos.has(k)) newLine = { p, li };
          }
        });
      }
      prevColorMonos = nextC;
      prevLineMonos = nextL;
      if (newLine) {
        showBanner('🔥 라인 지배! 한 줄 통행료 추가 ×2', `${ctx.names[newLine.p]} · 한 줄 완전 지배!`, 'fire', './assets/tiles/badge_line.png');
        flashTilesSeq(LINES[newLine.li]);
        spawnBurst('landmark', 24);
        tone([523, 659, 784, 1046, 1318], 0.2);
        speak('라인 지배! 통행료 두 배!');
        return true;
      }
      if (newColor) {
        showBanner('✨ 컬러 독점! 통행료 ×2', `${ctx.names[newColor.p]} · 컬러 그룹 완성!`, 'gold', './assets/tiles/badge_triple.png');
        flashTilesSeq(TILES.filter((t) => t.type === 'city' && t.grp === newColor.g).map((t) => t.id));
        spawnBurst('landmark', 18);
        tone([523, 659, 784, 1046], 0.18);
        speak('컬러 독점! 통행료 두 배!');
        return true;
      }
      return false;
    }

    function renderArrival(s, isNewEv, turnChanged, cashDiffs) {
      const myTurn = !s.over && s.turn === ctx.me;
      const aliveCnt = s.players.filter((u) => !u.bankrupt).length;
      elRd.textContent = `${s.round}턴 · 생존 ${aliveCnt}명`;
      elTurnBan.textContent = s.over ? `🏆 ${ctx.names[s.winner]} 승리!` : `${ctx.names[s.turn]}의 턴`;
      elLog.innerHTML = logWithFlags(s.log);

      // 캐릭터 선택 또는 긴급 대출(1회 한정) 모달 오버레이
      if (s.phase === 'pick') {
        const taken = new Set(s.players.map((x) => x.char).filter(Boolean));
        elPick.hidden = false;
        elPick.innerHTML = `<div class="wm-pick-box">
          <h2>✨ 3D 캐릭터를 선택하세요!</h2>
          <p>${myTurn ? '내 차례예요! 마음에 드는 능력의 3D 캐릭터를 골라 주세요.' : `${esc(ctx.names[s.turn])}이(가) 캐릭터를 고르는 중…`}</p>
          <div class="wm-cgrid">
            ${CHARS.map((c) => {
              const isTaken = taken.has(c.id);
              return `<button type="button" class="wm-ccard" style="--cc:${c.color}" data-ch="${c.id}" ${!myTurn || isTaken ? 'disabled' : ''}>
                <div class="wm-cfig"><img src="${CHAR_TOK[c.id]}" alt="${c.name}"></div>
                <b>${c.name}${isTaken ? ' (선택됨)' : ''}</b>
                <small>${c.title}</small>
                <span class="wm-cbadge">${c.badge}</span>
                <em>${c.desc}</em>
              </button>`;
            }).join('')}
          </div>
        </div>`;
        elPick.querySelectorAll('[data-ch]').forEach((b) => {
          b.onclick = () => {
            tone([523, 659, 784], 0.14);
            ctx.sound('good');
            ctx.send({ t: 'pick', char: b.dataset.ch });
          };
        });
      } else if ((s.phase === 'debt' || s.phase === 'loan') && myTurn) {
        const u = s.players[ctx.me];
        const { amt, loanAmt } = s.pending;
        const deficit = Math.max(0, amt - u.cash);
        const mine = TILES.filter((t) => s.owners[t.id] === ctx.me);
        elPick.hidden = false;
        elPick.innerHTML = `<div class="wm-pick-box loan-box">
          <h2>💸 자금 부족! (${deficit}만원 부족)</h2>
          <p>필요 금액 <b>${amt}만원</b> · 보유 현금 <b>${u.cash}만원</b><br>매각할 도시를 직접 선택하거나 1회 긴급 대출을 받을 수 있어요!</p>
          ${mine.length ? `<div class="wm-sell-grid">${mine.map((t) => {
            const lv = s.levels[t.id] || 0;
            const val = sellValue(s, t.id);
            return `<button type="button" class="wm-sell-btn" data-sell="${t.id}">
              <span>${flagHtml(t)} <b>${t.name}</b> <small>${BLDG_NAME[lv]}</small></span>
              <em>+${val}만</em>
            </button>`;
          }).join('')}</div>` : '<p style="color:#fca5a5;margin:6px 0">매각할 보유 도시가 없어요.</p>'}
          ${!u.loanUsed ? `<small class="wm-lnote">※ 1회 긴급 대출은 언제든 사용 가능하며, 최종 총자산 계산 시 대출금이 차감돼요.</small>` : '<small class="wm-lnote">※ 이미 긴급 대출(1회)을 사용했어요.</small>'}
          <div class="wm-rbtns" style="margin-top:12px">
            ${!u.loanUsed ? `<button type="button" class="wm-btn main" data-loan="1"><img class="wm-hic" src="./assets/extra/icon_loan.png" alt=""> 긴급 대출 (+${loanAmt}만)</button>` : ''}
            <button type="button" class="wm-btn sub" data-loan="0">💀 포기 (파산)</button>
          </div>
        </div>`;
        elPick.querySelectorAll('[data-sell]').forEach((b) => {
          b.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'sell', tid: +b.dataset.sell }); };
        });
        elPick.querySelectorAll('[data-loan]').forEach((b) => {
          b.onclick = () => {
            const accept = b.dataset.loan === '1';
            ctx.sound(accept ? 'good' : 'lose');
            ctx.send({ t: 'loan', accept });
          };
        });
      } else {
        elPick.hidden = true;
      }

      renderBoardTiles(s, myTurn, isNewEv);

      // 컬러 독점 / 라인 지배 달성 축하 연출
      const monoBannered = checkMonoCelebration(s);

      // MY TURN 음성 & 배너
      if (turnChanged && myTurn && s.phase === 'roll' && !monoBannered) {
        showBanner('✨ MY TURN! ✨', '주사위를 꾹 눌러 힘을 조절해 보세요!', 'gold');
        tone([523, 659, 784, 1046], 0.16);
        speak('마이 턴!');
      }

      // 이벤트 VFX & 음성
      if (isNewEv) {
        const fx = s.fx;
        if (s.over) {
          const isMeWin = ctx.me === s.winner;
          const winImg = !isMeWin
            ? './assets/extra/emblem_bankrupt.png'
            : (s.winReason?.includes('독점') ? './assets/extra/emblem_monopoly.png' : './assets/extra/emblem_victory.png');
          showBanner(`🏆 ${ctx.names[s.winner]} 승리!`, s.winReason, 'gold', winImg);
          spawnBurst('landmark', 22);
          tone([523, 659, 784, 1046, 1318], 0.22);
          speak(`${ctx.names[s.winner]} 승리!`);
        } else if (fx) {
          if (fx.type === 'double') {
            elBanner.className = 'wm-banner img-only';
            elBanner.innerHTML = `<img src="./assets/dice/double_badge.png" alt="DOUBLE!" style="width:190px;filter:drop-shadow(0 6px 14px #000a)"><span>(${fx.d1} · ${fx.d2}) 한 번 더 굴려요!</span>`;
            elBanner.hidden = false; ctx.later(1550, () => { elBanner.hidden = true; });
            spawnBurst('fire', 14); tone([660, 880, 1100]); speak('더블!');
          }
          else if (fx.type === 'buy' && !monoBannered) { showBanner(`🎉 ${fx.name} 구매!`, `${BLDG_NAME[fx.lv]} 완성!`, 'green'); spawnBurst('buy', 14); tone([587, 784, 987]); }
          else if (fx.type === 'build' && !monoBannered) { showBanner(`🏗️ ${fx.name} 건설!`, `${BLDG_NAME[fx.lv]} 완성!`, 'green'); spawnBurst('buy', 16); tone([523, 659, 880]); }
          else if (fx.type === 'landmark' && !monoBannered) { showBanner(`🗼 LANDMARK!!`, `${fx.name} 황금 랜드마크 건설!`, 'gold'); spawnBurst('landmark', 26); tone([523, 659, 784, 1046, 1318], 0.2); speak('랜드마크 건설!'); }
          else if (fx.type === 'takeover') { if (!monoBannered) { showBanner(`🔥 인수 성공!`, `${fx.name}을(를) 빼앗았어요!`, 'fire'); spawnBurst('fire', 18); tone([440, 554, 659, 880]); speak('인수 성공!'); } if (fx.from >= 0 && fx.to >= 0) ctx.later(60, () => animateMoneyTransfer(fx.from, fx.to, fx.amt)); }
          else if (fx.type === 'coin') { spawnBurst('coin', 10); if (fx.from >= 0 && fx.to >= 0) ctx.later(60, () => animateMoneyTransfer(fx.from, fx.to, fx.amt)); else tone([987, 1318], 0.1, 'sine', 0.12); }
          else if (fx.type === 'loan') { showBanner(`🏦 긴급 대출!`, `${ctx.names[fx.from]} 긴급 대출 사용! (+${fx.loanAmt}만)`, 'gold'); if (fx.from >= 0 && fx.to >= 0) ctx.later(80, () => animateMoneyTransfer(fx.from, fx.to, fx.amt)); }
          else if (fx.type === 'fest') { showBanner(`🏅 올림픽 개최!`, `${fx.name} 통행료 상승!`, 'pink'); spawnBurst('landmark', 18); speak('올림픽 개최!'); }
          else if (fx.type === 'travel') { showBanner(`✈️ 세계여행!`, '다음 턴 원하는 도시로 이동!', 'blue'); speak('세계여행!'); }
          else if (fx.type === 'chance_done' && !monoBannered) { showBanner(`🔑 찬스 발동!`, fx.note, 'gold'); spawnBurst('fire', 12); tone([659, 784, 987]); }
        }
      }

      // 하단 컨트롤 데크
      cancelAnimationFrame(gaugeRaf);
      if (s.phase === 'pick') {
        elDock.innerHTML = '';
      } else if (s.over) {
        const resImg = ctx.me !== s.winner
          ? './assets/extra/emblem_bankrupt.png'
          : (s.winReason?.includes('독점') ? './assets/extra/emblem_monopoly.png' : './assets/extra/emblem_victory.png');
        elDock.innerHTML = `<div class="wm-dock-card win wm-resbar"><img class="wm-res-emblem" src="${resImg}" alt=""><div><b>${esc(ctx.names[s.winner])}</b> 승리! · ${esc(s.winReason)}</div></div>`;
      } else if (!myTurn) {
        elDock.innerHTML = `<div class="wm-dock-card wait">⏳ <b>${esc(ctx.names[s.turn])}</b>의 차례를 지켜보는 중…</div>`;
      } else if (s.phase === 'roll') {
        const u = s.players[ctx.me];
        elDock.innerHTML = `<div class="wm-roll-box">
          <div class="wm-gauge" data-gauge>
            <div class="wm-gfill" data-gf></div>
            <div class="wm-gzones"><i>2~4</i><i>5~6</i><i>7</i><i>8~9</i><i>10~12</i></div>
            <div class="wm-gptr" data-gp></div>
          </div>
          <div class="wm-gtxt" data-gt>꾹 눌러 목표 눈 구간에 맞춰 던지세요!</div>
          <div class="wm-rbtns">
            <button type="button" class="wm-btn main wm-rollbtn" data-roll><img class="wm-droll-ic" src="./assets/dice/dice_roll.png" alt="">주사위 꾹 눌러 던지기!</button>
            ${u.jail > 0 && u.cash >= 20 ? '<button type="button" class="wm-btn sub" data-bail>💸 20만 탈출</button>' : ''}
            ${!u.loanUsed ? '<button type="button" class="wm-btn sub wm-loan-sm" data-anyloan><img class="wm-hic" src="./assets/extra/icon_loan.png" alt="">대출 +100만</button>' : ''}
          </div>
        </div>`;
        const btnR = elDock.querySelector('[data-roll]');
        const gf = elDock.querySelector('[data-gf]');
        const gp = elDock.querySelector('[data-gp]');
        const gt = elDock.querySelector('[data-gt]');
        const zNames = ['2~4', '5~6', '7', '8~9', '10~12'];
        let holding = false, gVal = 10, gDir = 1;
        const stepG = () => {
          if (!holding) return;
          gVal += gDir * 3.0;
          if (gVal >= 100) { gVal = 100; gDir = -1; }
          if (gVal <= 0) { gVal = 0; gDir = 1; }
          gf.style.width = gVal + '%';
          gp.style.left = gVal + '%';
          const zi = Math.min(4, Math.floor(gVal / 20));
          gt.textContent = `파워 ${Math.round(gVal)}% · 목표 구간 [${zNames[zi]}]`;
          gaugeRaf = requestAnimationFrame(stepG);
        };
        const fireRoll = () => {
          if (!holding) return;
          holding = false; cancelAnimationFrame(gaugeRaf);
          tone([320, 480, 640], 0.08, 'square', 0.09);
          ctx.sound('roll');
          ctx.send({ t: 'roll', power: Math.round(gVal) });
        };
        btnR.onpointerdown = () => { holding = true; gVal = 15; gDir = 1; stepG(); };
        btnR.onpointerup = fireRoll;
        btnR.onpointerleave = () => { if (holding) fireRoll(); };
        const bBail = elDock.querySelector('[data-bail]');
        if (bBail) bBail.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'bail' }); };
        const bAnyLoan = elDock.querySelector('[data-anyloan]');
        if (bAnyLoan) bAnyLoan.onclick = () => { ctx.sound('good'); ctx.send({ t: 'loan', accept: true }); };
      } else if (s.phase === 'build') {
        const u = s.players[ctx.me];
        const { tid, fromLv, maxLv, lmOnly } = s.pending;
        const t = TILES[tid];
        if (maxLv === 4 && (fromLv === 3 || lmOnly)) {
          const lmCost = totalBuildCost(t, fromLv, 4, u);
          elDock.innerHTML = `<div class="wm-dock-card act">
            <b class="wm-dtitle">${flagHtml(t)} ${t.name} 랜드마크 건설 (${lmCost}만원 · 인수 불가!)</b>
            <div class="wm-lmprev">
              <img class="wm-bcard-img lm" src="${bldgPng(4, s, ctx.me)}" alt="랜드마크">
              <span>황금 랜드마크 완성 시 상대방 인수 불가 + 최고 통행료!</span>
            </div>
            <div class="wm-rbtns">
              <button type="button" class="wm-btn main" data-go="4" ${u.cash < lmCost ? 'disabled' : ''}>🗼 랜드마크 건설! (${lmCost}만)</button>
              <button type="button" class="wm-btn sub" data-go="-9">보류</button>
            </div></div>`;
          elDock.querySelectorAll('[data-go]').forEach((b) => {
            b.onclick = () => { ctx.sound(+b.dataset.go === -9 ? 'tap' : 'good'); ctx.send({ t: 'build', toLv: +b.dataset.go }); };
          });
        } else {
          const items = [];
          if (fromLv < 0) items.push({ lv: 0, label: '땅 구매', req: true, cost: totalBuildCost(t, -1, 0, u) });
          for (let lv = Math.max(1, fromLv + 1); lv <= maxLv; lv++) {
            items.push({ lv, label: BLDG_NAME[lv], req: false, cost: totalBuildCost(t, fromLv, lv, u) });
          }
          elDock.innerHTML = `<div class="wm-dock-card act">
            <b class="wm-dtitle">${flagHtml(t)} ${t.name} — 건설할 항목을 체크하세요! (보유 ${u.cash}만)</b>
            <div class="wm-chkrow">
              ${items.map((it) => {
                const defOn = it.req || (it.lv === 1 && u.cash >= it.cost);
                const imgHtml = it.lv === 0 ? `<img class="wm-bcard-img" src="${flagPng(s, ctx.me)}" alt="땅 구매">` : `<img class="wm-bcard-img" src="${bldgPng(it.lv, s, ctx.me)}" alt="${it.label}">`;
                return `<label class="wm-chk ${u.cash < it.cost ? 'off' : ''} ${defOn ? 'on' : ''}">
                  ${imgHtml}
                  <div class="wm-chklb"><input type="checkbox" data-clv="${it.lv}" ${defOn ? 'checked' : ''} ${it.req || u.cash < it.cost ? 'disabled' : ''}><span>${it.label}</span></div>
                  <small>${it.cost}만</small>
                </label>`;
              }).join('')}
            </div>
            <div class="wm-rbtns">
              <button type="button" class="wm-btn main" data-ok>건설하기</button>
              <button type="button" class="wm-btn sub" data-no>패스</button>
            </div></div>`;
          const cbs = [...elDock.querySelectorAll('[data-clv]')];
          const btnOk = elDock.querySelector('[data-ok]');
          const syncChk = (changedLv) => {
            if (changedLv !== undefined) {
              const on = elDock.querySelector(`[data-clv="${changedLv}"]`).checked;
              cbs.forEach((cb) => {
                const v = +cb.dataset.clv;
                if (v === 0) return;
                if (on && v < changedLv && !cb.disabled) cb.checked = true;
                if (!on && v > changedLv) cb.checked = false;
              });
            }
            cbs.forEach((cb) => cb.closest('.wm-chk')?.classList.toggle('on', cb.checked));
            const maxSel = Math.max(fromLv, ...cbs.filter((c) => c.checked).map((c) => +c.dataset.clv));
            const tot = maxSel > fromLv ? totalBuildCost(t, fromLv, maxSel, u) : 0;
            btnOk.disabled = maxSel <= fromLv || u.cash < tot;
            btnOk.textContent = maxSel > fromLv ? `✨ 건설하기 (${tot}만)` : '항목 선택';
          };
          cbs.forEach((cb) => { cb.onchange = () => syncChk(+cb.dataset.clv); });
          syncChk();
          btnOk.onclick = () => {
            const maxSel = Math.max(fromLv, ...cbs.filter((c) => c.checked).map((c) => +c.dataset.clv));
            ctx.sound('good'); ctx.send({ t: 'build', toLv: maxSel });
          };
          elDock.querySelector('[data-no]').onclick = () => { ctx.sound('tap'); ctx.send({ t: 'build', toLv: -9 }); };
        }
      } else if (s.phase === 'takeover') {
        const t = TILES[s.pending.tid];
        const curLv = s.levels[t.id] || 0;
        const tkImg = curLv > 0 ? `<img class="wm-bcard-img" src="${bldgPng(curLv, s, ctx.me)}" alt="${t.name}">` : `<img class="wm-bcard-img" src="${flagPng(s, ctx.me)}" alt="${t.name}">`;
        elDock.innerHTML = `<div class="wm-dock-card act">
          <b class="wm-dtitle">🔥 ${flagHtml(t)} ${t.name} 인수하기! (${s.pending.cost}만원)</b>
          <div class="wm-lmprev">${tkImg}<span>인수 즉시 내 색상으로 전환되며, 3단계 도시는 바로 랜드마크 건설 가능!</span></div>
          <div class="wm-rbtns"><button type="button" class="wm-btn main" data-y>🔥 인수! (${s.pending.cost}만)</button><button type="button" class="wm-btn sub" data-n>포기</button></div>
        </div>`;
        elDock.querySelector('[data-y]').onclick = () => { ctx.sound('good'); ctx.send({ t: 'takeover', yes: true }); };
        elDock.querySelector('[data-n]').onclick = () => { ctx.sound('tap'); ctx.send({ t: 'takeover', yes: false }); };
      } else if (s.phase === 'chance_card') {
        const card = chanceOf(s.pending.cardId);
        elDock.innerHTML = `<div class="wm-dock-card chpop">
          <img class="wm-cardimg" src="${card.img}" alt="${card.title}">
          <div class="wm-chinfo">
            <b>🔑 ${card.title}</b>
            <p>${card.desc}</p>
            <button type="button" class="wm-btn main" data-cack>${card.target && s.pending.targets.length ? '🎯 대상 타일 선택하기' : '확인'}</button>
          </div>
        </div>`;
        elDock.querySelector('[data-cack]').onclick = () => { ctx.sound('tap'); ctx.send({ t: 'chance_ack' }); };
      } else if (s.phase === 'chance_target') {
        const card = chanceOf(s.pending.cardId);
        elDock.innerHTML = `<div class="wm-dock-card act">🎯 <b>[${card.title}]</b> 보드판에서 반짝이는 대상 도시를 직접 클릭하세요!</div>`;
      } else if (s.phase === 'travel') {
        elDock.innerHTML = `<div class="wm-dock-card act wm-resbar"><img class="wm-droll-ic" src="./assets/extra/icon_airplane.png" alt=""><div><b>세계여행!</b> 보드판에서 날아가고 싶은 칸을 클릭하세요!</div></div>`;
      } else if (s.phase === 'fest') {
        elDock.innerHTML = `<div class="wm-dock-card act wm-resbar"><img class="wm-droll-ic" src="./assets/extra/icon_olympic_torch.png" alt=""><div><b>올림픽 개최!</b> 보드판에서 반짝이는 내 도시를 클릭하세요!</div></div>`;
      }

      // 화면 4모서리 플레이어 HUD 카드 + 금액 변동 상승 페이드 텍스트
      elPlist.innerHTML = s.players.map((u, i) => {
        const nw = netWorth(s, i), ch = u.char ? charOf(u.char) : null;
        const cnt = TILES.filter((t) => s.owners[t.id] === i).length;
        const monos = countMonos(s, i);
        const diff = cashDiffs[i] || 0;
        return `<div class="wm-pcard wm-c${i} ${i === s.turn && !s.over ? 'on' : ''} ${u.bankrupt ? 'dead' : ''}" style="--pc:${playerColor(s, i)}">
          ${diff !== 0 ? `<span class="wm-cfx ${diff > 0 ? 'plus' : 'minus'}">${diff > 0 ? '+' : ''}${diff}만</span>` : ''}
          <div class="wm-ptop">
            <div class="wm-av"><img src="${playerTok(s, i)}" alt=""></div>
            <div class="wm-pnm"><b>${esc(ctx.names[i])}${i === ctx.me ? ' (나)' : ''}</b><small>${ch ? `${ch.name} · ${ch.badge}` : '선택 중…'}</small></div>
            <div class="wm-tags">
              ${u.loanUsed ? '<span class="wm-tag loan"><img class="wm-hic" src="./assets/extra/icon_loan.png" alt="">대출</span>' : ''}
              ${u.angel ? '<span class="wm-tag angel"><img class="wm-hic" src="./assets/extra/icon_angel_shield.png" alt="천사"></span>' : ''}
              ${u.jail > 0 ? `<span class="wm-tag jail">🌴${u.jail}</span>` : ''}
            </div>
          </div>
          <div class="wm-pstat"><span>현금 <b>${u.cash}만</b></span><span>총자산 <b>${nw}만</b></span></div>
          <div class="wm-psub">도시 ${cnt} · 독점 ${monos}/3${u.loanUsed ? ' · 대출 사용됨' : ''}</div>
        </div>`;
      }).join('');
    }

    return {
      draw(s) {
        S = s;
        const mySeq = ++seqToken;
        if (!visPos) visPos = s.players.map((u) => u.pos);
        const cashDiffs = prevCash ? s.players.map((u, i) => u.cash - prevCash[i]) : s.players.map(() => 0);
        prevCash = s.players.map((u) => u.cash);

        const didRoll = s.rollCount !== lastRollCount;
        if (didRoll) {
          lastRollCount = s.rollCount;
          spinDice3D(s.dice[0], s.dice[1], s.rollCount);
        }
        const isNewEv = s.ev !== lastEv;
        if (isNewEv) lastEv = s.ev;
        const turnChanged = !s.over && s.phase !== 'pick' && s.turn !== lastTurn;
        if (turnChanged) lastTurn = s.turn;

        const movers = s.players.map((u, i) => (!u.bankrupt && visPos[i] !== u.pos ? i : -1)).filter((i) => i >= 0);
        drawPawns(s);

        if (didRoll || movers.length > 0) {
          // 주사위 착지 → 한 칸씩 점프 이동 완료 → 220ms 딜레이 전까지 모든 팝업/도착 이벤트 차단
          cancelAnimationFrame(gaugeRaf);
          elPick.hidden = true;
          if (movers.length > 0) {
            const mi = movers[0];
            const dst = s.players[mi].pos;
            const stp = didRoll ? (s.dice[0] + s.dice[1]) : ((dst - visPos[mi] + TILES.length) % TILES.length);
            if (stp > 0) showDestPreview(dst, stp);
          }
          elDock.innerHTML = `<div class="wm-dock-card wait">🎲 ${didRoll ? `주사위 ${s.dice[0] + s.dice[1]}칸 이동 중…` : '이동 중…'}</div>`;
          (async () => {
            if (didRoll) {
              await wait(740);
              if (seqToken !== mySeq) return;
            }
            for (const i of movers) {
              await moveTokenStepByStep(i, s.players[i].pos, salaryOf(s.players[i]), mySeq, didRoll ? 155 : 52, !didRoll);
              if (seqToken !== mySeq) return;
            }
            clearDestPreview();
            await wait(220);
            if (seqToken !== mySeq) return;
            renderArrival(s, isNewEv, turnChanged, cashDiffs);
          })();
        } else {
          clearDestPreview();
          renderArrival(s, isNewEv, turnChanged, cashDiffs);
        }
      },
      dispose() {
        seqToken++;
        cancelAnimationFrame(gaugeRaf);
        try { typeof speechSynthesis !== 'undefined' && speechSynthesis.cancel(); } catch {}
      },
    };
  },
};

function worldMapSvg() {
  return `<svg class="wm-wmap" viewBox="0 0 360 240" aria-hidden="true">
    <defs>
      <radialGradient id="wmGlow" cx="50%" cy="48%" r="54%">
        <stop offset="0%" stop-color="#7dd3fc" stop-opacity=".42"/>
        <stop offset="65%" stop-color="#0284c7" stop-opacity=".16"/>
        <stop offset="100%" stop-color="#082f49" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="360" height="240" fill="url(#wmGlow)"/>
    <g stroke="rgba(186,230,253,0.18)" fill="none" stroke-width="0.9">
      <line x1="0" y1="60" x2="360" y2="60"/><line x1="0" y1="120" x2="360" y2="120"/><line x1="0" y1="180" x2="360" y2="180"/>
      <line x1="90" y1="0" x2="90" y2="240"/><line x1="180" y1="0" x2="180" y2="240"/><line x1="270" y1="0" x2="270" y2="240"/>
    </g>
    <g fill="rgba(224,242,254,0.22)" stroke="rgba(253,224,71,0.48)" stroke-width="1.35">
      <path d="M26 56 Q52 26 94 38 Q122 54 106 86 Q84 102 68 128 Q52 122 44 98 Q22 82 26 56 Z"/>
      <path d="M84 128 Q112 124 124 152 Q114 198 92 214 Q76 190 78 154 Z"/>
      <path d="M150 38 Q196 24 242 40 Q288 36 324 58 Q322 96 286 112 Q246 118 220 98 Q182 96 156 76 Z"/>
      <path d="M166 98 Q206 92 222 124 Q216 172 190 194 Q164 172 160 132 Z"/>
      <path d="M268 142 Q304 136 324 160 Q318 192 288 196 Q264 178 268 142 Z"/>
    </g>
    <g stroke="rgba(253,224,71,0.45)" fill="none" stroke-width="1.2">
      <circle cx="180" cy="120" r="98" stroke-dasharray="5 4"/>
      <circle cx="180" cy="120" r="64" stroke-opacity=".6"/>
      <path d="M74 72 Q180 18 286 78" stroke-dasharray="3 3" stroke-opacity=".75"/>
      <path d="M98 164 Q190 122 292 166" stroke-dasharray="3 3" stroke-opacity=".6"/>
    </g>
    <g fill="#fde047" opacity=".75">
      <circle cx="74" cy="72" r="2.8"/><circle cx="180" cy="68" r="2.8"/><circle cx="286" cy="78" r="3.2"/><circle cx="292" cy="166" r="2.6"/>
    </g>
  </svg>`;
}

const CSS = `
#app:has(.wm-root){max-width:none!important;width:100%!important}
#play:has(.wm-root){padding:6px 10px!important}
#play:has(.wm-root) .scorebar{display:none!important}
#play:has(.wm-root) .ghead{color:#f8fafc}
#dlg{color:#1E293B}
.wm-root,.wm-root *{box-sizing:border-box}
.wm-root{position:relative;flex:1;min-height:0;border-radius:16px;overflow:hidden;
  background:radial-gradient(circle at 50% 46%,rgba(56,189,248,.34) 0%,rgba(14,116,144,.42) 28%,rgba(22,78,99,.55) 54%,#0f291e 82%,#071510 100%),
    repeating-linear-gradient(45deg,rgba(255,255,255,.02) 0 18px,transparent 18px 36px);
  display:flex;flex-direction:column;border:3px solid #fde68a;box-shadow:0 10px 30px rgba(0,0,0,.55);
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:#fff}

.wm-topbar{position:relative;z-index:6;flex:none;width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 20px;
  background:linear-gradient(180deg,rgba(15,23,42,.8),transparent)}
.wm-pill{padding:4px 11px;border-radius:99px;background:linear-gradient(180deg,#fde047,#eab308);color:#1E293B;font-size:12px;font-weight:900;white-space:nowrap}
.wm-tbtns{display:flex;gap:6px;flex-shrink:0}
.wm-tbtn{padding:4px 9px;border-radius:8px;background:rgba(15,23,42,.82);border:1.5px solid #94a3b8;color:#f8fafc;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap}
.wm-tbtn.on{background:#f97316;border-color:#fde047;color:#fff}

.wm-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:0 0 112px}
.wm-iso-wrap{width:min(64vh,610px);aspect-ratio:1;transition:transform .45s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
.wm-iso-wrap.iso{transform:perspective(1200px) translateY(-14px) rotateX(42deg) rotateZ(-45deg) scale(0.89)}

.wm-board{position:relative;width:100%;height:100%;display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);gap:3px;
  padding:8px;border-radius:16px;background:linear-gradient(145deg,#d6cfc2,#a89f8d);
  box-shadow:0 16px 0 #57534e,0 24px 36px rgba(0,0,0,.65);border:3px solid #f5f5f4;transform-style:preserve-3d}

.wm-tile{position:relative;display:flex;flex-direction:column;justify-content:space-between;align-items:center;
  padding:6px 2px 3px;border-radius:8px;background:linear-gradient(180deg,#ffffff,#f1f5f9);color:#0f172a;border:1.5px solid #94a3b8;
  box-shadow:inset 0 2px 0 #fff,0 4px 0 #475569;cursor:default;overflow:visible;min-width:0;min-height:0;transform-style:preserve-3d}
.wm-tile.owned{border:3.5px solid var(--own);box-shadow:inset 0 0 0 1.5px var(--own),inset 0 0 14px color-mix(in srgb,var(--own) 22%,transparent),0 4px 0 #334155;
  background:linear-gradient(180deg,#ffffff,color-mix(in srgb,var(--own) 18%,#f8fafc))}
.wm-tile.dest-mark{border:3.5px solid #fde047!important;box-shadow:0 0 0 3px #f97316,0 0 24px 6px #fde047!important;z-index:8;animation:wmDestPulse .55s infinite alternate}
@keyframes wmDestPulse{from{transform:translateZ(4px) scale(1.03)}to{transform:translateZ(14px) scale(1.1)}}
.wm-dest-tag{position:absolute;top:-28px;left:50%;transform:translateX(-50%) translateZ(26px);z-index:22;white-space:nowrap;pointer-events:none;
  padding:3px 9px;border-radius:99px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#0f172a;font-size:11px;font-weight:900;
  border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.6)}
.wm-iso-wrap.iso .wm-dest-tag{transform:translateX(-50%) translateZ(30px) rotateZ(45deg) rotateX(-42deg)}
.wm-tile.mono-glow{border:3px solid var(--own);animation:wmMonoPulse 1.15s infinite alternate;z-index:3}
.wm-tile.mono-flash{animation:wmMonoFlash .85s ease-out!important;z-index:6}
@keyframes wmMonoPulse{from{box-shadow:0 0 0 2px var(--own),0 0 12px 2px var(--own),inset 0 0 14px color-mix(in srgb,var(--own) 40%,transparent)}
  to{box-shadow:0 0 0 3px #fde047,0 0 22px 6px var(--own),inset 0 0 20px color-mix(in srgb,var(--own) 55%,transparent)}}
@keyframes wmMonoFlash{0%{transform:scale(1);filter:brightness(1)}35%{transform:scale(1.14) translateZ(16px);filter:brightness(1.65)}100%{transform:scale(1);filter:brightness(1)}}
.wm-tile.start{background:linear-gradient(180deg,#fef08a,#facc15)}.wm-tile.island{background:linear-gradient(180deg,#fed7aa,#fb923c)}
.wm-tile.fest{background:linear-gradient(180deg,#fbcfe8,#f472b6)}.wm-tile.travel{background:linear-gradient(180deg,#bae6fd,#38bdf8)}
.wm-tile.chance{background:linear-gradient(180deg,#fef9c3,#fde047)}.wm-tile.tax{background:linear-gradient(180deg,#e2e8f0,#94a3b8)}
.wm-tile.pick{cursor:pointer;animation:wmPick .75s infinite alternate;z-index:4}
.wm-tile.warn{animation:wmWarn .65s infinite alternate}
@keyframes wmWarn{from{box-shadow:0 0 0 2px #ef4444}to{box-shadow:0 0 14px 4px #ef4444}}
.wm-ox{display:inline-block;margin-left:2px;padding:0 3px;border-radius:4px;background:#dc2626;color:#fef08a;font-size:8.5px;font-weight:900}
.wm-mbdg{display:inline-block;margin-left:2px;padding:1px 4px;border-radius:5px;font-size:8.5px;font-weight:900;line-height:1.1;border:1px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.45)}
.wm-mbdg.col{background:linear-gradient(180deg,#fde047,#eab308);color:#1e1b18}
.wm-mbdg.line{background:linear-gradient(180deg,#fb923c,#dc2626);color:#fff}
.wm-mbdg.x4{background:linear-gradient(180deg,#ef4444,#991b1b);color:#fef08a;font-size:9px;padding:1px 5px}
.wm-dtitle{display:flex!important;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}
.wm-dtitle .wm-flag,.wm-toast .wm-flag{width:18px;height:13px;vertical-align:-2px;display:inline-block}
.wm-chkrow{display:flex;gap:8px;justify-content:center;margin-bottom:10px}
.wm-chk{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 5px;border-radius:11px;background:#0f172a;border:2px solid #475569;
  cursor:pointer;font-size:11.5px;font-weight:800;filter:brightness(.74);transition:transform .16s,border-color .16s,box-shadow .16s,filter .16s}
.wm-chk.on{background:linear-gradient(180deg,#1e293b,#0f172a);border-color:#fde047;filter:brightness(1.04);
  box-shadow:0 0 14px rgba(253,224,71,.5),inset 0 0 12px rgba(253,224,71,.18)}
.wm-chk.on .wm-bcard-img{transform:scale(1.08)}
.wm-chk.off{opacity:.35;cursor:default;border-color:#334155;filter:grayscale(.7)}
.wm-bcard-img{width:58px;height:58px;object-fit:contain;transition:transform .16s;filter:drop-shadow(0 4px 5px rgba(0,0,0,.6))}
.wm-bcard-img.lm{width:64px;height:64px;filter:drop-shadow(0 0 10px #fde047) drop-shadow(0 5px 5px #000)}
.wm-chklb{display:flex;align-items:center;gap:4px}
.wm-chk small{color:#fde047;font-size:11px;font-weight:900}
.wm-lmprev{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 10px;margin-bottom:8px;border-radius:10px;
  background:rgba(30,41,59,.8);border:1.5px solid rgba(253,224,71,.55);font-size:12px;color:#fef08a;text-align:left}
.wm-tile.pop-tile{animation:wmTilePop .45s ease-out}
@keyframes wmPick{from{transform:translateY(0);box-shadow:0 0 0 3px #f97316}to{transform:translateY(-6px);box-shadow:0 0 18px 4px #fde047}}
@keyframes wmTilePop{0%{transform:scale(1)}45%{transform:scale(1.16) translateY(-8px)}100%{transform:scale(1)}}

.wm-bar{position:absolute;top:0;left:0;right:0;height:8px;border-radius:6px 6px 0 0}
.wm-tname{margin-top:6px;display:flex;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:900;color:#0f172a;line-height:1.1;max-width:100%;text-shadow:0 1px 0 rgba(255,255,255,.95)}
.wm-tname b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.3px}
.wm-flag{width:15px;height:11px;object-fit:cover;border-radius:2px;border:1px solid rgba(0,0,0,.3);flex:none}
.wm-tinfo{font-size:10.5px;font-weight:900;color:#0f172a;background:rgba(255,255,255,.84);padding:1px 5px;border-radius:6px;box-shadow:0 1px 2px rgba(0,0,0,.15);line-height:1.15}
.wm-spimg{width:34px;height:34px;object-fit:contain;margin-top:2px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.wm-tbldg{position:absolute;top:-54%;left:50%;transform:translate(-50%,-50%) translateZ(20px);pointer-events:none;z-index:10;transform-style:preserve-3d}
.wm-tile.side-0 .wm-tbldg{left:-56%;top:50%}
.wm-tile.side-1 .wm-tbldg{top:-62%;left:50%}
.wm-tile.side-2 .wm-tbldg{left:156%;top:50%}
.wm-tile.side-3 .wm-tbldg{top:158%;left:50%}
.wm-iso-wrap.iso .wm-tbldg{transform:translate(-50%,-50%) translateZ(24px) rotateZ(45deg) rotateX(-42deg)}
.wm-bimg{width:44px;height:44px;object-fit:contain;display:block;filter:drop-shadow(0 5px 4px rgba(0,0,0,.65))}
.wm-b3d.lm .wm-bimg{width:58px;height:58px;filter:drop-shadow(0 0 10px #fde047) drop-shadow(0 6px 5px #000)}
.wm-fimg{width:34px;height:34px;object-fit:contain;display:block;filter:drop-shadow(0 4px 4px rgba(0,0,0,.65))}
.wm-fimg.mini{width:24px;height:24px;position:absolute;right:-8px;top:-6px}
.wm-tpair{position:relative}
.wm-tspot{width:46px;height:46px;object-fit:contain;display:block;filter:drop-shadow(0 5px 5px rgba(0,0,0,.65))}
.wm-oic{width:12px;height:12px;object-fit:contain;vertical-align:-2px;margin-right:1px}
.wm-hic{width:14px;height:14px;object-fit:contain;vertical-align:-2px}
.wm-tag.angel{background:rgba(255,255,255,.16);border:1px solid #fde047;padding:1px 3px}
.wm-tag.loan{display:inline-flex;align-items:center;gap:2px}
.wm-fly-img{width:32px;height:32px;object-fit:contain;display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6))}
.wm-plane{position:absolute;top:-22px;left:50%;width:44px;height:44px;transform:translateX(-50%);object-fit:contain;z-index:3;filter:drop-shadow(0 4px 6px rgba(0,0,0,.65))}
.wm-resbar{display:flex;align-items:center;justify-content:center;gap:10px;text-align:left}
.wm-res-emblem{width:40px;height:40px;object-fit:contain;flex:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45))}
.wm-gauge{position:relative;height:22px;border-radius:99px;background:url('./assets/dice/gauge_bar.png') center/100% 100% no-repeat,#0f172a;
  border:2px solid #fde047;box-shadow:inset 0 2px 6px rgba(0,0,0,.65),0 0 8px rgba(253,224,71,.3);overflow:hidden;margin-bottom:3px}
.wm-gfill{position:absolute;left:0;top:0;bottom:0;width:0%;background:linear-gradient(90deg,#22c55e 0%,#eab308 50%,#ef4444 100%);opacity:.85}
.wm-gzones{position:relative;z-index:2;height:100%;display:grid;grid-template-columns:repeat(5,1fr)}
.wm-gzones i{font-style:normal;font-size:9.5px;font-weight:900;color:#fff;display:grid;place-items:center;border-right:1.5px solid rgba(255,255,255,.35);text-shadow:0 1px 2px #000}
.wm-gzones i:last-child{border-right:0}
.wm-gptr{position:absolute;top:-1px;bottom:-1px;left:0%;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 10px 2px #fde047;z-index:3}
.wm-gtxt{font-size:10.5px;font-weight:800;color:#fde68a;margin-bottom:4px;line-height:1.1}
.wm-rollbtn{display:flex;align-items:center;justify-content:center;gap:6px}
.wm-droll-ic{width:22px;height:22px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
.wm-bdg-img{width:76px;height:76px;object-fit:contain;display:block;margin:0 auto 4px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))}
.wm-dieimg{width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}
.wm-dieimg.toss{animation:wmDiceToss .65s cubic-bezier(.22,.85,.32,1)}
.wm-banner.img-only{background:transparent;border:0;box-shadow:none;padding:0}
.wm-banner.img-only span{margin-top:4px;padding:3px 12px;border-radius:99px;background:rgba(15,23,42,.85);color:#fde047}
.wm-dock{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:14;width:min(410px,calc(100% - 468px));min-width:290px}
.wm-dock-card.win{background:linear-gradient(180deg,#fef08a,#fde047);color:#1E293B;border-color:#f59e0b;font-weight:900}
.wm-dock-card.win b{color:#1E293B;display:inline;margin:0}
.wm-dock-card.chpop{display:flex;align-items:center;gap:12px;text-align:left}
.wm-cardimg{width:76px;height:104px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 10px #000a)}
.wm-chinfo{flex:1;min-width:0}
.wm-chinfo p{margin:0 0 8px;font-size:12px;color:#e2e8f0;line-height:1.35}
.wm-c0{top:52px;left:20px}.wm-c1{top:52px;right:20px}.wm-c2{bottom:14px;left:20px}.wm-c3{bottom:14px;right:20px}
.wm-b3d{display:inline-block;filter:drop-shadow(0 3px 2px rgba(0,0,0,.6));animation:wmPop .35s cubic-bezier(.2,1.6,.4,1)}
.wm-b3d.lm{filter:drop-shadow(0 0 10px #fde047) drop-shadow(0 5px 4px #000)}
.wm-b3d.drop-b{animation:wmBldgDrop .46s cubic-bezier(.22,1.35,.36,1)}
.wm-b3d.drop{animation:wmLmDrop .55s cubic-bezier(.22,1.25,.36,1)}
@keyframes wmPop{from{transform:scale(0) translateY(-16px)}to{transform:scale(1) translateY(0)}}
@keyframes wmBldgDrop{0%{opacity:0;transform:translateY(-54px) scale(1.25)}72%{opacity:1;transform:translateY(3px) scale(.94)}100%{transform:translateY(0) scale(1)}}
@keyframes wmLmDrop{0%{opacity:0;transform:translateY(-90px) scale(1.6)}70%{opacity:1;transform:translateY(4px) scale(.92)}100%{transform:translateY(0) scale(1)}}

/* 말 2배 확대 + 발광 원형 받침대 + 포물선 퐁퐁 점프 + 착지 파동 */
.wm-tpawns{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:12;transform-style:preserve-3d}
.wm-fig{width:68px;height:78px;margin:-34px -18px 0;position:relative;transform-origin:50% 88%;transition:transform .2s}
.wm-iso-wrap.iso .wm-fig{transform:rotateZ(45deg) rotateX(-44deg) translateY(-18px)}
.wm-fig img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 5px rgba(0,0,0,.7))}
.wm-fig::before{content:"";position:absolute;left:50%;bottom:0;width:38px;height:14px;transform:translateX(-50%);border-radius:50%;
  background:rgba(0,0,0,.45);filter:blur(2px);z-index:-2;transition:transform .16s}
.wm-fig::after{content:"";position:absolute;left:50%;bottom:2px;width:34px;height:12px;transform:translateX(-50%);border-radius:50%;
  background:var(--pc);border:2.5px solid #fff;box-shadow:0 0 12px 3px var(--pc);z-index:-1}
.wm-fig.cur img{animation:wmFigHop .55s infinite alternate;filter:drop-shadow(0 0 10px #fde047) drop-shadow(0 7px 6px #000)}
.wm-fig.hop img{animation:wmStepJump .165s ease-out}
.wm-fig.hop::before{animation:wmShad .165s ease-out}
@keyframes wmFigHop{from{transform:translateY(0)}to{transform:translateY(-11px) scale(1.06)}}
@keyframes wmStepJump{0%{transform:translateY(0) scale(1)}50%{transform:translateY(-36px) scale(1.14)}100%{transform:translateY(0) scale(1)}}
@keyframes wmShad{0%,100%{transform:translateX(-50%) scale(1);opacity:.45}50%{transform:translateX(-50%) scale(.55);opacity:.2}}
.wm-rip{position:absolute;left:50%;top:50%;width:16px;height:16px;border-radius:50%;border:3px solid var(--rc);
  transform:translate(-50%,-50%);pointer-events:none;z-index:6;animation:wmRip .42s ease-out forwards}
@keyframes wmRip{from{width:14px;height:14px;opacity:1}to{width:68px;height:68px;opacity:0}}

.wm-sal{position:absolute;top:-26px;left:50%;transform:translateX(-50%);z-index:20;white-space:nowrap;pointer-events:none;
  padding:2px 8px;border-radius:99px;background:#16a34a;color:#fef08a;font-size:12px;font-weight:900;border:1.5px solid #fff;
  animation:wmCashPop 1s ease-out forwards}
.wm-cfx{position:absolute;top:-14px;right:8px;z-index:20;pointer-events:none;font-size:15px;font-weight:900;text-shadow:0 2px 4px #000;
  animation:wmCashPop 1.15s ease-out forwards}
.wm-cfx.plus{color:#4ade80}.wm-cfx.minus{color:#f87171}.wm-cfx.gold{color:#fde047;font-size:17px}
.wm-fly{position:absolute;left:0;top:0;font-size:24px;pointer-events:none;z-index:26;filter:drop-shadow(0 3px 5px rgba(0,0,0,.65))}
.wm-pcard.bump{animation:wmBump .36s cubic-bezier(.2,1.5,.4,1)}
@keyframes wmBump{0%{transform:scale(1)}45%{transform:scale(1.1)}100%{transform:scale(1)}}
.wm-tag.loan{background:#f59e0b;color:#1E293B;font-size:9px;padding:1px 5px;white-space:nowrap}
.wm-pick-box.loan-box{width:min(460px,96%)}
.wm-sell-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;max-height:175px;overflow-y:auto;margin:10px 0 6px;padding:2px}
.wm-sell-btn{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;border-radius:9px;
  background:#1e293b;border:1.5px solid #fde047;color:#fff;font-size:12px;cursor:pointer;transition:transform .12s,background .12s}
.wm-sell-btn:hover{background:#334155;transform:translateY(-2px)}
.wm-sell-btn span{display:flex;align-items:center;gap:4px;min-width:0}
.wm-sell-btn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wm-sell-btn small{color:#94a3b8;font-size:10px}
.wm-sell-btn em{font-style:normal;color:#4ade80;font-weight:900;white-space:nowrap}
.wm-loan-sm{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px;padding:7px 10px;font-size:12px;background:#fef08a;color:#0f172a}
.wm-lnote{display:block;font-size:11.5px;color:#fde68a;margin-top:6px}
@keyframes wmCashPop{0%{opacity:0;transform:translateY(6px) scale(.8)}18%{opacity:1;transform:translateY(-4px) scale(1.15)}100%{opacity:0;transform:translateY(-36px) scale(.95)}}

/* 중앙 영역: 세계지도 워터마크 + 입체 골드 프레임 + 턴 배너 · 3D 아이소메트릭 주사위 트레이 · 이벤트 토스트 */
.wm-pond-hole{position:relative;grid-row:2/9;grid-column:2/9;border-radius:14px;border:6px solid #d4af37;
  box-shadow:inset 0 0 0 3px #fef08a99,inset 0 0 0 6px #78350f99,inset 0 16px 34px rgba(0,0,0,.6),0 0 24px rgba(253,224,71,.22);
  background:#082f49;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;pointer-events:none;overflow:hidden;transform-style:preserve-3d}
.wm-cmap{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;filter:brightness(.82) contrast(1.06);transform:none!important}
.wm-pond-hole::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(15,23,42,.38) 0%,rgba(15,23,42,.12) 60%,rgba(15,23,42,.34) 100%);pointer-events:none;z-index:1}
.wm-iso-wrap.iso .wm-pond-hole>*:not(.wm-cmap){transform:rotateZ(45deg)}
.wm-dwrap{position:relative;display:flex;flex-direction:column;align-items:center;padding-bottom:10px}
.wm-dwrap.toss .wm-dscene{animation:wmDiceToss .78s cubic-bezier(.22,.85,.32,1)}
.wm-dwrap.toss .wm-dshad{animation:wmDiceShad .78s cubic-bezier(.22,.85,.32,1)}
@keyframes wmDiceToss{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-48px) scale(1.22)}70%{transform:translateY(4px) scale(.95)}86%{transform:translateY(-10px) scale(1.04)}100%{transform:translateY(0) scale(1)}}
@keyframes wmDiceShad{0%,100%{transform:scale(1);opacity:.55}35%{transform:scale(.5);opacity:.2}70%{transform:scale(1.08);opacity:.6}}
.wm-turn-ban{padding:5px 18px;margin-bottom:6px;border-radius:99px;background:linear-gradient(180deg,#fde047,#f59e0b);color:#1e1b18;font-size:15px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,.45);z-index:2}
.wm-dice-tray{padding:18px 28px 10px;border-radius:18px;background:radial-gradient(circle,rgba(15,23,42,.62),rgba(15,23,42,.38));
  border:2px solid rgba(253,224,71,.65);box-shadow:inset 0 4px 14px rgba(0,0,0,.55),0 6px 18px rgba(0,0,0,.35);z-index:2}
.wm-toast{max-width:88%;padding:7px 15px;border-radius:11px;background:rgba(15,23,42,.92);border:1.5px solid rgba(253,224,71,.55);color:#fff;font-size:13px;font-weight:800;text-align:center;text-shadow:0 1px 2px #000;z-index:2}

.wm-dice3d{display:flex;gap:30px;align-items:center}
.wm-dscene{width:62px;height:62px;perspective:420px}
.wm-dtilter{width:100%;height:100%;transform-style:preserve-3d;transform:rotateX(-30deg) rotateY(-32deg)}
.wm-cube{width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform .76s cubic-bezier(.18,.88,.25,1.06)}
.wm-dshad{width:54px;height:16px;margin-top:8px;border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.62) 0%,rgba(0,0,0,0) 72%);filter:blur(2px)}
.wm-f{position:absolute;inset:0;border-radius:11px;background:linear-gradient(145deg,#ffffff 0%,#f1f5f9 55%,#cbd5e1 100%);
  border:2px solid #94a3b8;box-shadow:inset 2px 2px 5px rgba(255,255,255,.95),inset -3px -3px 8px rgba(15,23,42,.26);
  display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:8px;gap:3px}
.wm-f i{border-radius:50%;background:transparent}
.wm-f i.on{background:radial-gradient(circle at 35% 35%,#334155,#0f172a);box-shadow:inset 0 2px 3px #000,0 1px 0 rgba(255,255,255,.7)}
.wm-f i.on.red{background:radial-gradient(circle at 35% 35%,#ef4444,#991b1b)}
.wm-f.f1{transform:rotateY(0deg) translateZ(31px)}
.wm-f.f2{transform:rotateY(90deg) translateZ(31px)}
.wm-f.f3{transform:rotateX(90deg) translateZ(31px)}
.wm-f.f4{transform:rotateX(-90deg) translateZ(31px)}
.wm-f.f5{transform:rotateY(-90deg) translateZ(31px)}
.wm-f.f6{transform:rotateY(180deg) translateZ(31px)}

/* 캐릭터 선택 오버레이 */
.wm-pick-ov{position:absolute;inset:0;z-index:25;background:rgba(10,14,24,.84);backdrop-filter:blur(5px);display:grid;place-items:center;padding:16px}
.wm-pick-box{width:min(760px,100%);background:rgba(20,27,45,.96);border:2.5px solid #fde047;border-radius:18px;padding:18px;text-align:center;box-shadow:0 16px 40px #000a}
.wm-pick-box h2{margin:0 0 4px;font-size:21px;color:#fde047}
.wm-pick-box p{margin:0 0 14px;font-size:13px;color:#cbd5e1}
.wm-cgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.wm-ccard{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 8px;border-radius:14px;background:#1e293b;
  border:2px solid var(--cc);color:#fff;cursor:pointer;transition:transform .14s,box-shadow .14s}
.wm-ccard:hover:not(:disabled){transform:translateY(-6px);box-shadow:0 8px 20px rgba(0,0,0,.5),0 0 0 2px #fde047}
.wm-ccard:disabled{opacity:.5;cursor:default}
.wm-cfig{width:92px;height:104px;display:grid;place-items:center}
.wm-cfig img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.6))}
.wm-ccard b{font-size:15px;color:#fff}
.wm-ccard small{font-size:11px;color:#94a3b8}
.wm-cbadge{padding:2px 8px;border-radius:99px;background:var(--cc);color:#0f172a;font-size:11px;font-weight:900}
.wm-ccard em{font-style:normal;font-size:11px;color:#cbd5e1;line-height:1.35}

/* 배너 & 파티클 */
.wm-banner{position:absolute;top:40%;left:50%;transform:translate(-50%,-50%);z-index:22;pointer-events:none;
  padding:14px 36px;border-radius:18px;text-align:center;border:3px solid #fff;box-shadow:0 12px 32px rgba(0,0,0,.65);
  animation:wmBan .32s cubic-bezier(.2,1.4,.4,1)}
.wm-banner.gold{background:linear-gradient(135deg,#f59e0b,#eab308,#fbbf24);color:#1e1b18}
.wm-banner.fire{background:linear-gradient(135deg,#dc2626,#f97316);color:#fff}
.wm-banner.green{background:linear-gradient(135deg,#059669,#10b981);color:#fff}
.wm-banner.pink{background:linear-gradient(135deg,#db2777,#ec4899);color:#fff}
.wm-banner.blue{background:linear-gradient(135deg,#2563eb,#06b6d4);color:#fff}
.wm-banner strong{display:block;font-size:26px;font-weight:900;letter-spacing:1px;text-shadow:0 2px 6px rgba(0,0,0,.3)}
.wm-banner span{display:block;font-size:13px;font-weight:800;margin-top:2px}
@keyframes wmBan{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}

.wm-vfx{position:absolute;inset:0;pointer-events:none;z-index:18;overflow:hidden}
.wm-pt{position:absolute;left:50%;top:48%;font-size:26px;animation:wmPt .9s ease-out forwards}
@keyframes wmPt{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}100%{opacity:0;transform:translate(calc(-50% + var(--tx)),calc(-50% + var(--ty))) scale(1.3)}}

/* 하단 컨트롤 & 멀티 건설 선택 */
.wm-roll-box,.wm-dock-card{background:rgba(15,23,42,.92);border:2px solid #fde047;border-radius:13px;padding:6px 10px;
  backdrop-filter:blur(6px);box-shadow:0 8px 20px rgba(0,0,0,.55);text-align:center}
.wm-dock-card b{display:block;font-size:13px;color:#fde047;margin-bottom:5px}
.wm-dock-card.wait{color:#cbd5e1;font-size:12.5px;border-color:#64748b}
.wm-rbtns{display:flex;gap:8px;justify-content:center}
.wm-btn{flex:1;padding:7px 12px;border-radius:10px;font-size:13px;font-weight:900;cursor:pointer;border:2px solid #0f172a;box-shadow:0 3px 0 #0f172a}
.wm-btn.main{background:linear-gradient(180deg,#fb923c,#ea580c);color:#fff}
.wm-btn.sub{background:#e2e8f0;color:#0f172a}
.wm-btn:active{transform:translateY(2px);box-shadow:0 2px 0 #0f172a}

.wm-bgrid{display:flex;gap:6px;justify-content:center}
.wm-bopt{flex:1;padding:7px 4px;border-radius:10px;border:2px solid #fde047;background:#1e293b;color:#fff;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;gap:2px}
.wm-bopt.lm{background:linear-gradient(180deg,#f59e0b,#b45309);border-color:#fff}
.wm-bopt.pass{background:#334155;border-color:#64748b}
.wm-bopt i{font-style:normal;font-size:18px;line-height:1.1}
.wm-bopt b{margin:0;font-size:11.5px;color:#fff}
.wm-bopt small{font-size:10.5px;color:#fde047;font-weight:800}
.wm-bopt:disabled{opacity:.35;cursor:default}

/* 화면 4모서리 플레이어 HUD 카드 */
.wm-corners{position:absolute;inset:0;pointer-events:none;z-index:10}
.wm-pcard{position:absolute;width:214px;max-width:calc(50% - 26px);box-sizing:border-box;padding:8px 11px;border-radius:12px;background:rgba(15,23,42,.9);border:2px solid #475569;border-left:5px solid var(--pc);
  backdrop-filter:blur(5px);box-shadow:0 4px 12px rgba(0,0,0,.45);transition:box-shadow .2s,border-color .2s}
.wm-pcard.on{border-color:#fde047;background:rgba(30,58,138,.95);box-shadow:0 0 18px 2px rgba(253,224,71,.75),inset 0 0 10px rgba(253,224,71,.25)}
.wm-pcard.dead{opacity:.5;filter:grayscale(1)}
.wm-ptop{display:flex;align-items:center;gap:7px;margin-bottom:5px;min-width:0}
.wm-tags{display:flex;align-items:center;gap:3px;flex:none}
.wm-av{width:38px;height:38px;border-radius:50%;overflow:hidden;flex:none;
  background:radial-gradient(circle at 50% 35%,#f8fafc,color-mix(in srgb,var(--pc) 55%,#0f172a));
  border:2.5px solid var(--pc);box-shadow:0 0 0 1.5px #fff}
.wm-av img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;transform:scale(1.18);display:block}
.wm-pnm{min-width:0;flex:1}
.wm-pnm b{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wm-pnm small{display:block;font-size:10px;color:#93c5fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wm-tag{padding:1px 5px;border-radius:99px;background:#38bdf8;color:#0f172a;font-size:10px;font-weight:900}
.wm-tag.jail{background:#fb923c}
.wm-pstat{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:#e2e8f0;white-space:nowrap}
.wm-pstat b{color:#fde047}
.wm-psub{font-size:10.5px;color:#94a3b8;margin-top:3px}

@media(max-width:960px){.wm-dock{width:min(400px,92%);min-width:0}}
@media(max-width:860px){.wm-pcard{width:168px;padding:7px 9px}.wm-cgrid{grid-template-columns:repeat(2,1fr)}.wm-iso-wrap{width:min(56vh,430px)}}
`;
