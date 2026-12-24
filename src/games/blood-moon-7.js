// 프로젝트 데구리: 좀비 서바이벌 (좀보이드 스타일 2~4인 실시간 협동 생존 게임)
// AI로 생성한 탑다운 스프라이트(생존자·좀비·차량·키아트) + 2.5D 지형 텍스처·동적 손전등 조명·빗줄기·핏자국과 함께
// 파밍·음식·가방(무게/과적)·가구 옮기기·싱크대/강가 씻기 & 무기 씻기·무기 수리·무들(Moodles)을 구현했어요.
// 규칙은 화면과 상관없는 순수 함수로 써요 (docs/게임-만들기.md 6번).

const MAP_W = 22, MAP_H = 16;
const NEED_PARTS = 3;
const PCOLORS = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821'];

// 지형: '.' 잔디, 'R' 아스팔트 도로, 'W' 강물, '#' 건물벽, 'D' 문, 'F' 목재바닥(안전가옥/철물), 'T' 타일바닥(마트/병원), 'C' 콘크리트(경찰서), 'E' 헬기장
const MAP = [
  '......................',
  '.#####..RR..E..#####..',
  '.#TTT#..RR.....#CCC#..',
  '.#TTTD..RR.....DCCC#..',
  '.#####..RR.....#####..',
  '........RR............',
  'RRRRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRRRR',
  '.......#######........',
  '.......#FFFFF#........',
  '.#####.#FFFFF#.#####..',
  '.#TTTD.DFFFFFD.DFFF#..',
  '.#TTT#.#######.#FFF#..',
  '.#####.........#####..',
  '......WWWWWWWWWW......',
  '.....WWWWWWWWWWWW.....',
];

const ITEM_DB = {
  pan:       { id: 'pan',       name: '프라이팬',     icon: '🍳', type: 'weapon', w: 1.5, dmg: 2, range: 1.9, dur: 14 },
  knife:     { id: 'knife',     name: '식칼',         icon: '🔪', type: 'weapon', w: 0.8, dmg: 2, range: 1.7, dur: 12 },
  bat:       { id: 'bat',       name: '야구방망이',   icon: '🏏', type: 'weapon', w: 2.0, dmg: 3, range: 2.2, dur: 18 },
  axe:       { id: 'axe',       name: '소방도끼',     icon: '🪓', type: 'weapon', w: 3.0, dmg: 5, range: 2.3, dur: 22 },
  pistol:    { id: 'pistol',    name: '권총',         icon: '🔫', type: 'weapon', w: 1.5, dmg: 4, range: 5.8, dur: 20, gun: true },
  shotgun:   { id: 'shotgun',   name: '산탄총',       icon: '💥', type: 'weapon', w: 3.2, dmg: 6, range: 4.4, dur: 14, gun: true },
  schoolbag: { id: 'schoolbag', name: '학교 가방',    icon: '🎒', type: 'bag',    w: 0.5, cap: 16 },
  hikingbag: { id: 'hikingbag', name: '등산 배낭',    icon: '🧳', type: 'bag',    w: 0.8, cap: 22 },
  milbag:    { id: 'milbag',    name: '군용 배낭',    icon: '🎖️', type: 'bag',    w: 1.0, cap: 28 },
  apple:     { id: 'apple',     name: '신선한 사과',  icon: '🍎', type: 'food',   w: 0.4, hun: 28, thi: 12, hp: 5 },
  steak:     { id: 'steak',     name: '구운 스테이크', icon: '🥩', type: 'food',  w: 0.8, hun: 58, thi: 0,  hp: 16 },
  can:       { id: 'can',       name: '통조림',       icon: '🥫', type: 'food',   w: 0.9, hun: 42, thi: 5,  hp: 8 },
  water:     { id: 'water',     name: '생수병',       icon: '💧', type: 'drink',  w: 0.7, thi: 55 },
  bandage:   { id: 'bandage',   name: '붕대',         icon: '🩹', type: 'med',    w: 0.3, hp: 38 },
  soap:      { id: 'soap',      name: '비누',         icon: '🧼', type: 'soap',   w: 0.2 },
  tape:      { id: 'tape',      name: '덕트테이프',   icon: '🧻', type: 'repair', w: 0.4 },
  hammer:    { id: 'hammer',    name: '망치',         icon: '🔨', type: 'tool',   w: 1.2 },
  wood:      { id: 'wood',      name: '목재 판자',    icon: '🪵', type: 'wood',   w: 2.0 },
  vest:      { id: 'vest',      name: '방탄조끼',     icon: '🦺', type: 'vest',   w: 2.2 },
  part:      { id: 'part',      name: '라디오 부품',  icon: '📡', type: 'part',   w: 1.0 },
};

const FURN_DB = {
  sink:      { id: 'sink',      name: '싱크대',     icon: '🚰', wash: true,  w: 3.0 },
  fridge:    { id: 'fridge',    name: '냉장고',     icon: '🧊', loot: true,  w: 4.0 },
  bed:       { id: 'bed',       name: '침대',       icon: '🛏️', sleep: true, w: 3.5 },
  shelf:     { id: 'shelf',     name: '진열대',     icon: '🗄️', loot: true,  w: 2.5 },
  locker:    { id: 'locker',    name: '무기함',     icon: '🔐', loot: true,  w: 3.5 },
  medbox:    { id: 'medbox',    name: '구급함',     icon: '🏥', loot: true,  w: 1.5 },
  crate:     { id: 'crate',     name: '나무상자',   icon: '📦', loot: true,  w: 2.0 },
  car:       { id: 'car',       name: '버려진 차량', icon: '🚗', loot: true, fixed: true, w: 99 },
  barricade: { id: 'barricade', name: '바리케이드', icon: '🪵', block: true, w: 2.0 },
};

const tileAt = (x, y) => (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H ? MAP[y][x] : '#');
const copy = (x) => JSON.parse(JSON.stringify(x));
const dist2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function nextRand(s) {
  s.seed = (Math.imul(s.seed | 0, 1664525) + 1013904223) >>> 0;
  return (s.seed >>> 8) / 16777216;
}
function randInt(s, n) { return Math.floor(nextRand(s) * n); }

function calcWeight(u) {
  let sum = 0;
  for (const id of u.items) sum += (ITEM_DB[id]?.w || 0.5);
  if (u.carryingFurn) sum += (FURN_DB[u.carryingFurn]?.w || 2.0);
  return Math.round(sum * 10) / 10;
}
function maxWeightOf(u) { return u.bag ? (ITEM_DB[u.bag]?.cap || 10) : 10; }

function isSolid(s, gx, gy) {
  const ch = tileAt(gx, gy);
  if (ch === '#' || ch === 'W') return true;
  if (ch === 'D' && !s.openDoors.includes(`${gx},${gy}`)) return true;
  if (s.furns.some((f) => (f.kind === 'barricade' || f.kind === 'car') && f.x === gx && f.y === gy)) return true;
  return false;
}
function nearWater(s, x, y) {
  const gx = Math.round(x), gy = Math.round(y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tileAt(gx + dx, gy + dy) === 'W') return true;
  return s.furns.some((f) => f.kind === 'sink' && dist2(x, y, f.x, f.y) <= 2.2);
}
function nearBed(s, x, y) {
  return s.furns.some((f) => f.kind === 'bed' && dist2(x, y, f.x, f.y) <= 2.2);
}

function tickWorld(s) {
  s.tick += 1;
  s.clock = (s.clock + 18) % 1440;
  if (s.clock < 18) s.day += 1;
  for (const u of s.players) {
    if (!u.alive) continue;
    u.hunger = Math.max(0, u.hunger - 2);
    u.thirst = Math.max(0, u.thirst - 2);
    u.fatigue = Math.min(100, u.fatigue + 2);
    if (u.hunger === 0 || u.thirst === 0) u.hp = Math.max(0, u.hp - 4);
    if (u.blood >= 75) u.hp = Math.max(0, u.hp - 2);
    if (u.hp <= 0) u.alive = false;
  }
  const living = s.players.filter((u) => u.alive);
  if (!living.length) {
    s.over = true; s.won = false;
    s.log = '모든 생존자가 쓰러졌어… 마을에서 살아남지 못했어.';
    return;
  }
  for (const z of s.zombies) {
    let best = null, bd = 99;
    for (const u of living) {
      const d = dist2(z.x, z.y, u.x, u.y);
      if (d < bd) { bd = d; best = u; }
    }
    if (!best) continue;
    z.dir = Math.atan2(best.y - z.y, best.x - z.x);
    if (bd <= 1.25) {
      const dmg = Math.max(4, (z.kind === 'brute' ? 14 : 9) - (best.vest ? 4 : 0));
      best.hp = Math.max(0, best.hp - dmg);
      best.blood = Math.min(100, best.blood + 15);
      s.splats.push({ x: best.x, y: best.y, r: 10 + randInt(s, 8) });
      if (s.splats.length > 36) s.splats.shift();
      if (best.hp <= 0) best.alive = false;
    } else if (bd <= 8.5) {
      const dx = Math.sign(best.x - z.x), dy = Math.sign(best.y - z.y);
      const nx = z.x + dx * 0.65, ny = z.y + dy * 0.65;
      if (!isSolid(s, Math.round(nx), Math.round(ny))) {
        z.x = Math.round(nx * 10) / 10;
        z.y = Math.round(ny * 10) / 10;
      }
    }
  }
  if (!s.players.some((u) => u.alive)) {
    s.over = true; s.won = false;
    s.log = '좀비 떼에게 모두 당했어…';
    return;
  }
  if (s.day > 7) {
    s.over = true; s.won = true;
    s.log = '7일간의 좀비 아포칼립스를 끝까지 살아남았어! 생존 대성공!';
  }
}

function calcScore(s) {
  const surv = s.players.filter((u) => u.alive).length;
  return surv * 250 + s.kills * 40 + s.parts * 150 + s.washed * 30 + (s.won ? 500 : 0);
}

// ---------- 메인 게임 객체 ----------
export default {
  id: 'blood-moon-7',
  name: '프로젝트 데구리: 좀비 서바이벌',
  desc: '2~4명(3명 추천)이 넓은 마을을 실시간(WASD+마우스)으로 탐험하며 파밍·음식·가방·가구 옮기기·싱크대 씻기·무기 씻기까지 즐기는 좀보이드 스타일 협동 생존 게임이에요!',
  author: '탐험대',
  minutes: '5~15분',
  wide: true,
  players: { min: 2, max: 4 },
  rules: [
    'WASD/방향키로 넓은 마을을 자유롭게 이동하고, 마우스 조준 후 좌클릭(또는 스페이스)으로 좀비를 공격해요.',
    '건물 안 냉장고·진열대·무기함·구급함·버려진 차량 트렁크에 가까이 가면 파밍 창이 열려 음식·무기·가방·비누를 챙길 수 있어요.',
    '싸우다 보면 몸과 무기에 피(🩸)가 묻어요! 싱크대(🚰)나 강가(🌊)에서 [몸·옷 씻기]와 [무기 씻기]로 씻어내세요(비누가 있으면 한 번에 완벽 세척!).',
    '가방(학교/등산/군용 배낭)을 착용해 무게 한도를 늘리고, 빈 가구를 집어 들어 안전가옥으로 옮겨 배치할 수 있어요.',
    '라디오 부품(📡) 3개를 모아 북쪽 헬기장(H)에서 구조 헬기를 호출하거나 7일을 버텨내면 전원 생존 승리예요!',
  ],
  score: { label: '생존 점수', order: 'high', format: (v) => v + '점' },
  thumb: () => `<img src="${IMG.thumb}" alt="" style="width:66px;height:66px;object-fit:cover;display:block">`,

  setup(n, rng) {
    const seed = Math.floor(rng() * 0x7fffffff) || 7772026;
    const starts = [[9, 10], [10, 10], [11, 10], [10, 11]];
    return {
      n, seed,
      day: 1, clock: 480,
      tick: 0, parts: 0, kills: 0, washed: 0,
      over: false, won: false, ev: 0,
      log: '안전가옥에서 시작! WASD로 마을을 돌아다니며 파밍하고, 피가 묻으면 싱크대에서 몸과 무기를 씻어!',
      openDoors: ['7,11', '13,11'],
      splats: [], // 바닥 핏자국 [{ x, y, r }]
      players: Array.from({ length: n }, (_, i) => ({
        x: starts[i][0], y: starts[i][1], dir: 0,
        hp: 100, hunger: 92, thirst: 92, fatigue: 10, blood: 0,
        bag: null, weapon: 'pan', wDur: 14, wMax: 14, wBlood: 0, vest: false,
        items: ['can', 'water', 'soap'],
        carryingFurn: null,
        alive: true, kills: 0,
      })),
      furns: [
        // 중앙 안전가옥
        { id: 1,  x: 8,  y: 9,  kind: 'bed',    name: '안전가옥 침대',   items: [] },
        { id: 2,  x: 10, y: 9,  kind: 'sink',   name: '주방 싱크대',     items: [] },
        { id: 3,  x: 12, y: 9,  kind: 'fridge', name: '안전가옥 냉장고', items: ['apple', 'water', 'soap'] },
        { id: 4,  x: 8,  y: 11, kind: 'crate',  name: '보관 상자',       items: ['hammer', 'wood'] },
        // 좌상단 마트
        { id: 5,  x: 2,  y: 2,  kind: 'fridge', name: '마트 냉장고',     items: ['steak', 'apple', 'water', 'can'] },
        { id: 6,  x: 4,  y: 2,  kind: 'shelf',  name: '마트 진열대',     items: ['can', 'soap', 'schoolbag', 'part'] },
        // 우상단 경찰서
        { id: 7,  x: 17, y: 2,  kind: 'locker', name: '경찰 무기함',     items: ['pistol', 'shotgun', 'vest'] },
        { id: 8,  x: 19, y: 2,  kind: 'crate',  name: '경찰 보급상자',   items: ['milbag', 'tape', 'part'] },
        // 좌하단 병원
        { id: 9,  x: 2,  y: 12, kind: 'medbox', name: '병원 구급함',     items: ['bandage', 'bandage', 'soap', 'part'] },
        { id: 10, x: 4,  y: 12, kind: 'sink',   name: '병원 세면대',     items: [] },
        // 우하단 철물점
        { id: 11, x: 17, y: 12, kind: 'shelf',  name: '철물점 공구대',   items: ['axe', 'bat', 'hammer', 'tape'] },
        { id: 12, x: 19, y: 12, kind: 'crate',  name: '철물점 창고',     items: ['hikingbag', 'wood', 'wood', 'part'] },
        // 도로 위 버려진 차량 2대 (트렁크 파밍!)
        { id: 13, x: 5,  y: 6,  kind: 'car',    name: '버려진 왜건 트렁크', items: ['bat', 'water', 'tape'] },
        { id: 14, x: 16, y: 7,  kind: 'car',    name: '순찰 왜건 트렁크',   items: ['pistol', 'bandage', 'can'] },
      ],
      fid: 20,
      zombies: [
        { id: 1, x: 6,  y: 5,  hp: 5, maxHp: 5, kind: 'walk',  dir: 0 },
        { id: 2, x: 15, y: 5,  hp: 5, maxHp: 5, kind: 'walk',  dir: 3.1 },
        { id: 3, x: 10, y: 4,  hp: 6, maxHp: 6, kind: 'walk',  dir: 1.5 },
        { id: 4, x: 5,  y: 13, hp: 5, maxHp: 5, kind: 'walk',  dir: 0.4 },
        { id: 5, x: 16, y: 13, hp: 8, maxHp: 8, kind: 'brute', dir: 2.7 },
        { id: 6, x: 12, y: 2,  hp: 7, maxHp: 7, kind: 'brute', dir: 1.9 },
      ],
      zid: 10,
    };
  },

  current(s) { return s.over ? -1 : 0; },
  actors(s) { return s.over ? [] : s.players.map((u, i) => (u.alive ? i : -1)).filter((i) => i >= 0); },

  play(s, p, a) {
    if (s.over || !a || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
    const ns = copy(s);
    const u = ns.players[p];
    if (!u || !u.alive) return null;
    ns.ev += 1;

    if (a.t === 'move') {
      const x = Math.round(Number(a.x) * 10) / 10;
      const y = Math.round(Number(a.y) * 10) / 10;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      if (x < 0.5 || x >= MAP_W - 0.5 || y < 0.5 || y >= MAP_H - 0.5) return null;
      if (isSolid(ns, Math.round(x), Math.round(y))) return null;
      if (dist2(u.x, u.y, x, y) > 3.6) return null;
      u.x = x; u.y = y;
      if (Number.isFinite(a.dir)) u.dir = a.dir;
      if (ns.ev % 3 === 0) tickWorld(ns);
      return ns;
    }

    if (a.t === 'door') {
      const key = `${a.x},${a.y}`;
      if (tileAt(a.x, a.y) !== 'D' || dist2(u.x, u.y, a.x, a.y) > 2.5) return null;
      const idx = ns.openDoors.indexOf(key);
      if (idx >= 0) { ns.openDoors.splice(idx, 1); ns.log = '🚪 문을 닫았어!'; }
      else { ns.openDoors.push(key); ns.log = '🚪 문을 열었어!'; }
      return ns;
    }

    if (a.t === 'loot') {
      const f = ns.furns.find((x) => x.id === a.fid);
      if (!f || !f.items.length || dist2(u.x, u.y, f.x, f.y) > 2.7) return null;
      const idx = Number.isInteger(a.idx) ? a.idx : 0;
      if (idx < 0 || idx >= f.items.length) return null;
      const itemId = f.items.splice(idx, 1)[0];
      if (itemId === 'part') {
        ns.parts += 1;
        ns.log = `📡 라디오 부품 확보! (${ns.parts}/${NEED_PARTS})`;
      } else {
        u.items.push(itemId);
        const it = ITEM_DB[itemId];
        ns.log = `📦 ${f.name}에서 ${it.icon} ${it.name} 파밍!`;
      }
      tickWorld(ns);
      return ns;
    }

    if (a.t === 'atk') {
      const z = ns.zombies.find((zb) => zb.id === a.zid);
      if (!z) return null;
      const w = u.weapon ? ITEM_DB[u.weapon] : { name: '맨손', icon: '✊', dmg: 1, range: 1.8 };
      if (dist2(u.x, u.y, z.x, z.y) > (w.range || 1.9) + 0.6) return null;
      let dmg = w.dmg;
      if (u.fatigue >= 75 || calcWeight(u) > maxWeightOf(u)) dmg = Math.max(1, dmg - 1);
      z.hp -= dmg;
      u.fatigue = Math.min(100, u.fatigue + 3);
      u.blood = Math.min(100, u.blood + (w.gun ? 4 : 14));
      ns.splats.push({ x: z.x, y: z.y, r: 9 + randInt(ns, 10) });
      if (ns.splats.length > 36) ns.splats.shift();
      if (u.weapon) {
        u.wBlood = Math.min(100, u.wBlood + (w.gun ? 5 : 22));
        u.wDur = Math.max(0, u.wDur - 1);
        if (u.wDur === 0) {
          ns.log = `💥 ${w.name}이(가) 부서졌어!`;
          u.weapon = null;
        }
      }
      if (z.hp <= 0) {
        ns.zombies = ns.zombies.filter((zb) => zb.id !== z.id);
        ns.kills += 1; u.kills += 1;
        if (nextRand(ns) < 0.45) {
          const drops = ['bandage', 'can', 'soap', 'tape', 'schoolbag'];
          const d = drops[randInt(ns, drops.length)];
          u.items.push(d);
          ns.log = `${w.icon} 좀비 처치! 시체에서 ${ITEM_DB[d].icon} ${ITEM_DB[d].name} 획득!`;
        } else {
          ns.log = `${w.icon} 좀비 처치!`;
        }
      } else {
        ns.log = `${w.icon} ${w.name} 명중 (-${dmg}, 남은 HP ${z.hp})`;
      }
      tickWorld(ns);
      return ns;
    }

    if (a.t === 'wash') {
      if (!nearWater(ns, u.x, u.y)) return null;
      const hasSoap = u.items.includes('soap');
      if (a.what === 'body') {
        if (u.blood <= 0) return null;
        u.blood = hasSoap ? 0 : Math.max(0, u.blood - 50);
        ns.washed += 1;
        ns.log = hasSoap ? '🧼 비누로 몸과 옷의 피를 말끔히 씻었어!' : '🚰 물로 몸과 옷을 씻었어!';
        return ns;
      }
      if (a.what === 'weapon') {
        if (!u.weapon || u.wBlood <= 0) return null;
        u.wBlood = 0;
        ns.washed += 1;
        ns.log = `✨ ${ITEM_DB[u.weapon].icon} ${ITEM_DB[u.weapon].name}의 피를 깨끗이 씻었어!`;
        return ns;
      }
      if (a.what === 'drink') {
        u.thirst = 100;
        ns.log = '💧 시원하게 물을 마셔 갈증을 해소했어!';
        return ns;
      }
      return null;
    }

    if (a.t === 'pickup_furn') {
      if (u.carryingFurn) return null;
      const idx = ns.furns.findIndex((f) => f.id === a.fid);
      if (idx < 0) return null;
      const f = ns.furns[idx];
      if (FURN_DB[f.kind].fixed || dist2(u.x, u.y, f.x, f.y) > 2.4 || f.items.length > 0) return null;
      ns.furns.splice(idx, 1);
      u.carryingFurn = f.kind;
      ns.log = `🪑 ${f.name}을(를) 들어 올렸어! 원하는 자리에 배치해 봐!`;
      return ns;
    }
    if (a.t === 'place_furn') {
      if (!u.carryingFurn) return null;
      const gx = Math.round(u.x), gy = Math.round(u.y);
      if (isSolid(ns, gx, gy) || ns.furns.some((f) => f.x === gx && f.y === gy)) return null;
      const meta = FURN_DB[u.carryingFurn];
      ns.furns.push({ id: ++ns.fid, x: gx, y: gy, kind: u.carryingFurn, name: meta.name, items: [] });
      u.carryingFurn = null;
      ns.log = `🪑 ${meta.icon} ${meta.name}을(를) 새 자리에 설치했어!`;
      return ns;
    }

    if (a.t === 'sleep') {
      if (!nearBed(ns, u.x, u.y)) return null;
      u.fatigue = 0;
      u.hp = Math.min(100, u.hp + 20);
      ns.log = '🛏️ 침대에서 푹 쉬었어! 피로 0 · 체력 +20';
      tickWorld(ns);
      return ns;
    }

    if (a.t === 'use') {
      const idx = u.items.indexOf(a.item);
      if (idx < 0) return null;
      const it = ITEM_DB[a.item];
      if (it.type === 'weapon') {
        u.items.splice(idx, 1);
        if (u.weapon) u.items.push(u.weapon);
        u.weapon = it.id; u.wDur = it.dur; u.wMax = it.dur; u.wBlood = 0;
        ns.log = `${it.icon} ${it.name} 장착! (공격 ${it.dmg})`;
        return ns;
      }
      if (it.type === 'bag') {
        u.items.splice(idx, 1);
        if (u.bag) u.items.push(u.bag);
        u.bag = it.id;
        ns.log = `${it.icon} ${it.name} 착용! (최대 ${it.cap}kg)`;
        return ns;
      }
      if (it.type === 'vest') {
        u.items.splice(idx, 1);
        u.vest = true;
        ns.log = '🦺 방탄조끼 착용!';
        return ns;
      }
      if (it.type === 'food') {
        u.items.splice(idx, 1);
        u.hunger = Math.min(100, u.hunger + (it.hun || 30));
        u.thirst = Math.min(100, u.thirst + (it.thi || 0));
        u.hp = Math.min(100, u.hp + (it.hp || 0));
        ns.log = `${it.icon} ${it.name} 섭취!`;
        return ns;
      }
      if (it.type === 'drink') {
        u.items.splice(idx, 1);
        u.thirst = Math.min(100, u.thirst + (it.thi || 50));
        ns.log = '💧 생수 마시기 완료!';
        return ns;
      }
      if (it.type === 'med') {
        u.items.splice(idx, 1);
        u.hp = Math.min(100, u.hp + (it.hp || 35));
        ns.log = '🩹 붕대로 상처 치료!';
        return ns;
      }
      if (it.type === 'repair') {
        if (!u.weapon) return null;
        u.items.splice(idx, 1);
        u.wDur = u.wMax;
        ns.log = `🧻 ${ITEM_DB[u.weapon].name} 내구도 완벽 수리!`;
        return ns;
      }
      if (it.type === 'wood') {
        const gx = Math.round(u.x), gy = Math.round(u.y);
        if (ns.furns.some((f) => f.x === gx && f.y === gy)) return null;
        u.items.splice(idx, 1);
        ns.furns.push({ id: ++ns.fid, x: gx, y: gy, kind: 'barricade', name: '바리케이드', items: [] });
        ns.log = '🪵 바리케이드 설치 완료!';
        return ns;
      }
      return null;
    }

    if (a.t === 'escape') {
      if (ns.parts < NEED_PARTS || dist2(u.x, u.y, 12, 1) > 2.3) return null;
      ns.over = true; ns.won = true;
      ns.log = '🚁 구조 헬기 도착! 팀원 전원 무사히 탈출했어!';
      return ns;
    }

    return null;
  },

  result(s) {
    if (!s.over) return null;
    const sc = calcScore(s);
    return {
      winners: s.won ? Array.from({ length: s.n }, (_, i) => i) : [],
      scores: Array(s.n).fill(sc),
    };
  },

  points(s, i) {
    const u = s.players[i];
    if (!u.alive) return '💀 사망';
    return `${u.weapon ? ITEM_DB[u.weapon].icon : '✊'} ❤️${u.hp}`;
  },

  detail(s, i) {
    const u = s.players[i];
    const w = u.weapon ? ITEM_DB[u.weapon].name : '맨손';
    return `<p class="small">무기: <b>${w}</b> (피 ${u.wBlood}%) · 가방: <b>${u.bag ? ITEM_DB[u.bag].name : '없음'}</b><br>체력 ${u.hp} · 배고픔 ${u.hunger} · 갈증 ${u.thirst} · 피묻음 ${u.blood}%</p>`;
  },

  botKey(s, p) { return `${s.tick}:${s.players[p]?.x}:${s.players[p]?.y}:${s.parts}`; },
  botDelay() { return 1100; },
  bot(s, p) {
    if (s.over) return null;
    const u = s.players[p];
    if (!u || !u.alive) return null;
    if (s.parts >= NEED_PARTS && dist2(u.x, u.y, 12, 1) <= 2.3) return { t: 'escape' };
    if (u.hp <= 60 && u.items.includes('bandage')) return { t: 'use', item: 'bandage' };
    if (u.hunger <= 55) { const f = u.items.find((k) => ITEM_DB[k]?.type === 'food'); if (f) return { t: 'use', item: f }; }
    if (u.thirst <= 50 && u.items.includes('water')) return { t: 'use', item: 'water' };
    const bagIt = u.items.find((k) => ITEM_DB[k]?.type === 'bag');
    if (bagIt && (!u.bag || ITEM_DB[bagIt].cap > ITEM_DB[u.bag].cap)) return { t: 'use', item: bagIt };
    const betterW = u.items.find((k) => ITEM_DB[k]?.type === 'weapon' && (!u.weapon || ITEM_DB[k].dmg > ITEM_DB[u.weapon].dmg));
    if (betterW) return { t: 'use', item: betterW };
    if (nearWater(s, u.x, u.y)) {
      if (u.blood >= 30) return { t: 'wash', what: 'body' };
      if (u.weapon && u.wBlood >= 40) return { t: 'wash', what: 'weapon' };
    }
    const gx = Math.round(u.x), gy = Math.round(u.y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const tx = gx + dx, ty = gy + dy;
      if (tileAt(tx, ty) === 'D' && !s.openDoors.includes(`${tx},${ty}`)) return { t: 'door', x: tx, y: ty };
    }
    const nearLoot = s.furns.find((f) => f.items.length > 0 && dist2(u.x, u.y, f.x, f.y) <= 2.6);
    if (nearLoot) return { t: 'loot', fid: nearLoot.id, idx: 0 };
    const w = u.weapon ? ITEM_DB[u.weapon] : { range: 1.8 };
    const tz = s.zombies.find((z) => dist2(u.x, u.y, z.x, z.y) <= (w.range || 1.8) + 0.5);
    if (tz) return { t: 'atk', zid: tz.id };
    let tx = 12, ty = 1;
    if (s.parts < NEED_PARTS) {
      const targets = s.furns.filter((f) => f.items.length > 0).sort((a, b) => dist2(u.x, u.y, a.x, a.y) - dist2(u.x, u.y, b.x, b.y));
      if (targets.length) { tx = targets[0].x; ty = targets[0].y; }
    }
    const candidates = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
      .map(([dx, dy]) => [Math.round(u.x + dx), Math.round(u.y + dy)])
      .filter(([nx, ny]) => nx >= 1 && nx < MAP_W - 1 && ny >= 1 && ny < MAP_H - 1 && !isSolid(s, nx, ny))
      .sort((a, b) => dist2(a[0], a[1], tx, ty) - dist2(b[0], b[1], tx, ty));
    if (candidates.length) return { t: 'move', x: candidates[0][0], y: candidates[0][1] };
    return null;
  },

  // ---------- 고퀄리티 2.5D 좀보이드 캔버스 화면 (View) ----------
  view(ctx) {
    ctx.theme({
      '--bg': '#12161f',
      '--check': 'rgba(255,255,255,0.02)',
      '--card': '#1b2230',
      '--ink': '#e2e8f0',
      '--soft': '#94a3b8',
      '--shade': '#080b10',
      '--chip': '#334155',
      '--line': '#2a3345',
      '--accent': '#ef4444',
      '--on': '#334155',
    });

    // AI 생성 스프라이트 로드
    const sprites = {};
    for (const k of ['survivor', 'zombie', 'car']) {
      const im = new Image();
      im.src = IMG[k];
      sprites[k] = im;
    }

    // 고해상도 오프스크린 타일 텍스처 생성 (풀밭·아스팔트·목재바닥·타일·콘크리트)
    const TILE = 56;
    const tex = buildTextures(TILE);

    ctx.board.innerHTML = `<style>${CSS}</style>
      <div class="pz-root">
        <canvas class="pz-cv" data-cv></canvas>

        <div class="pz-left">
          <div class="pz-panel">
            <div class="pz-ph"><b>🎒 내 가방</b><span data-wt>0/10kg</span></div>
            <div class="pz-equip" data-eq></div>
            <div class="pz-list" data-inv></div>
          </div>
          <div class="pz-panel">
            <div class="pz-ph"><b data-cname>📦 주변 파밍</b><span data-chint>가까이 가세요</span></div>
            <div class="pz-list" data-near></div>
          </div>
        </div>

        <div class="pz-clock">
          <div class="pz-ctop"><b data-time>DAY 1 · 08:00</b><span data-parts>📡 0/3 · 🧟 0</span></div>
          <div class="pz-bars" data-bars></div>
          <small data-log>WASD 이동 · 좌클릭 공격 · E 상호작용</small>
        </div>

        <div class="pz-right">
          <div class="pz-moodles" data-moodles></div>
          <div class="pz-quick" data-quick></div>
        </div>

        <div class="pz-help">
          <span><b>WASD</b> 이동 (<b>Shift</b> 달리기)</span>
          <span><b>좌클릭 / Space</b> 조준 공격</span>
          <span><b>E</b> 문 / 파밍</span>
          <span><b>🚰 싱크대·강가</b> 몸·무기 씻기</span>
          <span><b>🪑 가구</b> 비운 뒤 픽업·배치</span>
        </div>
      </div>`;

    const cv = ctx.board.querySelector('[data-cv]');
    const g = cv.getContext('2d');
    const elWt = ctx.board.querySelector('[data-wt]');
    const elEq = ctx.board.querySelector('[data-eq]');
    const elInv = ctx.board.querySelector('[data-inv]');
    const elCname = ctx.board.querySelector('[data-cname]');
    const elChint = ctx.board.querySelector('[data-chint]');
    const elNear = ctx.board.querySelector('[data-near]');
    const elTime = ctx.board.querySelector('[data-time]');
    const elParts = ctx.board.querySelector('[data-parts]');
    const elBars = ctx.board.querySelector('[data-bars]');
    const elLog = ctx.board.querySelector('[data-log]');
    const elMoodles = ctx.board.querySelector('[data-moodles]');
    const elQuick = ctx.board.querySelector('[data-quick]');

    let S = null, alive = true;
    const keys = {};
    const peers = {};
    const floats = []; // 떠다니는 전투/행동 텍스트
    const tracers = []; // 총알 궤적
    let localPos = null;
    let mouseDir = 0;
    let swingAnim = 0;
    let walkPhase = 0;
    let lastSyncAt = 0;
    let rafId = 0;

    function addFloat(x, y, text, color = '#fde047') {
      floats.push({ x, y, text, color, life: 45 });
    }

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === ' ') { e.preventDefault(); tryAttack(); }
      if (k === 'e') { e.preventDefault(); tryInteract(); }
    };
    const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    cv.onmousemove = (e) => {
      const rect = cv.getBoundingClientRect();
      mouseDir = Math.atan2(e.clientY - rect.top - rect.height / 2, e.clientX - rect.left - rect.width / 2);
    };
    cv.onclick = () => tryAttack();

    function myUnit() { return S && ctx.me >= 0 ? S.players[ctx.me] : null; }

    function tryAttack() {
      const u = myUnit();
      if (!u || !u.alive || S.over) return;
      swingAnim = 12;
      const px = localPos ? localPos.x : u.x;
      const py = localPos ? localPos.y : u.y;
      const w = u.weapon ? ITEM_DB[u.weapon] : { range: 1.9, dmg: 1 };
      const tz = S.zombies
        .filter((z) => dist2(px, py, z.x, z.y) <= (w.range || 1.9) + 0.6)
        .sort((a, b) => dist2(px, py, a.x, a.y) - dist2(px, py, b.x, b.y))[0];
      if (tz) {
        if (w.gun) tracers.push({ x1: px, y1: py, x2: tz.x, y2: tz.y, life: 8 });
        addFloat(tz.x, tz.y - 0.5, `-${w.dmg}!`, '#f87171');
        ctx.sound('flip');
        ctx.send({ t: 'atk', zid: tz.id }, { quiet: true });
      } else {
        ctx.sound('tap');
      }
    }

    function tryInteract() {
      const u = myUnit();
      if (!u || !u.alive || S.over) return;
      const px = localPos ? localPos.x : u.x;
      const py = localPos ? localPos.y : u.y;
      const gx = Math.round(px), gy = Math.round(py);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (tileAt(gx + dx, gy + dy) === 'D') {
          ctx.sound('step');
          ctx.send({ t: 'door', x: gx + dx, y: gy + dy }, { quiet: true });
          return;
        }
      }
      const f = S.furns.find((x) => x.items.length > 0 && dist2(px, py, x.x, x.y) <= 2.7);
      if (f) {
        const it = ITEM_DB[f.items[0]];
        addFloat(f.x, f.y - 0.5, `+${it.icon} ${it.name}`, '#4ade80');
        ctx.sound('good');
        ctx.send({ t: 'loot', fid: f.id, idx: 0 }, { quiet: true });
      }
    }

    function renderPanels() {
      if (!S) return;
      const u = myUnit() || S.players[0];
      const px = localPos ? localPos.x : u.x;
      const py = localPos ? localPos.y : u.y;

      const hh = String(Math.floor(S.clock / 60)).padStart(2, '0');
      const mm = String(S.clock % 60).padStart(2, '0');
      const isNight = S.clock >= 1200 || S.clock < 360;
      elTime.textContent = `DAY ${S.day} · ${isNight ? '🌙' : '☀️'} ${hh}:${mm}`;
      elParts.textContent = S.parts >= NEED_PARTS ? '🚁 북쪽 헬기장(H)으로 탈출!' : `📡 부품 ${S.parts}/${NEED_PARTS} · 🧟 ${S.kills}처치`;
      elLog.textContent = S.log;

      elBars.innerHTML = `
        <span title="체력">❤️<i style="width:${u.hp}%;background:#ef4444"></i></span>
        <span title="포만감">🍗<i style="width:${u.hunger}%;background:#f59e0b"></i></span>
        <span title="수분">💧<i style="width:${u.thirst}%;background:#38bdf8"></i></span>
        <span title="피묻음">🩸<i style="width:${u.blood}%;background:#dc2626"></i></span>`;

      const wt = calcWeight(u), mw = maxWeightOf(u);
      elWt.textContent = `${wt}/${mw}kg`;
      elWt.style.color = wt > mw ? '#f87171' : '#94a3b8';

      const w = u.weapon ? ITEM_DB[u.weapon] : { name: '맨손', icon: '✊', dmg: 1 };
      elEq.innerHTML = `
        <div><b>${w.icon} ${w.name}</b> ${u.weapon ? `<small>내구 ${u.wDur}/${u.wMax} · 피 ${u.wBlood}%</small>` : ''}</div>
        <div><span>🎒 ${u.bag ? ITEM_DB[u.bag].name : '가방 없음'}</span> ${u.vest ? '<span>🦺 방탄</span>' : ''}</div>`;

      elInv.innerHTML = u.items.length
        ? u.items.map((id) => {
            const it = ITEM_DB[id];
            const act = it.type === 'weapon' || it.type === 'bag' || it.type === 'vest' ? '장착'
              : it.type === 'food' ? '먹기' : it.type === 'drink' ? '마시기'
              : it.type === 'med' ? '치료' : it.type === 'repair' ? '무기수리'
              : it.type === 'wood' ? '바리케이드' : '';
            return `<div class="pz-item"><span>${it.icon} ${it.name} <small>${it.w}kg</small></span>${act ? `<button type="button" data-u="${id}">${act}</button>` : ''}</div>`;
          }).join('')
        : '<div class="pz-empty">가방이 비어 있어요</div>';
      elInv.querySelectorAll('[data-u]').forEach((b) => {
        b.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'use', item: b.dataset.u }, { quiet: true }); };
      });

      const nearFurns = S.furns.filter((f) => dist2(px, py, f.x, f.y) <= 2.7);
      if (nearFurns.length) {
        const f = nearFurns[0];
        elCname.textContent = `${FURN_DB[f.kind].icon} ${f.name}`;
        elChint.textContent = f.items.length ? `${f.items.length}개` : '비어 있음';
        if (f.items.length) {
          elNear.innerHTML = f.items.map((id, idx) => {
            const it = ITEM_DB[id];
            return `<div class="pz-item"><span>${it.icon} ${it.name}</span><button type="button" data-lf="${f.id}" data-li="${idx}">줍기</button></div>`;
          }).join('');
        } else {
          elNear.innerHTML = `<div class="pz-item"><span>비어 있어요</span>${!u.carryingFurn && !FURN_DB[f.kind].fixed ? `<button type="button" data-pf="${f.id}">🪑 들기</button>` : ''}</div>`;
        }
      } else {
        elCname.textContent = '📦 주변 파밍';
        elChint.textContent = '가까이 가세요';
        elNear.innerHTML = '<div class="pz-empty">냉장고·선반·차량 트렁크 근처로 이동하세요</div>';
      }
      elNear.querySelectorAll('[data-lf]').forEach((b) => {
        b.onclick = () => { ctx.sound('good'); ctx.send({ t: 'loot', fid: +b.dataset.lf, idx: +b.dataset.li }, { quiet: true }); };
      });
      elNear.querySelectorAll('[data-pf]').forEach((b) => {
        b.onclick = () => { ctx.sound('step'); ctx.send({ t: 'pickup_furn', fid: +b.dataset.pf }, { quiet: true }); };
      });

      const moodles = [];
      if (u.hp < 80) moodles.push({ ic: '🤕', t: `부상 (${u.hp})`, c: '#ef4444' });
      if (u.hunger < 65) moodles.push({ ic: '🍗', t: `배고픔 (${u.hunger}%)`, c: '#f59e0b' });
      if (u.thirst < 65) moodles.push({ ic: '💧', t: `목마름 (${u.thirst}%)`, c: '#38bdf8' });
      if (u.fatigue > 60) moodles.push({ ic: '😴', t: `피로 (${u.fatigue}%)`, c: '#a855f7' });
      if (u.blood >= 25) moodles.push({ ic: '🩸', t: `피 묻음 (${u.blood}%)`, c: '#dc2626' });
      if (wt > mw) moodles.push({ ic: '🏋️', t: `과적 (${wt}/${mw}kg)`, c: '#ea580c' });
      elMoodles.innerHTML = moodles.length
        ? moodles.map((m) => `<div class="pz-md" style="border-color:${m.c}" title="${m.t}">${m.ic}</div>`).join('')
        : '<div class="pz-md ok" title="건강함">😊</div>';

      const qBtns = [];
      if (nearWater(S, px, py)) {
        if (u.blood > 0) qBtns.push(`<button type="button" class="pz-qb wash" data-wb>🧼 몸·옷 씻기 (${u.blood}%)</button>`);
        if (u.weapon && u.wBlood > 0) qBtns.push(`<button type="button" class="pz-qb wash" data-ww>✨ 무기 씻기 (${u.wBlood}%)</button>`);
        qBtns.push(`<button type="button" class="pz-qb drink" data-wd>💧 물 마시기</button>`);
      }
      if (nearBed(S, px, py)) qBtns.push(`<button type="button" class="pz-qb sleep" data-sl>🛏️ 침대에서 휴식</button>`);
      if (u.carryingFurn) qBtns.push(`<button type="button" class="pz-qb furn" data-pl>🪑 ${FURN_DB[u.carryingFurn].name} 여기에 놓기</button>`);
      if (S.parts >= NEED_PARTS && dist2(px, py, 12, 1) <= 2.3) qBtns.push(`<button type="button" class="pz-qb esc" data-esc>🚁 구조 헬기 탈출!</button>`);
      elQuick.innerHTML = qBtns.join('');
      const bind = (sel, act, snd = 'tap', msg = '') => {
        const el = elQuick.querySelector(sel);
        if (el) el.onclick = () => { if (msg) addFloat(px, py - 0.6, msg, '#38bdf8'); ctx.sound(snd); ctx.send(act, { quiet: true }); };
      };
      bind('[data-wb]', { t: 'wash', what: 'body' }, 'good', '🧼 개운해!');
      bind('[data-ww]', { t: 'wash', what: 'weapon' }, 'good', '✨ 반짝반짝!');
      bind('[data-wd]', { t: 'wash', what: 'drink' }, 'good', '💧 꿀꺽!');
      bind('[data-sl]', { t: 'sleep' }, 'good', '🛏️ 푹 잤어!');
      bind('[data-pl]', { t: 'place_furn' }, 'step', '🪑 배치 완료!');
      bind('[data-esc]', { t: 'escape' }, 'win', '🚁 탈출!');
    }

    function loop(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(loop);
      if (!S) return;

      const u = myUnit();
      if (u && u.alive && !S.over) {
        if (!localPos) localPos = { x: u.x, y: u.y };
        const dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
        const dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
        if (dx || dy) {
          walkPhase += 0.22;
          const len = Math.hypot(dx, dy);
          const over = calcWeight(u) > maxWeightOf(u);
          const spd = keys.shift && !over ? 0.115 : over ? 0.048 : 0.08;
          const nx = localPos.x + (dx / len) * spd;
          const ny = localPos.y + (dy / len) * spd;
          if (!isSolid(S, Math.round(nx), Math.round(localPos.y))) localPos.x = nx;
          if (!isSolid(S, Math.round(localPos.x), Math.round(ny))) localPos.y = ny;
          if (now - lastSyncAt > 240) {
            lastSyncAt = now;
            ctx.peek({ x: localPos.x, y: localPos.y, dir: mouseDir, swing: swingAnim > 0 });
            if (dist2(localPos.x, localPos.y, u.x, u.y) >= 0.7) {
              ctx.send({ t: 'move', x: localPos.x, y: localPos.y, dir: mouseDir }, { quiet: true });
              renderPanels();
            }
          }
        }
      }
      if (swingAnim > 0) swingAnim--;
      drawWorld(now);
    }

    function drawWorld(now) {
      const rect = cv.getBoundingClientRect();
      if (cv.width !== Math.floor(rect.width) || cv.height !== Math.floor(rect.height)) {
        cv.width = Math.max(320, Math.floor(rect.width));
        cv.height = Math.max(240, Math.floor(rect.height));
      }
      const W = cv.width, H = cv.height, T = TILE;
      const me = myUnit() || S.players[0];
      const camX = (localPos ? localPos.x : me.x) * T + T / 2;
      const camY = (localPos ? localPos.y : me.y) * T + T / 2;

      g.fillStyle = '#0c1017';
      g.fillRect(0, 0, W, H);
      g.save();
      g.translate(Math.round(W / 2 - camX), Math.round(H / 2 - camY));

      // 1. 고해상도 지형 텍스처 타일
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const ch = MAP[y][x];
          const px = x * T, py = y * T;
          if (ch === 'R') {
            g.drawImage(tex.road, px, py);
            // 중앙 노란 점선
            if (y === 6) { g.fillStyle = 'rgba(250,204,21,0.55)'; g.fillRect(px + 10, py + T - 3, 24, 4); }
            if (x === 8 && y < 6) { g.fillStyle = 'rgba(250,204,21,0.55)'; g.fillRect(px + T - 3, py + 12, 4, 24); }
          } else if (ch === 'W') {
            g.drawImage(tex.water, px, py);
            // 잔잔한 물결 애니메이션
            const wave = Math.sin(now * 0.003 + x * 1.1 + y) * 5;
            g.strokeStyle = 'rgba(186,230,253,0.28)';
            g.lineWidth = 2;
            g.beginPath(); g.moveTo(px + 8 + wave, py + 20); g.lineTo(px + 34 + wave, py + 20); g.stroke();
          } else if (ch === 'F') g.drawImage(tex.wood, px, py);
          else if (ch === 'T') g.drawImage(tex.tile, px, py);
          else if (ch === 'C') g.drawImage(tex.conc, px, py);
          else if (ch === 'E') {
            g.drawImage(tex.conc, px, py);
            g.strokeStyle = '#facc15'; g.lineWidth = 3;
            g.beginPath(); g.arc(px + T / 2, py + T / 2, T * 0.42, 0, Math.PI * 2); g.stroke();
            g.fillStyle = '#fde047'; g.font = '900 24px sans-serif'; g.textAlign = 'center';
            g.fillText('H', px + T / 2, py + T / 2 + 8);
          } else if (ch === '#') {
            // 2.5D 입체 벽 + 그림자
            g.fillStyle = 'rgba(0,0,0,0.42)';
            g.fillRect(px + 6, py + 8, T, T);
            g.fillStyle = '#262d3d';
            g.fillRect(px, py, T, T);
            g.fillStyle = '#384259';
            g.fillRect(px, py, T, T - 10);
            g.strokeStyle = '#111622'; g.lineWidth = 1.5;
            g.strokeRect(px, py, T, T);
          } else if (ch === 'D') {
            g.drawImage(tex.wood, px, py);
            const open = S.openDoors.includes(`${x},${y}`);
            g.fillStyle = open ? '#78350f' : '#92400e';
            if (open) g.fillRect(px + 2, py + 2, 10, T - 4);
            else { g.fillRect(px + 4, py + T / 2 - 5, T - 8, 10); g.fillStyle = '#fbbf24'; g.fillRect(px + T - 14, py + T / 2 - 2, 4, 4); }
          } else {
            g.drawImage(tex.grass, px, py);
          }
        }
      }

      // 2. 바닥 핏자국 데칼
      for (const sp of S.splats) {
        g.fillStyle = 'rgba(135, 16, 22, 0.65)';
        g.beginPath(); g.arc(sp.x * T + T / 2, sp.y * T + T / 2, sp.r, 0, Math.PI * 2); g.fill();
      }

      // 3. 건물 간판 라벨
      g.font = '800 12px sans-serif';
      g.textAlign = 'center';
      const labels = [
        ['🛒 마트', 3, 1.35], ['🚔 경찰서', 18, 1.35], ['🏠 안전가옥', 10, 8.35],
        ['🏥 병원', 3, 10.35], ['🔧 철물점', 18, 10.35], ['🌊 강가 (씻기)', 10, 14.7],
      ];
      for (const [txt, lx, ly] of labels) {
        const bx = lx * T + T / 2, by = ly * T;
        g.fillStyle = 'rgba(12,16,24,0.75)';
        g.fillRect(bx - 42, by - 12, 84, 18);
        g.fillStyle = '#fde68a';
        g.fillText(txt, bx, by + 1);
      }

      // 4. 2.5D 상세 가구 & 버려진 차량(AI 스프라이트!)
      for (const f of S.furns) {
        const fx = f.x * T, fy = f.y * T;
        if (f.kind === 'car') {
          g.save();
          g.translate(fx + T / 2, fy + T / 2);
          g.fillStyle = 'rgba(0,0,0,0.45)';
          g.beginPath(); g.ellipse(4, 8, 56, 26, 0, 0, Math.PI * 2); g.fill();
          if (sprites.car.complete && sprites.car.naturalWidth) {
            g.drawImage(sprites.car, -64, -36, 128, 72);
          }
          if (f.items.length) {
            g.strokeStyle = 'rgba(250,204,21,0.7)'; g.lineWidth = 2;
            g.strokeRect(-62, -34, 124, 68);
          }
          g.restore();
          continue;
        }
        drawFurniture(g, f, fx, fy, T, now);
      }

      // 5. 좀비 (AI 스프라이트 + 그림자 + HP 바)
      for (const z of S.zombies) {
        const zx = z.x * T + T / 2, zy = z.y * T + T / 2;
        const wob = Math.sin(now * 0.008 + z.id) * 0.1;
        g.save();
        g.translate(zx, zy);
        g.fillStyle = 'rgba(0,0,0,0.42)';
        g.beginPath(); g.ellipse(0, 12, 18, 10, 0, 0, Math.PI * 2); g.fill();
        g.rotate((z.dir || 0) + wob);
        const sz = z.kind === 'brute' ? 68 : 56;
        if (sprites.zombie.complete && sprites.zombie.naturalWidth) {
          g.drawImage(sprites.zombie, -sz / 2, -sz / 2, sz, sz);
        }
        g.restore();
        if (z.kind === 'brute') {
          g.strokeStyle = '#c084fc'; g.lineWidth = 2;
          g.beginPath(); g.arc(zx, zy, 24, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = '#000a'; g.fillRect(zx - 18, zy - 30, 36, 5);
        g.fillStyle = '#ef4444'; g.fillRect(zx - 18, zy - 30, 36 * (z.hp / z.maxHp), 5);
      }

      // 6. 생존자 (AI 스프라이트 + 시선 회전 + 피 얼룩 + 무기 스윙 + 이름표)
      S.players.forEach((u, i) => {
        if (!u.alive) return;
        const pos = i === ctx.me && localPos ? localPos : (peers[i] || u);
        const ux = pos.x * T + T / 2, uy = pos.y * T + T / 2;
        const dir = i === ctx.me ? mouseDir : (pos.dir || 0);
        const bob = i === ctx.me ? Math.sin(walkPhase) * 2 : 0;

        g.save();
        g.translate(ux, uy + bob);
        // 그림자 + 팀원 구분 링
        g.fillStyle = 'rgba(0,0,0,0.42)';
        g.beginPath(); g.ellipse(0, 14, 19, 10, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = PCOLORS[i % 4]; g.lineWidth = 2.5;
        g.beginPath(); g.arc(0, 2, 22, 0, Math.PI * 2); g.stroke();

        // 근접 스윙 아크
        if ((i === ctx.me && swingAnim > 0) || peers[i]?.swing) {
          g.strokeStyle = 'rgba(254, 240, 138, 0.85)';
          g.lineWidth = 6;
          g.beginPath(); g.arc(0, 0, 34, dir - 0.85, dir + 0.85); g.stroke();
        }

        g.rotate(dir);
        if (sprites.survivor.complete && sprites.survivor.naturalWidth) {
          g.drawImage(sprites.survivor, -30, -30, 60, 60);
        }
        // 몸 피 묻음 오버레이!
        if (u.blood >= 25) {
          g.fillStyle = `rgba(220, 38, 38, ${Math.min(0.65, u.blood / 140)})`;
          g.beginPath(); g.arc(6, 5, 8, 0, Math.PI * 2); g.fill();
        }
        g.restore();

        // 이름표 & 무기
        g.fillStyle = 'rgba(10,14,22,0.8)';
        g.fillRect(ux - 34, uy - 40, 68, 16);
        g.fillStyle = '#fff'; g.font = '700 11px sans-serif'; g.textAlign = 'center';
        g.fillText(`${ctx.names[i]} ${u.weapon ? ITEM_DB[u.weapon].icon : ''}`, ux, uy - 28);
      });

      // 7. 총알 궤적 & 떠다니는 텍스트
      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i];
        g.strokeStyle = `rgba(254,240,138,${tr.life / 8})`;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(tr.x1 * T + T / 2, tr.y1 * T + T / 2);
        g.lineTo(tr.x2 * T + T / 2, tr.y2 * T + T / 2);
        g.stroke();
        if (--tr.life <= 0) tracers.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const fl = floats[i];
        g.globalAlpha = Math.min(1, fl.life / 20);
        g.font = '800 14px sans-serif'; g.textAlign = 'center';
        g.fillStyle = '#000'; g.fillText(fl.text, fl.x * T + T / 2 + 1, fl.y * T + 1);
        g.fillStyle = fl.color; g.fillText(fl.text, fl.x * T + T / 2, fl.y * T);
        fl.y -= 0.02;
        if (--fl.life <= 0) floats.splice(i, 1);
      }
      g.globalAlpha = 1;

      g.restore();

      // 8. 좀보이드 감성 동적 손전등/시야 원뿔 + 밤 어둠 + 가랑비
      const isNight = S.clock >= 1140 || S.clock < 360;
      const cx = W / 2, cy = H / 2;
      g.save();
      const vig = g.createRadialGradient(cx, cy, T * 2.4, cx, cy, Math.max(W, H) * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, isNight ? 'rgba(5,9,22,0.82)' : 'rgba(10,15,24,0.34)');
      g.fillStyle = vig;
      g.fillRect(0, 0, W, H);

      // 손전등 빛 원뿔
      const beam = g.createRadialGradient(cx, cy, 18, cx, cy, T * 5.2);
      beam.addColorStop(0, isNight ? 'rgba(255,245,200,0.22)' : 'rgba(255,250,220,0.08)');
      beam.addColorStop(1, 'rgba(255,245,200,0)');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, T * 5.2, mouseDir - 0.48, mouseDir + 0.48);
      g.closePath();
      g.fill();

      // 저녁/밤 빗줄기 이펙트
      if (isNight || S.clock > 900) {
        g.strokeStyle = 'rgba(186,230,253,0.18)';
        g.lineWidth = 1.2;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 97 + now * 0.18) % (W + 80)) - 40;
          const ry = ((i * 61 + now * 0.45) % (H + 80)) - 40;
          g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 6, ry + 16); g.stroke();
        }
      }
      g.restore();
    }

    rafId = requestAnimationFrame(loop);

    return {
      draw(s) {
        S = s;
        const u = myUnit();
        if (u && (!localPos || dist2(localPos.x, localPos.y, u.x, u.y) > 2.2)) localPos = { x: u.x, y: u.y };
        renderPanels();
      },
      peek(p, data) { if (data && Number.isFinite(data.x)) peers[p] = data; },
      dispose() {
        alive = false;
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      },
    };
  },
};

// ---------- 오프스크린 고디테일 타일 텍스처 생성기 ----------
function buildTextures(T) {
  const mk = (fn) => { const c = document.createElement('canvas'); c.width = c.height = T; fn(c.getContext('2d')); return c; };
  return {
    grass: mk((g) => {
      g.fillStyle = '#2d402c'; g.fillRect(0, 0, T, T);
      for (let i = 0; i < 28; i++) {
        g.fillStyle = i % 3 === 0 ? '#364d34' : i % 3 === 1 ? '#243523' : '#3e5235';
        g.fillRect((i * 19) % T, (i * 31) % T, 4, 3);
      }
    }),
    road: mk((g) => {
      g.fillStyle = '#2c323d'; g.fillRect(0, 0, T, T);
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 2 ? '#363d4a' : '#232832';
        g.fillRect((i * 23) % T, (i * 17) % T, 3, 2);
      }
    }),
    wood: mk((g) => {
      g.fillStyle = '#6b533b'; g.fillRect(0, 0, T, T);
      for (let y = 0; y < T; y += 14) {
        g.fillStyle = y % 28 === 0 ? '#745a40' : '#634c36';
        g.fillRect(0, y, T, 13);
        g.fillStyle = '#473626'; g.fillRect(0, y + 13, T, 1);
      }
    }),
    tile: mk((g) => {
      const h = T / 2;
      g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, T, T);
      g.fillStyle = '#94a3b8'; g.fillRect(0, 0, h, h); g.fillRect(h, h, h, h);
      g.strokeStyle = '#64748b'; g.strokeRect(0, 0, T, T);
    }),
    conc: mk((g) => {
      g.fillStyle = '#475569'; g.fillRect(0, 0, T, T);
      g.strokeStyle = '#334155'; g.strokeRect(0, 0, T, T);
      g.fillStyle = '#3e4c5e'; g.fillRect(8, 12, 16, 6);
    }),
    water: mk((g) => {
      g.fillStyle = '#164e63'; g.fillRect(0, 0, T, T);
      g.fillStyle = '#0e7490'; g.fillRect(4, 10, 22, 4); g.fillRect(26, 36, 20, 4);
    }),
  };
}

// ---------- 2.5D 상세 가구 드로잉 ----------
function drawFurniture(g, f, x, y, T, now) {
  const p = 6, w = T - p * 2, h = T - p * 2;
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(x + p + 3, y + p + 4, w, h);

  if (f.kind === 'sink') {
    g.fillStyle = '#cbd5e1'; g.fillRect(x + p, y + p, w, h);
    g.fillStyle = '#38bdf8'; g.fillRect(x + p + 6, y + p + 8, w - 12, h - 14);
    g.fillStyle = '#64748b'; g.fillRect(x + T / 2 - 3, y + p + 2, 6, 9);
  } else if (f.kind === 'fridge') {
    g.fillStyle = '#e2e8f0'; g.fillRect(x + p, y + p, w, h);
    g.fillStyle = '#94a3b8'; g.fillRect(x + p, y + p + h - 8, w, 8);
    g.fillStyle = '#475569'; g.fillRect(x + p + w - 7, y + p + 8, 3, 18);
  } else if (f.kind === 'bed') {
    g.fillStyle = '#78350f'; g.fillRect(x + p, y + p, w, h);
    g.fillStyle = '#f8fafc'; g.fillRect(x + p + 4, y + p + 4, w - 8, 12);
    g.fillStyle = '#1d4ed8'; g.fillRect(x + p + 4, y + p + 18, w - 8, h - 22);
  } else if (f.kind === 'locker') {
    g.fillStyle = '#334155'; g.fillRect(x + p, y + p, w, h);
    g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.strokeRect(x + p + 3, y + p + 3, w - 6, h - 6);
    g.fillStyle = '#fbbf24'; g.fillRect(x + T / 2 - 3, y + T / 2 - 3, 6, 6);
  } else if (f.kind === 'medbox') {
    g.fillStyle = '#f8fafc'; g.fillRect(x + p + 2, y + p + 2, w - 4, h - 4);
    g.fillStyle = '#dc2626';
    g.fillRect(x + T / 2 - 3, y + p + 10, 6, h - 20);
    g.fillRect(x + p + 10, y + T / 2 - 3, w - 20, 6);
  } else if (f.kind === 'barricade') {
    g.fillStyle = '#92400e';
    g.fillRect(x + 4, y + 10, T - 8, 9);
    g.fillRect(x + 4, y + 26, T - 8, 9);
    g.fillRect(x + 4, y + 40, T - 8, 8);
  } else {
    g.fillStyle = '#854d0e'; g.fillRect(x + p, y + p, w, h);
    g.strokeStyle = '#451a03'; g.lineWidth = 2;
    g.strokeRect(x + p, y + p, w, h);
    g.beginPath(); g.moveTo(x + p, y + p); g.lineTo(x + p + w, y + p + h); g.stroke();
  }

  // 아이템이 남아 있으면 은은한 황금 테두리 펄스
  if (f.items.length) {
    const a = 0.55 + Math.sin(now * 0.006) * 0.35;
    g.strokeStyle = `rgba(250, 204, 21, ${a})`;
    g.lineWidth = 2.5;
    g.strokeRect(x + p - 1, y + p - 1, w + 2, h + 2);
  }
}

const IMG = {"thumb": "data:image/webp;base64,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", "survivor": "data:image/webp;base64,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", "zombie": "data:image/webp;base64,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", "car": "data:image/webp;base64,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"};

const CSS = `
#app:has(.pz-root){max-width:none!important;width:100%!important}
#play:has(.pz-root){padding:6px 10px!important}
#play:has(.pz-root) .scorebar{margin:4px 0 6px!important}
.pz-root{position:relative;flex:1;min-height:0;width:100%;height:100%;border-radius:12px;overflow:hidden;background:#0c1017;border:2px solid #2e3748;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;color:#f1f5f9}
.pz-cv{display:block;width:100%;height:100%;cursor:crosshair}

.pz-left{position:absolute;top:10px;left:10px;width:236px;max-height:calc(100% - 54px);display:flex;flex-direction:column;gap:8px}
.pz-panel{background:rgba(15,20,32,.86);border:1.5px solid #3c4863;border-radius:10px;padding:8px;backdrop-filter:blur(5px);display:flex;flex-direction:column;gap:5px;max-height:48%;overflow:hidden}
.pz-ph{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#fde68a;border-bottom:1px solid #2e3748;padding-bottom:4px}
.pz-ph span{font-size:11px;color:#94a3b8}
.pz-equip{font-size:11.5px;display:flex;flex-direction:column;gap:2px;color:#e2e8f0;background:rgba(30,41,59,.72);padding:5px 7px;border-radius:6px}
.pz-equip small{color:#fca5a5;margin-left:4px}
.pz-list{overflow-y:auto;display:flex;flex-direction:column;gap:4px;max-height:145px}
.pz-item{display:flex;align-items:center;justify-content:space-between;gap:5px;font-size:11.5px;background:rgba(30,41,59,.78);padding:4px 6px;border-radius:6px}
.pz-item small{color:#94a3b8}
.pz-item button{padding:3px 7px;border-radius:5px;background:#3b82f6;color:#fff;font-size:11px;font-weight:700;cursor:pointer;flex:none}
.pz-empty{font-size:11px;color:#64748b;text-align:center;padding:8px 0}

.pz-clock{position:absolute;top:10px;left:50%;transform:translateX(-50%);background:rgba(15,20,32,.88);border:1.5px solid #3c4863;
  border-radius:10px;padding:6px 14px;text-align:center;pointer-events:none;min-width:250px;max-width:44%}
.pz-ctop{display:flex;justify-content:center;align-items:center;gap:10px}
.pz-ctop b{font-size:13px;color:#fde68a}
.pz-ctop span{font-size:11.5px;color:#93c5fd;font-weight:700}
.pz-bars{display:flex;gap:6px;justify-content:center;margin:4px 0 2px}
.pz-bars span{display:flex;align-items:center;gap:3px;font-size:10.5px;width:54px;background:#0f172a;padding:1px 4px;border-radius:99px;position:relative;overflow:hidden}
.pz-bars i{position:absolute;left:0;top:0;bottom:0;opacity:.45;z-index:0}
.pz-clock small{display:block;font-size:11px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.pz-right{position:absolute;top:10px;right:10px;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.pz-moodles{display:flex;flex-direction:column;gap:6px}
.pz-md{width:38px;height:38px;border-radius:50%;background:rgba(15,20,32,.92);border:2.5px solid #ef4444;display:grid;place-items:center;font-size:19px;box-shadow:0 3px 8px #0008}
.pz-md.ok{border-color:#22c55e}
.pz-quick{display:flex;flex-direction:column;gap:5px;align-items:flex-end}
.pz-qb{padding:7px 11px;border-radius:8px;border:1.5px solid #fff4;color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 3px 8px #0008}
.pz-qb.wash{background:#0284c7}.pz-qb.drink{background:#0ea5e9}.pz-qb.sleep{background:#7c3aed}.pz-qb.furn{background:#d97706}.pz-qb.esc{background:#16a34a}

.pz-help{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);display:flex;gap:12px;flex-wrap:wrap;justify-content:center;
  background:rgba(15,20,30,.85);border:1px solid #334155;border-radius:99px;padding:5px 14px;font-size:11px;color:#cbd5e1;pointer-events:none;white-space:nowrap}
.pz-help b{color:#fde68a}
@media(max-width:760px){.pz-left{width:175px}.pz-clock{display:none}.pz-help{font-size:10px;gap:6px}}
`;
