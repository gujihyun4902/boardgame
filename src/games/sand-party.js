// 보물 탈환 대작전: 2~3명이 한 팀이 되어 룰렛으로 미니게임을 고르고,
// 6가지 아케이드 미니게임과 3명의 스테이지 보스를 협동으로 무찔러 빼앗긴 보물을 되찾는 실시간 협동 게임이에요.
//  - 스테이지 1(항구 마을) → 스테이지 2(신비의 호수) → 스테이지 3(황금 유적)
//  - 각 스테이지: 미니게임 2개(룰렛 선택) + 스테이지 보스전 1개
//  - 미니게임 6종: 모자 속 보물 찾기 / 사라진 UFO / 물고기 댄스파티 / 팥빙수 만들기 / 두더지 망치 / 푸시맨
//  - 보스전 3종: 강철 거인(벽 밀기) / 로프 마술사(밧줄 풀기) / 대왕 상어(보물 결전)
// 규칙은 화면과 상관없는 순수 함수로 써요 (docs/게임-만들기.md 6번).

const MAX_HP = 5;
const FACES = ['#ff7a59', '#5b7cff', '#4fcfa6'];

// 결정론적 난수 (상태 s.seed를 갱신해서 모든 기기가 같은 결과를 만들어요)
function nextRand(s) {
  s.seed = (Math.imul(s.seed | 0, 1664525) + 1013904223) >>> 0;
  return (s.seed >>> 8) / 16777216;
}
function randInt(s, n) { return Math.floor(nextRand(s) * n); }
function shuffleS(s, arr) {
  const b = arr.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const STAGES = [
  { id: 0, name: '항구 마을', enemy: '항구 도적단', boss: '강철 거인', bossKey: 'wall', color: '#2b6cb0', bg: '#e8f4fd' },
  { id: 1, name: '신비의 호수', enemy: '잠수 도적단', boss: '로프 마술사', bossKey: 'rope', color: '#1e7e68', bg: '#e6f7f2' },
  { id: 2, name: '황금 유적', enemy: '유적 마법단', boss: '대왕 상어', bossKey: 'shark', color: '#b45309', bg: '#fef3dc' },
];

const MINIGAMES = [
  { id: 'hat', name: '모자 속 보물', icon: '🎩', sub: '보물이 든 모자를 눈으로 쫓아 맞혀요!' },
  { id: 'ufo', name: '사라진 UFO', icon: '🛸', sub: '번쩍 나타났다 숨은 UFO를 모두 찾아요!' },
  { id: 'fish', name: '물고기 파티', icon: '🐟', sub: '맨 앞에 있는 물고기부터 차례로 눌러요!' },
  { id: 'bingsu', name: '팥빙수 달인', icon: '🍧', sub: '얼음을 갈고 주문대로 토핑을 올려요!' },
  { id: 'hammer', name: '두더지 망치', icon: '🔨', sub: '폭탄은 피하고 도적만 쾅쾅 내려쳐요!' },
  { id: 'push', name: '푸시맨 창고', icon: '📦', sub: '상자를 별 표시 칸까지 함께 밀어 넣어요!' },
];

const TOPPINGS = [
  { id: 'redbean', name: '단팥', color: '#6b2d2d', emoji: '🫘' },
  { id: 'tteok', name: '인절미', color: '#e6b85c', emoji: '🍡' },
  { id: 'milk', name: '연유', color: '#fff8e7', emoji: '🥛' },
  { id: 'berry', name: '딸기', color: '#e63946', emoji: '🍓' },
];

// 검증된 4x4 푸시맨 퍼즐들: 상자를 상하좌우 버튼으로 1칸씩 밀어 목표(goals)에 넣어요
const PUSH_LEVELS = [
  { walls: [5, 10], goals: [3, 12], boxes: [1, 14] },
  { walls: [6, 9], goals: [0, 15], boxes: [2, 13] },
  { walls: [5, 6], goals: [3, 15], boxes: [1, 13] },
  { walls: [9, 10], goals: [0, 12], boxes: [2, 14] },
];

const copy = (s) => JSON.parse(JSON.stringify(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 미니게임 상태 생성기 ----------
function initMini(s, id) {
  const n = s.n;
  const lv = s.stage + 1; // 1~3
  if (id === 'hat') {
    const count = lv >= 2 ? 4 : 3;
    const startBall = randInt(s, count);
    const swaps = [];
    let pos = startBall;
    const swapCount = 4 + lv;
    for (let k = 0; k < swapCount; k++) {
      const a = randInt(s, count);
      let b = randInt(s, count - 1);
      if (b >= a) b++;
      swaps.push([a, b]);
      if (pos === a) pos = b;
      else if (pos === b) pos = a;
    }
    return {
      id, count, startBall, swaps, answer: pos,
      picks: Array(n).fill(-1),
      wrongTries: 0,
    };
  }
  if (id === 'ufo') {
    const total = 3 + (lv >= 3 ? 1 : 0);
    const cells = shuffleS(s, Array.from({ length: 16 }, (_, i) => i)).slice(0, total);
    return {
      id, targets: cells, found: [], wrong: [],
    };
  }
  if (id === 'fish') {
    // 5~6마리 물고기를 겹치게 배치해요. z가 클수록 앞(위)에 있어요.
    const count = 5 + (lv >= 3 ? 1 : 0);
    const colors = ['#ff6b6b', '#4ecdc4', '#ffd166', '#5b7cff', '#c77dff', '#ff9f1c'];
    const pos = shuffleS(s, [
      { x: 46, y: 42 }, { x: 56, y: 48 }, { x: 42, y: 54 },
      { x: 54, y: 38 }, { x: 48, y: 58 }, { x: 38, y: 46 },
    ]).slice(0, count);
    const cols = shuffleS(s, colors).slice(0, count);
    const fishes = pos.map((pt, i) => ({
      id: i, x: pt.x, y: pt.y, color: cols[i], z: i, cleared: false,
      flip: i % 2 === 1,
    }));
    return { id, fishes };
  }
  if (id === 'bingsu') {
    const iceGoal = 8 + n * 2; // 2명: 12, 3명: 14
    const orderLen = 3 + (lv >= 2 ? 1 : 0);
    const order = [];
    for (let i = 0; i < orderLen; i++) order.push(randInt(s, TOPPINGS.length));
    return { id, ice: 0, iceGoal, order, step: 0 };
  }
  if (id === 'hammer') {
    const goal = 5 + n; // 2명: 7, 3명: 8
    const wave = makeMoleWave(s, lv);
    return { id, hits: 0, goal, wave, waveNo: 1 };
  }
  if (id === 'push') {
    const pick = PUSH_LEVELS[randInt(s, PUSH_LEVELS.length)];
    return {
      id,
      walls: pick.walls.slice(),
      goals: pick.goals.slice(),
      boxes: pick.boxes.slice(),
      sel: 0,
      moves: 0,
    };
  }
  return { id };
}

function makeMoleWave(s, lv) {
  // 9칸 중 2~3칸은 적(1), 1~2칸은 폭탄(-1), 나머지는 빈칸(0)
  const cells = Array(9).fill(0);
  const idx = shuffleS(s, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const foes = 2 + (lv >= 2 ? 1 : 0);
  const bombs = 1 + (lv >= 3 ? 1 : 0);
  for (let i = 0; i < foes; i++) cells[idx[i]] = 1;
  for (let i = foes; i < foes + bombs; i++) cells[idx[i]] = -1;
  return cells;
}

function initBoss(s) {
  const st = STAGES[s.stage];
  const n = s.n;
  if (st.bossKey === 'wall') {
    return { key: 'wall', pos: 45, goal: 100, pushStep: n === 2 ? 9 : 7, bossPush: 4, taps: 0 };
  }
  if (st.bossKey === 'rope') {
    const goal = 10 + n * 3;
    return { key: 'rope', prog: 0, goal, want: 0 }; // want: 0(왼), 1(오른)
  }
  // shark final boss
  const maxHp = 10 + n * 2;
  return { key: 'shark', hp: maxHp, maxHp, weak: randInt(s, 3), guard: false, turn: 0 };
}

// ---------- 푸시맨 유틸 ----------
function canPushBox(m, bi, dr, dc) {
  const pos = m.boxes[bi];
  const r = Math.floor(pos / 4), c = pos % 4;
  const nr = r + dr, nc = c + dc;
  if (nr < 0 || nr >= 4 || nc < 0 || nc >= 4) return -1;
  const np = nr * 4 + nc;
  if (m.walls.includes(np) || m.boxes.includes(np)) return -1;
  return np;
}

// 푸시맨 BFS로 다음 최단 이동 찾기 (데구리 봇용)
function findPushStep(m) {
  const goalKey = m.goals.slice().sort((a, b) => a - b).join(',');
  const start = m.boxes.slice();
  const seen = new Set([start.slice().sort((a, b) => a - b).join(',')]);
  const q = [{ boxes: start, first: null }];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let guard = 0;
  while (q.length && guard++ < 400) {
    const cur = q.shift();
    if (cur.boxes.slice().sort((a, b) => a - b).join(',') === goalKey) return cur.first;
    for (let bi = 0; bi < cur.boxes.length; bi++) {
      const r = Math.floor(cur.boxes[bi] / 4), c = cur.boxes[bi] % 4;
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= 4 || nc < 0 || nc >= 4) continue;
        const np = nr * 4 + nc;
        if (m.walls.includes(np) || cur.boxes.includes(np)) continue;
        const nb = cur.boxes.slice();
        nb[bi] = np;
        const k = nb.slice().sort((a, b) => a - b).join(',');
        if (seen.has(k)) continue;
        seen.add(k);
        q.push({ boxes: nb, first: cur.first || { bi, dr, dc } });
      }
    }
  }
  return null;
}

// ---------- 스테이지 진행 처리 ----------
function clearEncounter(s, p, bonusPts, note) {
  s.score += bonusPts;
  s.contrib[p] = (s.contrib[p] || 0) + bonusPts;
  s.combo += 1;
  s.clearedCount += 1;
  if (s.phase === 'mini') {
    s.stageMiniDone += 1;
    s.phase = 'banner';
    s.banner = { kind: 'win', title: '미니게임 클리어!', sub: note || '적을 물리쳤어!', next: s.stageMiniDone >= 2 ? 'boss' : 'roulette' };
  } else if (s.phase === 'boss') {
    const st = STAGES[s.stage];
    if (s.stage >= STAGES.length - 1) {
      // 최종 승리!
      s.score += s.hp * 150;
      s.over = true;
      s.won = true;
      s.phase = 'over';
      s.banner = { kind: 'win', title: '황금 보물 탈환 성공!', sub: `${st.boss}까지 모두 무찔렀어!` };
    } else {
      s.stage += 1;
      s.stageMiniDone = 0;
      s.phase = 'banner';
      s.banner = { kind: 'boss', title: `${st.boss} 격파!`, sub: `다음 구역: ${STAGES[s.stage].name}!`, next: 'roulette' };
    }
  }
}

function hurtTeam(s, note) {
  s.hp = Math.max(0, s.hp - 1);
  s.combo = 0;
  s.ev = { k: s.ev.k + 1, type: 'hurt', note };
  if (s.hp <= 0) {
    s.over = true;
    s.won = false;
    s.phase = 'over';
    s.banner = { kind: 'lose', title: '보물 탈환 실패…', sub: '팀 하트가 모두 떨어졌어!' };
  }
}

// ---------- 메인 게임 객체 ----------
export default {
  id: 'treasure-rush',
  name: '보물 탈환 대작전',
  desc: '2~3명이 한 팀이 되어 룰렛 미니게임 6종과 보스 3명을 협동으로 무찌르는 오락실 액션 게임이에요!',
  author: '탐험대',
  minutes: '5분',
  players: { min: 2, max: 3 },
  rules: [
    '2~3명이 한 팀이 되어 도적단에게 빼앗긴 황금 보물을 되찾아요.',
    '총 3개 스테이지마다 룰렛으로 미니게임 2개를 클리어한 뒤 보스와 결전을 벌여요.',
    '팀원 모두가 동시에 움직여 협동할 수 있어요! (모자 찾기·UFO·물고기·팥빙수·두더지 망치·푸시맨)',
    '실수하거나 오답을 내면 팀 하트가 1개 줄어들어요. 하트 5개가 다 떨어지기 전에 최종 보스 대왕 상어를 무찌르면 모두 승리해요!',
  ],
  score: { label: '탈환 점수', order: 'high', format: (v) => v + '점' },
  thumb() { return thumbSvg(); },

  setup(n, rng) {
    const seed = Math.floor(rng() * 0x7fffffff) || 123456;
    const s = {
      n,
      seed,
      hp: MAX_HP,
      maxHp: MAX_HP,
      stage: 0,
      stageMiniDone: 0,
      clearedCount: 0,
      score: 0,
      combo: 0,
      contrib: Array(n).fill(0),
      pool: [],
      rouletteIdx: 0,
      phase: 'roulette', // 'roulette' | 'mini' | 'boss' | 'banner' | 'over'
      mini: null,
      boss: null,
      banner: null,
      over: false,
      won: false,
      ev: { k: 0, type: 'start', note: '도적단이 보물을 훔쳐 갔어! 룰렛을 멈춰 출동하자!' },
    };
    s.pool = shuffleS(s, MINIGAMES.map((m) => m.id));
    return s;
  },

  current(s) {
    if (s.over) return -1;
    return 0;
  },

  actors(s) {
    if (s.over) return [];
    return Array.from({ length: s.n }, (_, i) => i);
  },

  play(s, p, a) {
    if (s.over || !a || !Number.isInteger(p) || p < 0 || p >= s.n) return null;
    const ns = copy(s);
    const k = ns.ev.k + 1;

    // 1. 룰렛 멈추기 -> 미니게임 진입
    if (ns.phase === 'roulette') {
      if (a.t !== 'spin') return null;
      const pickIdx = Number.isInteger(a.i) && a.i >= 0 && a.i < ns.pool.length ? a.i : randInt(ns, ns.pool.length);
      const miniId = ns.pool.splice(pickIdx, 1)[0];
      if (!ns.pool.length) ns.pool = shuffleS(ns, MINIGAMES.map((m) => m.id));
      ns.mini = initMini(ns, miniId);
      ns.phase = 'mini';
      const meta = MINIGAMES.find((m) => m.id === miniId);
      ns.ev = { k, type: 'mini_start', p, miniId, note: `${meta.icon} ${meta.name} 시작!` };
      return ns;
    }

    // 2. 클리어 배너 -> 다음 단계 진입
    if (ns.phase === 'banner') {
      if (a.t !== 'next') return null;
      const nxt = ns.banner?.next || 'roulette';
      ns.banner = null;
      if (nxt === 'boss') {
        ns.phase = 'boss';
        ns.boss = initBoss(ns);
        ns.ev = { k, type: 'boss_start', p, note: `보스 ${STAGES[ns.stage].boss} 등장!` };
      } else {
        ns.phase = 'roulette';
        ns.mini = null;
        ns.boss = null;
        ns.ev = { k, type: 'roulette', p, note: '다음 미니게임을 룰렛으로 골라!' };
      }
      return ns;
    }

    // 3. 미니게임 액션
    if (ns.phase === 'mini' && ns.mini) {
      const m = ns.mini;

      // 3-1. 모자 속 보물 찾기
      if (m.id === 'hat' && a.t === 'hat') {
        const i = a.i;
        if (!Number.isInteger(i) || i < 0 || i >= m.count) return null;
        if (m.picks[p] !== -1) return null;
        m.picks[p] = i;
        if (i === m.answer) {
          ns.ev = { k, type: 'good', p, note: '정답 모자 발견!' };
          clearEncounter(ns, p, 200 + ns.combo * 30, '숨겨진 황금 동전을 찾아냈어!');
        } else {
          m.wrongTries += 1;
          hurtTeam(ns, '빈 모자였어! 다시 찾아봐!');
          if (!ns.over && m.picks.every((v) => v !== -1)) {
            // 모두 틀렸으면 픽 초기화해서 재도전 가능하게
            m.picks = Array(ns.n).fill(-1);
          }
        }
        return ns;
      }

      // 3-2. 사라진 UFO
      if (m.id === 'ufo' && a.t === 'ufo') {
        const i = a.i;
        if (!Number.isInteger(i) || i < 0 || i >= 16) return null;
        if (m.found.includes(i) || m.wrong.includes(i)) return null;
        if (m.targets.includes(i)) {
          m.found.push(i);
          ns.contrib[p] += 50;
          ns.ev = { k, type: 'good', p, note: `UFO 포획! (${m.found.length}/${m.targets.length})` };
          if (m.found.length >= m.targets.length) {
            clearEncounter(ns, p, 220 + ns.combo * 30, '숨어 있던 UFO를 모두 잡았어!');
          }
        } else {
          m.wrong.push(i);
          hurtTeam(ns, '거긴 구름뿐이야! 잘 기억해 봐!');
        }
        return ns;
      }

      // 3-3. 물고기 댄스파티 (맨 앞 물고기 찾기)
      if (m.id === 'fish' && a.t === 'fish') {
        const fid = a.i;
        const target = m.fishes.find((f) => f.id === fid && !f.cleared);
        if (!target) return null;
        const topZ = Math.max(...m.fishes.filter((f) => !f.cleared).map((f) => f.z));
        if (target.z === topZ) {
          target.cleared = true;
          ns.contrib[p] += 40;
          const rem = m.fishes.filter((f) => !f.cleared).length;
          ns.ev = { k, type: 'good', p, note: rem ? `좋아! ${rem}마리 남았어!` : '모든 물고기 정리 완료!' };
          if (rem === 0) clearEncounter(ns, p, 220 + ns.combo * 30, '물고기 댄스파티 대성공!');
        } else {
          hurtTeam(ns, '그 물고기는 뒤에 가려져 있어!');
        }
        return ns;
      }

      // 3-4. 팥빙수 만들기
      if (m.id === 'bingsu') {
        if (a.t === 'ice') {
          if (m.ice >= m.iceGoal) return null;
          m.ice = Math.min(m.iceGoal, m.ice + 1);
          ns.contrib[p] += 15;
          ns.ev = { k, type: 'good', p, note: m.ice >= m.iceGoal ? '얼음 완성! 이제 토핑을 올려!' : `얼음 가는 중! (${m.ice}/${m.iceGoal})` };
          return ns;
        }
        if (a.t === 'top') {
          if (m.ice < m.iceGoal) return null;
          const ti = a.i;
          if (!Number.isInteger(ti) || ti < 0 || ti >= TOPPINGS.length) return null;
          if (ti === m.order[m.step]) {
            m.step += 1;
            ns.contrib[p] += 40;
            ns.ev = { k, type: 'good', p, note: `${TOPPINGS[ti].name} 올렸어!` };
            if (m.step >= m.order.length) {
              clearEncounter(ns, p, 240 + ns.combo * 30, '시원한 특제 팥빙수 완성!');
            }
          } else {
            hurtTeam(ns, `앗, 지금 올릴 토핑은 ${TOPPINGS[m.order[m.step]].name}이야!`);
          }
          return ns;
        }
      }

      // 3-5. 두더지 망치
      if (m.id === 'hammer' && a.t === 'whack') {
        const i = a.i;
        if (!Number.isInteger(i) || i < 0 || i >= 9) return null;
        const val = m.wave[i];
        if (val === 0) return null;
        if (val === 1) {
          m.wave[i] = 0;
          m.hits += 1;
          ns.contrib[p] += 35;
          ns.ev = { k, type: 'good', p, note: `쾅! 도적 격퇴 (${m.hits}/${m.goal})` };
          if (m.hits >= m.goal) {
            clearEncounter(ns, p, 230 + ns.combo * 30, '도적 두더지들을 몽땅 혼내줬어!');
          } else if (!m.wave.includes(1)) {
            m.waveNo += 1;
            m.wave = makeMoleWave(ns, ns.stage + 1);
          }
        } else if (val === -1) {
          m.wave[i] = 0;
          hurtTeam(ns, '으악! 폭탄을 때려 버렸어!');
        }
        return ns;
      }

      // 3-6. 푸시맨 창고
      if (m.id === 'push') {
        if (a.t === 'sel') {
          if (!Number.isInteger(a.bi) || a.bi < 0 || a.bi >= m.boxes.length) return null;
          m.sel = a.bi;
          ns.ev = { k, type: 'step', p, note: `${a.bi + 1}번 상자 선택!` };
          return ns;
        }
        if (a.t === 'move') {
          const bi = Number.isInteger(a.bi) ? a.bi : m.sel;
          const dr = a.dr | 0, dc = a.dc | 0;
          if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
          if (bi < 0 || bi >= m.boxes.length) return null;
          const np = canPushBox(m, bi, dr, dc);
          if (np < 0) return null;
          m.boxes[bi] = np;
          m.sel = bi;
          m.moves += 1;
          ns.contrib[p] += 20;
          ns.ev = { k, type: 'good', p, note: '상자를 밀었어!' };
          const done = m.goals.every((g) => m.boxes.includes(g));
          if (done) {
            clearEncounter(ns, p, 250 + ns.combo * 30, '모든 보물 상자를 제자리에 넣었어!');
          }
          return ns;
        }
      }
      return null;
    }

    // 4. 보스전 액션
    if (ns.phase === 'boss' && ns.boss) {
      const b = ns.boss;

      // 4-1. 강철 거인: 벽 밀기 대결
      if (b.key === 'wall' && a.t === 'push_wall') {
        b.taps += 1;
        // 3번 밀 때마다 거인이 살짝 반격해요
        const counter = b.taps % 3 === 0 ? b.bossPush : 0;
        b.pos = Math.min(b.goal, Math.max(15, b.pos + b.pushStep - counter));
        ns.contrib[p] += 25;
        ns.ev = { k, type: 'good', p, note: counter ? '거인이 버티고 있어! 더 세게 밀어!' : '으쌰! 벽을 밀어붙여!' };
        if (b.pos >= b.goal) {
          clearEncounter(ns, p, 400, '강철 거인을 벽 너머로 밀어냈어!');
        }
        return ns;
      }

      // 4-2. 로프 마술사: 밧줄 좌우 흔들어 풀기
      if (b.key === 'rope' && a.t === 'shake') {
        const dir = a.dir;
        if (dir !== 0 && dir !== 1) return null;
        if (dir === b.want) {
          b.prog += 1;
          b.want = 1 - b.want;
          ns.contrib[p] += 25;
          ns.ev = { k, type: 'good', p, note: `밧줄이 풀리고 있어! (${b.prog}/${b.goal})` };
          if (b.prog >= b.goal) {
            clearEncounter(ns, p, 450, '밧줄을 완벽하게 풀어내고 로프 마술사를 제압했어!');
          }
        } else {
          hurtTeam(ns, `반대쪽으로 흔들어야 해! (${b.want === 0 ? '◀ 왼쪽' : '▶ 오른쪽'})`);
        }
        return ns;
      }

      // 4-3. 최종 보스: 대왕 상어
      if (b.key === 'shark' && a.t === 'strike') {
        const lane = a.lane;
        if (!Number.isInteger(lane) || lane < 0 || lane > 2) return null;
        if (lane === b.weak) {
          b.hp = Math.max(0, b.hp - 1);
          b.turn += 1;
          b.weak = randInt(ns, 3);
          ns.contrib[p] += 40;
          ns.ev = { k, type: 'good', p, note: `대왕 상어 명중! 남은 체력 ${b.hp}` };
          if (b.hp <= 0) {
            clearEncounter(ns, p, 600, '대왕 상어를 물리치고 황금 보물을 되찾았어!');
          }
        } else {
          hurtTeam(ns, '빗나갔어! 반짝이는 약점을 노려!');
        }
        return ns;
      }
    }

    return null;
  },

  result(s) {
    if (!s.over) return null;
    const winners = s.won ? Array.from({ length: s.n }, (_, i) => i) : [];
    const scores = Array(s.n).fill(s.score);
    return { winners, scores };
  },

  points(s, i) {
    return (s.contrib[i] || 0) + '점';
  },

  detail(s, i) {
    return `<p class="small">팀 기여 점수: <b>${s.contrib[i] || 0}점</b><br>팀 총점: <b>${s.score}점</b> · 남은 하트: ${'❤️'.repeat(s.hp)}</p>`;
  },

  // 데구리 팀원 AI: 실시간 협동 플레이!
  botKey(s, p) {
    if (s.phase === 'mini' && s.mini) {
      const m = s.mini;
      if (m.id === 'hat') return `hat:${s.clearedCount}:${m.picks[p]}`;
      if (m.id === 'ufo') return `ufo:${s.clearedCount}:${m.found.length}`;
      if (m.id === 'fish') return `fish:${s.clearedCount}:${m.fishes.filter((f) => f.cleared).length}`;
      if (m.id === 'bingsu') return `bin:${s.clearedCount}:${m.ice}:${m.step}`;
      if (m.id === 'hammer') return `ham:${s.clearedCount}:${m.hits}`;
      if (m.id === 'push') return `push:${s.clearedCount}:${m.moves}`;
    }
    if (s.phase === 'boss' && s.boss) {
      return `boss:${s.stage}:${s.boss.taps || s.boss.prog || s.boss.turn || 0}`;
    }
    return `${s.phase}:${s.stage}:${s.clearedCount}:${s.ev.k}`;
  },

  botDelay(s, p, r) {
    if (s.phase === 'banner') return 1800 + r() * 600;
    if (s.phase === 'roulette') return 1500 + p * 400 + r() * 600;
    if (s.phase === 'mini' && s.mini) {
      if (s.mini.id === 'hat') return 3600 + p * 400 + r() * 800; // 모자 섞기 애니메이션 뒤 선택
      if (s.mini.id === 'ufo') return 2200 + p * 500 + r() * 900; // UFO 숨은 뒤 선택
      if (s.mini.id === 'bingsu') return s.mini.ice < s.mini.iceGoal ? 650 + r() * 550 : 1200 + r() * 700;
      if (s.mini.id === 'hammer') return 950 + r() * 750;
      if (s.mini.id === 'push') return 1300 + r() * 700;
      return 1400 + r() * 800;
    }
    if (s.phase === 'boss') return 750 + r() * 550;
    return 1000;
  },

  bot(s, p, r) {
    if (s.over) return null;
    if (s.phase === 'roulette') {
      return { t: 'spin', i: Math.floor(r() * s.pool.length) };
    }
    if (s.phase === 'banner') {
      return { t: 'next' };
    }
    if (s.phase === 'mini' && s.mini) {
      const m = s.mini;
      if (m.id === 'hat') {
        if (m.picks[p] !== -1) return null;
        // 85% 확률로 정답, 가끔 실수
        if (r() < 0.88) return { t: 'hat', i: m.answer };
        const wrong = Array.from({ length: m.count }, (_, i) => i).filter((i) => i !== m.answer);
        return { t: 'hat', i: wrong[Math.floor(r() * wrong.length)] };
      }
      if (m.id === 'ufo') {
        const rem = m.targets.filter((c) => !m.found.includes(c));
        if (!rem.length) return null;
        return { t: 'ufo', i: rem[Math.floor(r() * rem.length)] };
      }
      if (m.id === 'fish') {
        const alive = m.fishes.filter((f) => !f.cleared);
        if (!alive.length) return null;
        const top = alive.reduce((a, b) => (b.z > a.z ? b : a));
        return { t: 'fish', i: top.id };
      }
      if (m.id === 'bingsu') {
        if (m.ice < m.iceGoal) return { t: 'ice' };
        return { t: 'top', i: m.order[m.step] };
      }
      if (m.id === 'hammer') {
        const foes = m.wave.map((v, i) => (v === 1 ? i : -1)).filter((i) => i >= 0);
        if (!foes.length) return null;
        return { t: 'whack', i: foes[Math.floor(r() * foes.length)] };
      }
      if (m.id === 'push') {
        const step = findPushStep(m);
        if (step) return { t: 'move', bi: step.bi, dr: step.dr, dc: step.dc };
        // fallback: 아무 유효한 이동
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let bi = 0; bi < m.boxes.length; bi++) {
          for (const [dr, dc] of dirs) {
            if (canPushBox(m, bi, dr, dc) >= 0) return { t: 'move', bi, dr, dc };
          }
        }
        return null;
      }
    }
    if (s.phase === 'boss' && s.boss) {
      const b = s.boss;
      if (b.key === 'wall') return { t: 'push_wall' };
      if (b.key === 'rope') return { t: 'shake', dir: b.want };
      if (b.key === 'shark') return { t: 'strike', lane: b.weak };
    }
    return null;
  },

  // ---------- 화면 (View) ----------
  view(ctx) {
    ctx.theme({
      '--bg': '#f4c96b',
      '--check': 'rgba(255,255,255,0.22)',
      '--card': '#fff9ec',
      '--ink': '#1e2438',
      '--soft': '#5b5243',
      '--shade': '#b88228',
      '--chip': '#ffe599',
      '--line': '#e7dcc5',
      '--accent': '#ff5e57',
      '--on': '#ffd166',
    });

    ctx.board.innerHTML = `<style>${CSS}</style>
      <div class="tr-wrap">
        <div class="tr-hud">
          <div class="tr-stage"><b data-st></b><span data-sub></span></div>
          <div class="tr-hp" data-hp></div>
          <div class="tr-sc"><small>팀 점수</small><b data-sc>0</b></div>
        </div>
        <div class="tr-arena" data-arena></div>
        <div class="tr-feed">
          <div class="tr-bot">${ctx.kit.mascot(2.3, 'smile')}</div>
          <div class="tr-say" data-say>출동 준비 완료!</div>
        </div>
      </div>`;

    const elSt = ctx.board.querySelector('[data-st]');
    const elSub = ctx.board.querySelector('[data-sub]');
    const elHp = ctx.board.querySelector('[data-hp]');
    const elSc = ctx.board.querySelector('[data-sc]');
    const elArena = ctx.board.querySelector('[data-arena]');
    const elSay = ctx.board.querySelector('[data-say]');

    let lastEvK = -1;
    let lastMiniKey = '';
    let rouletteTimer = null;
    let rouletteTick = 0;
    let hatLocked = false;
    let ufoRevealed = false;
    let curState = null;

    function clearTimers() {
      if (rouletteTimer) { clearInterval(rouletteTimer); rouletteTimer = null; }
    }

    function renderRoulette(s) {
      const st = STAGES[s.stage];
      const items = s.pool;
      elArena.innerHTML = `
        <div class="tr-r-head">
          <div class="tr-enemy-art">${enemySvg(s.stage)}</div>
          <div class="tr-enemy-info">
            <span class="tr-badge">STAGE ${s.stage + 1} · ${st.name}</span>
            <h3>${st.enemy} 출현!</h3>
            <p>미니게임 ${s.stageMiniDone + 1} / 2 · 룰렛을 멈춰 도전하세요!</p>
          </div>
        </div>
        <div class="tr-wheel" data-wheel>
          ${items.map((id, idx) => {
            const m = MINIGAMES.find((x) => x.id === id);
            return `<div class="tr-w-item" data-wi="${idx}"><i>${m.icon}</i><b>${m.name}</b></div>`;
          }).join('')}
        </div>
        <button class="tr-bigbtn" type="button" data-spin>🎰 룰렛 멈추기!</button>`;

      const cells = [...elArena.querySelectorAll('[data-wi]')];
      const hi = () => {
        cells.forEach((c, idx) => c.classList.toggle('on', idx === (rouletteTick % cells.length)));
      };
      hi();
      clearTimers();
      rouletteTimer = setInterval(() => {
        rouletteTick = (rouletteTick + 1) % Math.max(1, cells.length);
        hi();
      }, 140);

      elArena.querySelector('[data-spin]').onclick = () => {
        ctx.sound('roll');
        ctx.send({ t: 'spin', i: rouletteTick % items.length }, { quiet: true });
      };
    }

    function renderBanner(s) {
      clearTimers();
      const b = s.banner || { kind: 'win', title: '클리어!', sub: '' };
      elArena.innerHTML = `
        <div class="tr-banner ${b.kind}">
          <div class="tr-ban-art">${b.kind === 'boss' ? trophySvg() : b.kind === 'lose' ? skullSvg() : chestSvg(false)}</div>
          <h2>${esc(b.title)}</h2>
          <p>${esc(b.sub)}</p>
          <div class="tr-ban-stat">현재 팀 점수: <b>${s.score}점</b> · 콤보 <b>${s.combo}</b></div>
          ${s.over ? '' : '<button class="tr-bigbtn" type="button" data-next>다음으로 출동! ▶</button>'}
        </div>`;
      const btn = elArena.querySelector('[data-next]');
      if (btn) btn.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'next' }, { quiet: true }); };
    }

    function renderOver(s) {
      clearTimers();
      elArena.innerHTML = `
        <div class="tr-banner ${s.won ? 'win' : 'lose'}">
          <div class="tr-ban-art">${s.won ? chestSvg(true) : skullSvg()}</div>
          <h2>${s.won ? '황금 보물 탈환 대성공!' : '보물 탈환 실패…'}</h2>
          <p>${s.won ? '팀원 모두가 힘을 합쳐 대왕 상어를 무찔렀어요!' : '하트가 다 떨어졌어요. 다시 도전해 봐요!'}</p>
          <div class="tr-ban-stat">최종 팀 점수: <b>${s.score}점</b></div>
        </div>`;
    }

    function renderMini(s, isNew) {
      clearTimers();
      const m = s.mini;
      const meta = MINIGAMES.find((x) => x.id === m.id);

      // 1. 모자 속 보물 찾기
      if (m.id === 'hat') {
        if (isNew) {
          hatLocked = true;
          // 모자 초기 위치 배열 (slotOfHat[hatId] = slotIndex)
          const slots = Array.from({ length: m.count }, (_, i) => i);
          elArena.innerHTML = `
            <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>보물이 들어간 모자를 눈으로 쫓으세요!</span></div>
            <div class="tr-hat-stage" data-hs>
              ${slots.map((i) => `<button type="button" class="tr-hat-slot" data-hi="${i}" style="--x:${(i + 0.5) * (100 / m.count)}%">
                <div class="tr-coin ${i === m.startBall ? 'show' : ''}">🪙</div>
                <div class="tr-hat-art">${hatSvg(i)}</div>
                <span class="tr-hat-num">${i + 1}</span>
              </button>`).join('')}
            </div>
            <div class="tr-hat-tip" data-htip>보물 위치 확인! 곧 섞여요…</div>`;

          const tip = elArena.querySelector('[data-htip]');
          const hatEls = [...elArena.querySelectorAll('[data-hi]')];
          // slotPos[slot] = hatElement
          const slotToEl = hatEls.slice();

          // 0.9초 뒤 동전 숨기고 섞기 시작
          ctx.later(900, () => {
            elArena.querySelectorAll('.tr-coin').forEach((c) => c.classList.remove('show'));
            tip.textContent = '섞는 중… 눈을 떼지 마세요!';
            let step = 0;
            const doSwap = () => {
              if (!curState || curState.phase !== 'mini' || curState.mini?.id !== 'hat') return;
              if (step >= m.swaps.length) {
                hatLocked = false;
                tip.textContent = '어느 모자에 보물이 있을까요? 터치하세요!';
                // 현재 화면상 슬롯 인덱스(0..count-1)를 클릭 시 전달하도록 바인딩
                slotToEl.forEach((el, slotIdx) => {
                  el.dataset.slot = String(slotIdx);
                  el.querySelector('.tr-hat-num').textContent = String(slotIdx + 1);
                  el.onclick = () => {
                    if (hatLocked) return;
                    ctx.sound('tap');
                    ctx.send({ t: 'hat', i: slotIdx }, { quiet: true });
                  };
                });
                return;
              }
              const [a, b] = m.swaps[step++];
              const elA = slotToEl[a], elB = slotToEl[b];
              slotToEl[a] = elB; slotToEl[b] = elA;
              elA.style.setProperty('--x', `${(b + 0.5) * (100 / m.count)}%`);
              elB.style.setProperty('--x', `${(a + 0.5) * (100 / m.count)}%`);
              ctx.sound('step');
              ctx.later(360, doSwap);
            };
            ctx.later(250, doSwap);
          });
        } else {
          // 오답 표시 업데이트
          const tip = elArena.querySelector('[data-htip]');
          if (tip && !hatLocked) {
            const picked = m.picks[ctx.me];
            tip.textContent = picked >= 0 ? '다른 팀원을 기다리거나 다시 골라 보세요!' : '어느 모자에 보물이 있을까요? 터치하세요!';
          }
        }
        return;
      }

      // 2. 사라진 UFO
      if (m.id === 'ufo') {
        if (isNew) {
          ufoRevealed = true;
          ctx.later(1500, () => {
            ufoRevealed = false;
            if (curState && curState.phase === 'mini' && curState.mini?.id === 'ufo') {
              drawUfoGrid(curState.mini);
            }
          });
        }
        drawUfoGrid(m);
        return;
      }

      // 3. 물고기 댄스파티
      if (m.id === 'fish') {
        const alive = m.fishes.filter((f) => !f.cleared).sort((a, b) => a.z - b.z);
        elArena.innerHTML = `
          <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>가장 앞에 있는 물고기를 차례로 누르세요! (${alive.length}마리 남음)</span></div>
          <div class="tr-pond">
            ${alive.map((f) => `
              <button type="button" class="tr-fish-btn" data-fid="${f.id}" style="left:${f.x}%;top:${f.y}%;z-index:${f.z + 2}">
                ${fishSvg(f.color, f.flip)}
              </button>`).join('')}
          </div>`;
        elArena.querySelectorAll('[data-fid]').forEach((btn) => {
          btn.onclick = () => {
            ctx.sound('tap');
            ctx.send({ t: 'fish', i: +btn.dataset.fid }, { quiet: true });
          };
        });
        return;
      }

      // 4. 팥빙수 만들기
      if (m.id === 'bingsu') {
        const pct = Math.round((m.ice / m.iceGoal) * 100);
        const iceDone = m.ice >= m.iceGoal;
        elArena.innerHTML = `
          <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>${iceDone ? '주문 순서대로 토핑을 올리세요!' : '모두 함께 버튼을 연타해 얼음을 갈아요!'}</span></div>
          <div class="tr-bin-area">
            <div class="tr-bin-bowl">${bingsuSvg(pct, m.order.slice(0, m.step))}</div>
            <div class="tr-bin-order">
              <small>토핑 주문서</small>
              <div class="tr-order-row">
                ${m.order.map((ti, idx) => `<span class="tr-ord ${idx < m.step ? 'done' : idx === m.step && iceDone ? 'now' : ''}">${TOPPINGS[ti].emoji}<em>${TOPPINGS[ti].name}</em></span>`).join('')}
              </div>
            </div>
          </div>
          ${iceDone
            ? `<div class="tr-top-btns">${TOPPINGS.map((t, idx) => `<button type="button" class="tr-top-btn" data-ti="${idx}"><i>${t.emoji}</i><b>${t.name}</b></button>`).join('')}</div>`
            : `<div class="tr-bar"><div class="tr-bar-fill" style="width:${pct}%"></div><span>얼음 ${m.ice} / ${m.iceGoal}</span></div>
               <button type="button" class="tr-bigbtn ice" data-ice>❄️ 얼음 갈기! (연타!)</button>`}`;
        const iceBtn = elArena.querySelector('[data-ice]');
        if (iceBtn) iceBtn.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'ice' }, { quiet: true }); };
        elArena.querySelectorAll('[data-ti]').forEach((btn) => {
          btn.onclick = () => { ctx.sound('flip'); ctx.send({ t: 'top', i: +btn.dataset.ti }, { quiet: true }); };
        });
        return;
      }

      // 5. 두더지 망치
      if (m.id === 'hammer') {
        elArena.innerHTML = `
          <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>도적만 쾅! 폭탄은 피하세요! (${m.hits}/${m.goal})</span></div>
          <div class="tr-mole-grid">
            ${m.wave.map((v, i) => `
              <button type="button" class="tr-hole ${v === 1 ? 'foe' : v === -1 ? 'bomb' : ''}" data-wi="${i}">
                <div class="tr-hole-in">${v === 1 ? moleSvg() : v === -1 ? bombSvg() : ''}</div>
                <div class="tr-hole-rim"></div>
              </button>`).join('')}
          </div>`;
        elArena.querySelectorAll('[data-wi]').forEach((btn) => {
          btn.onclick = () => {
            ctx.sound('tap');
            ctx.send({ t: 'whack', i: +btn.dataset.wi }, { quiet: true });
          };
        });
        return;
      }

      // 6. 푸시맨 창고
      if (m.id === 'push') {
        elArena.innerHTML = `
          <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>상자를 골라 방향 버튼으로 ★ 칸에 넣으세요!</span></div>
          <div class="tr-push-wrap">
            <div class="tr-push-grid">
              ${Array.from({ length: 16 }, (_, i) => {
                const isWall = m.walls.includes(i);
                const isGoal = m.goals.includes(i);
                const bi = m.boxes.indexOf(i);
                const cls = ['tr-pcell'];
                if (isWall) cls.push('wall');
                if (isGoal) cls.push('goal');
                if (bi >= 0) cls.push('box', bi === m.sel ? 'sel' : '');
                return `<button type="button" class="${cls.join(' ')}" data-pi="${i}" data-bi="${bi}">
                  ${isWall ? '🧱' : bi >= 0 ? `<span class="tr-crate">${isGoal ? '✨' : '📦'}</span>` : isGoal ? '⭐' : ''}
                </button>`;
              }).join('')}
            </div>
            <div class="tr-dpad">
              <div></div><button type="button" data-dir="-1,0">▲</button><div></div>
              <button type="button" data-dir="0,-1">◀</button><button type="button" class="tr-dmid" data-swap>상자<br>전환</button><button type="button" data-dir="0,1">▶</button>
              <div></div><button type="button" data-dir="1,0">▼</button><div></div>
            </div>
          </div>`;
        elArena.querySelectorAll('[data-bi]').forEach((btn) => {
          const bi = +btn.dataset.bi;
          if (bi >= 0) btn.onclick = () => { ctx.sound('tap'); ctx.send({ t: 'sel', bi }, { quiet: true }); };
        });
        elArena.querySelector('[data-swap]').onclick = () => {
          ctx.sound('tap');
          ctx.send({ t: 'sel', bi: (m.sel + 1) % m.boxes.length }, { quiet: true });
        };
        elArena.querySelectorAll('[data-dir]').forEach((btn) => {
          const [dr, dc] = btn.dataset.dir.split(',').map(Number);
          btn.onclick = () => { ctx.sound('step'); ctx.send({ t: 'move', bi: m.sel, dr, dc }, { quiet: true }); };
        });
      }
    }

    function drawUfoGrid(m) {
      const meta = MINIGAMES.find((x) => x.id === 'ufo');
      elArena.innerHTML = `
        <div class="tr-mhead"><b>${meta.icon} ${meta.name}</b><span>${ufoRevealed ? 'UFO 위치를 기억하세요! 곧 숨어요!' : `숨은 UFO를 찾으세요! (${m.found.length}/${m.targets.length})`}</span></div>
        <div class="tr-ufo-grid">
          ${Array.from({ length: 16 }, (_, i) => {
            const isT = m.targets.includes(i);
            const isF = m.found.includes(i);
            const isW = m.wrong.includes(i);
            const showUfo = (ufoRevealed && isT) || isF;
            return `<button type="button" class="tr-ucell ${showUfo ? 'show' : ''} ${isF ? 'found' : ''} ${isW ? 'wrong' : ''}" data-ui="${i}">
              ${showUfo ? ufoSvg() : isW ? '☁️' : '✦'}
            </button>`;
          }).join('')}
        </div>`;
      elArena.querySelectorAll('[data-ui]').forEach((btn) => {
        btn.onclick = () => {
          if (ufoRevealed) return;
          ctx.sound('tap');
          ctx.send({ t: 'ufo', i: +btn.dataset.ui }, { quiet: true });
        };
      });
    }

    function renderBoss(s) {
      clearTimers();
      const st = STAGES[s.stage];
      const b = s.boss;

      if (b.key === 'wall') {
        elArena.innerHTML = `
          <div class="tr-mhead boss"><b>🔥 BOSS · ${st.boss}</b><span>모두 함께 연타해서 벽을 밀어붙이세요!</span></div>
          <div class="tr-wall-stage">
            <div class="tr-wall-bar">
              <div class="tr-wall-us" style="width:${b.pos}%"><span>탐험대 💪</span></div>
              <div class="tr-wall-mid" style="left:${b.pos}%"></div>
              <div class="tr-wall-foe"><span>거인 👹</span></div>
            </div>
            <div class="tr-boss-art">${bossSvg('wall')}</div>
          </div>
          <button type="button" class="tr-bigbtn boss" data-pw>💪 힘껏 밀어라! (연타!)</button>`;
        elArena.querySelector('[data-pw]').onclick = () => {
          ctx.sound('tap');
          ctx.send({ t: 'push_wall' }, { quiet: true });
        };
        return;
      }

      if (b.key === 'rope') {
        const pct = Math.round((b.prog / b.goal) * 100);
        elArena.innerHTML = `
          <div class="tr-mhead boss"><b>🔥 BOSS · ${st.boss}</b><span>빛나는 방향을 번갈아 눌러 밧줄을 푸세요!</span></div>
          <div class="tr-boss-art">${bossSvg('rope')}</div>
          <div class="tr-bar"><div class="tr-bar-fill" style="width:${pct}%"></div><span>밧줄 풀기 ${b.prog} / ${b.goal}</span></div>
          <div class="tr-rope-btns">
            <button type="button" class="tr-rope-btn ${b.want === 0 ? 'want' : ''}" data-sh="0">◀ 왼쪽 흔들기!</button>
            <button type="button" class="tr-rope-btn ${b.want === 1 ? 'want' : ''}" data-sh="1">오른쪽 흔들기! ▶</button>
          </div>`;
        elArena.querySelectorAll('[data-sh]').forEach((btn) => {
          btn.onclick = () => {
            ctx.sound('step');
            ctx.send({ t: 'shake', dir: +btn.dataset.sh }, { quiet: true });
          };
        });
        return;
      }

      // 대왕 상어 최종 보스
      const hpPct = Math.round((b.hp / b.maxHp) * 100);
      elArena.innerHTML = `
        <div class="tr-mhead boss"><b>👑 FINAL BOSS · ${st.boss}</b><span>반짝이는 약점 칸을 빠르게 공격하세요!</span></div>
        <div class="tr-bar boss"><div class="tr-bar-fill" style="width:${hpPct}%"></div><span>대왕 상어 HP ${b.hp} / ${b.maxHp}</span></div>
        <div class="tr-boss-art">${bossSvg('shark')}</div>
        <div class="tr-shark-lanes">
          ${[0, 1, 2].map((lane) => `
            <button type="button" class="tr-lane ${b.weak === lane ? 'weak' : ''}" data-ln="${lane}">
              ${b.weak === lane ? '🎯 약점 공격!' : '🛡️ 방어 중'}
            </button>`).join('')}
        </div>`;
      elArena.querySelectorAll('[data-ln]').forEach((btn) => {
        btn.onclick = () => {
          ctx.sound('tap');
          ctx.send({ t: 'strike', lane: +btn.dataset.ln }, { quiet: true });
        };
      });
    }

    return {
      draw(s) {
        curState = s;
        const st = STAGES[s.stage];
        elSt.textContent = `STAGE ${s.stage + 1} · ${st.name}`;
        elSub.textContent = s.phase === 'boss' ? `보스전: ${st.boss}` : `${st.enemy} (${s.stageMiniDone}/2)`;
        elHp.innerHTML = Array.from({ length: s.maxHp }, (_, i) => `<span class="${i < s.hp ? 'on' : 'off'}">❤️</span>`).join('');
        elSc.textContent = s.score;

        if (s.ev.k !== lastEvK) {
          lastEvK = s.ev.k;
          if (s.ev.type === 'hurt') ctx.sound('bad');
          else if (s.ev.type === 'good') ctx.sound('good');
          else if (s.ev.type === 'boss_start') ctx.sound('roll');
          if (s.over) ctx.sound(s.won ? 'win' : 'lose');
        }

        const who = Number.isInteger(s.ev.p) && ctx.names[s.ev.p] ? `[${ctx.names[s.ev.p]}] ` : '';
        elSay.textContent = who + (s.ev.note || '힘을 합쳐 보물을 되찾자!');

        if (s.over) { renderOver(s); return; }
        if (s.phase === 'roulette') { lastMiniKey = ''; renderRoulette(s); return; }
        if (s.phase === 'banner') { lastMiniKey = ''; renderBanner(s); return; }
        if (s.phase === 'boss') { lastMiniKey = ''; renderBoss(s); return; }
        if (s.phase === 'mini' && s.mini) {
          const mk = `${s.stage}:${s.stageMiniDone}:${s.mini.id}:${s.clearedCount}`;
          const isNew = mk !== lastMiniKey;
          lastMiniKey = mk;
          renderMini(s, isNew);
        }
      },
      dispose() {
        clearTimers();
      },
    };
  },
};

// ---------- 커스텀 SVG 일러스트 ----------
function thumbSvg() {
  return `<svg viewBox="0 0 64 44" style="width:60px;height:40px">
    <rect x="2" y="2" width="60" height="40" rx="8" fill="#1b2238" stroke="#ffd166" stroke-width="2.5"/>
    <rect x="14" y="18" width="36" height="18" rx="4" fill="#b45309" stroke="#2d1a0a" stroke-width="2"/>
    <path d="M14 18 Q32 7 50 18 Z" fill="#d97706" stroke="#2d1a0a" stroke-width="2"/>
    <rect x="28" y="16" width="8" height="7" rx="2" fill="#ffd166" stroke="#2d1a0a" stroke-width="1.5"/>
    <circle cx="22" cy="11" r="2.2" fill="#fff"/>
    <circle cx="44" cy="10" r="1.8" fill="#ffd166"/>
  </svg>`;
}

function enemySvg(stage) {
  const cols = ['#e63946', '#00b4d8', '#9b5de5'];
  const c = cols[stage % 3];
  return `<svg viewBox="0 0 64 64" width="54" height="54">
    <circle cx="32" cy="36" r="22" fill="${c}" stroke="#1e2438" stroke-width="3"/>
    <path d="M12 28 Q32 10 52 28 Z" fill="#1e2438"/>
    <circle cx="24" cy="36" r="4" fill="#fff"/><circle cx="25" cy="36" r="2" fill="#1e2438"/>
    <circle cx="40" cy="36" r="4" fill="#fff"/><circle cx="39" cy="36" r="2" fill="#1e2438"/>
    <path d="M23 46 Q32 42 41 46" fill="none" stroke="#1e2438" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function hatSvg(i) {
  const cols = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261'];
  const c = cols[i % cols.length];
  return `<svg viewBox="0 0 70 58" width="64" height="54">
    <ellipse cx="35" cy="48" rx="31" ry="8" fill="${c}" stroke="#1e2438" stroke-width="3"/>
    <path d="M16 46 L21 14 Q35 6 49 14 L54 46 Z" fill="${c}" stroke="#1e2438" stroke-width="3"/>
    <rect x="18" y="34" width="34" height="8" rx="3" fill="#ffd166" stroke="#1e2438" stroke-width="2"/>
  </svg>`;
}

function ufoSvg() {
  return `<svg viewBox="0 0 56 44" width="44" height="36">
    <ellipse cx="28" cy="27" rx="22" ry="9" fill="#94a3b8" stroke="#1e2438" stroke-width="2.5"/>
    <path d="M16 24 Q28 4 40 24 Z" fill="#38bdf8" stroke="#1e2438" stroke-width="2.5"/>
    <circle cx="17" cy="28" r="2.5" fill="#fde047"/>
    <circle cx="28" cy="30" r="2.5" fill="#4ade80"/>
    <circle cx="39" cy="28" r="2.5" fill="#f472b6"/>
  </svg>`;
}

function fishSvg(color, flip) {
  return `<svg viewBox="0 0 96 64" width="92" height="62" style="transform:${flip ? 'scaleX(-1)' : 'none'}">
    <path d="M18 32 L4 14 L8 32 L4 50 Z" fill="${color}" stroke="#1e2438" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="52" cy="32" rx="34" ry="22" fill="${color}" stroke="#1e2438" stroke-width="3"/>
    <path d="M44 10 Q56 2 62 12" fill="${color}" stroke="#1e2438" stroke-width="3"/>
    <circle cx="68" cy="26" r="6" fill="#fff" stroke="#1e2438" stroke-width="2"/>
    <circle cx="70" cy="26" r="3" fill="#1e2438"/>
    <path d="M74 38 Q68 43 62 39" fill="none" stroke="#1e2438" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

function bingsuSvg(pct, doneTops) {
  const h = Math.round(14 + (pct / 100) * 34);
  const topY = 66 - h;
  return `<svg viewBox="0 0 110 92" width="110" height="92">
    <path d="M22 64 Q55 ${64 - h * 1.4} 88 64 Z" fill="#f0f9ff" stroke="#7dd3fc" stroke-width="2.5"/>
    ${doneTops.map((ti, idx) => `<circle cx="${38 + idx * 12}" cy="${topY + 12 + (idx % 2) * 5}" r="7" fill="${TOPPINGS[ti].color}" stroke="#1e2438" stroke-width="1.8"/>`).join('')}
    <path d="M16 62 L94 62 L80 84 L30 84 Z" fill="#38bdf8" stroke="#1e2438" stroke-width="3" stroke-linejoin="round"/>
    <rect x="42" y="84" width="26" height="5" rx="2.5" fill="#0284c7" stroke="#1e2438" stroke-width="2"/>
  </svg>`;
}

function moleSvg() {
  return `<svg viewBox="0 0 60 56" width="52" height="48">
    <path d="M12 52 L12 26 Q30 4 48 26 L48 52 Z" fill="#8d5524" stroke="#1e2438" stroke-width="3"/>
    <rect x="12" y="21" width="36" height="9" fill="#1e2438"/>
    <circle cx="23" cy="25" r="3" fill="#fff"/><circle cx="37" cy="25" r="3" fill="#fff"/>
    <ellipse cx="30" cy="34" rx="5" ry="3.5" fill="#ff7a59" stroke="#1e2438" stroke-width="2"/>
  </svg>`;
}

function bombSvg() {
  return `<svg viewBox="0 0 60 56" width="50" height="46">
    <path d="M32 14 Q38 4 46 8" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
    <circle cx="47" cy="8" r="4" fill="#ef4444"/>
    <circle cx="30" cy="34" r="18" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
    <circle cx="24" cy="27" r="4" fill="#475569"/>
  </svg>`;
}

function bossSvg(key) {
  if (key === 'wall') {
    return `<svg viewBox="0 0 120 82" width="116" height="78">
      <rect x="24" y="12" width="72" height="62" rx="14" fill="#ef4444" stroke="#1e2438" stroke-width="3.5"/>
      <path d="M36 32 L52 38 M84 32 L68 38" stroke="#1e2438" stroke-width="4" stroke-linecap="round"/>
      <circle cx="44" cy="42" r="4.5" fill="#fff"/><circle cx="76" cy="42" r="4.5" fill="#fff"/>
      <rect x="44" y="54" width="32" height="9" rx="3" fill="#fff" stroke="#1e2438" stroke-width="2.5"/>
    </svg>`;
  }
  if (key === 'rope') {
    return `<svg viewBox="0 0 120 82" width="116" height="78">
      <circle cx="60" cy="42" r="28" fill="#10b981" stroke="#1e2438" stroke-width="3.5"/>
      <path d="M24 34 Q60 44 96 34 M24 50 Q60 60 96 50" fill="none" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>
      <circle cx="49" cy="34" r="4.5" fill="#fff"/><circle cx="71" cy="34" r="4.5" fill="#fff"/>
      <path d="M50 48 Q60 54 70 48" fill="none" stroke="#1e2438" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 140 84" width="136" height="80">
    <path d="M20 56 Q70 2 120 56 Q70 78 20 56 Z" fill="#3b82f6" stroke="#1e2438" stroke-width="3.5"/>
    <path d="M54 18 L66 4 L76 18 Z" fill="#facc15" stroke="#1e2438" stroke-width="2.5"/>
    <circle cx="48" cy="40" r="5" fill="#fff"/><circle cx="49" cy="40" r="2.5" fill="#1e2438"/>
    <circle cx="92" cy="40" r="5" fill="#fff"/><circle cx="91" cy="40" r="2.5" fill="#1e2438"/>
    <path d="M44 55 L52 63 L60 55 L68 63 L76 55 L84 63 L92 55" fill="#fff" stroke="#1e2438" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`;
}

function chestSvg(open) {
  return `<svg viewBox="0 0 100 80" width="90" height="72">
    <rect x="14" y="34" width="72" height="36" rx="6" fill="#b45309" stroke="#1e2438" stroke-width="3"/>
    ${open
      ? `<path d="M14 34 Q50 4 86 34 Z" fill="#f59e0b" stroke="#1e2438" stroke-width="3"/>
         <circle cx="38" cy="32" r="7" fill="#fde047" stroke="#1e2438" stroke-width="2"/>
         <circle cx="52" cy="28" r="8" fill="#fde047" stroke="#1e2438" stroke-width="2"/>
         <circle cx="64" cy="33" r="6" fill="#fde047" stroke="#1e2438" stroke-width="2"/>`
      : `<path d="M14 34 Q50 14 86 34 Z" fill="#d97706" stroke="#1e2438" stroke-width="3"/>`}
    <rect x="43" y="32" width="14" height="14" rx="3" fill="#ffd166" stroke="#1e2438" stroke-width="2.5"/>
  </svg>`;
}

function trophySvg() {
  return `<svg viewBox="0 0 90 80" width="84" height="74">
    <path d="M24 14 L66 14 L60 44 Q45 58 30 44 Z" fill="#facc15" stroke="#1e2438" stroke-width="3"/>
    <rect x="40" y="50" width="10" height="14" fill="#eab308" stroke="#1e2438" stroke-width="2.5"/>
    <rect x="28" y="64" width="34" height="8" rx="3" fill="#b45309" stroke="#1e2438" stroke-width="2.5"/>
  </svg>`;
}

function skullSvg() {
  return `<svg viewBox="0 0 80 80" width="76" height="76">
    <circle cx="40" cy="36" r="24" fill="#e2e8f0" stroke="#1e2438" stroke-width="3"/>
    <circle cx="31" cy="35" r="5" fill="#1e2438"/><circle cx="49" cy="35" r="5" fill="#1e2438"/>
    <rect x="30" y="54" width="20" height="10" rx="3" fill="#e2e8f0" stroke="#1e2438" stroke-width="3"/>
  </svg>`;
}

// ---------- 전용 스타일 (.tr- 접두사) ----------
const CSS = `
.tr-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px;border-radius:16px;
  background:linear-gradient(180deg,#243054 0%,#182038 100%);color:#fff;box-shadow:inset 0 0 0 3px #0e1322;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;overflow:hidden}
.tr-hud{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;border-radius:12px;
  background:rgba(12,17,32,.7);border:2px solid rgba(255,209,102,.35)}
.tr-stage b{display:block;font-size:13px;color:#ffd166;line-height:1.2}
.tr-stage span{font-size:11px;color:#cbd5e1}
.tr-hp{display:flex;gap:2px;font-size:14px}
.tr-hp .off{opacity:.22;filter:grayscale(1)}
.tr-sc{text-align:right;line-height:1.1}
.tr-sc small{display:block;font-size:10px;color:#94a3b8}
.tr-sc b{font-size:15px;color:#4ade80}
.tr-arena{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;gap:8px;
  padding:10px;border-radius:14px;background:#fff9ec;color:#1e2438;border:3px solid #1e2438;overflow:hidden}
.tr-feed{flex:none;display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:12px;background:#fff9ec;color:#1e2438;border:2px solid #1e2438}
.tr-bot{flex:none;width:30px;height:30px;display:grid;place-items:center}
.tr-say{font-size:12.5px;font-weight:700;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.tr-r-head{display:flex;align-items:center;gap:10px;padding:8px;border-radius:12px;background:#fef3dc;border:2px solid #e7dcc5}
.tr-enemy-art{flex:none}
.tr-badge{display:inline-block;padding:2px 7px;border-radius:99px;background:#1e2438;color:#ffd166;font-size:10.5px;font-weight:800}
.tr-enemy-info h3{margin:3px 0 2px;font-size:16px}
.tr-enemy-info p{margin:0;font-size:11.5px;color:#64748b}
.tr-wheel{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;flex:1;align-content:center}
.tr-w-item{display:flex;align-items:center;gap:7px;padding:9px 8px;border-radius:10px;background:#fff;border:2px solid #cbd5e1;font-size:12.5px;transition:transform .08s,background .08s}
.tr-w-item i{font-style:normal;font-size:20px}
.tr-w-item.on{background:#ffd166;border-color:#1e2438;transform:scale(1.03);box-shadow:0 3px 0 #1e2438}

.tr-bigbtn{flex:none;width:100%;padding:13px 12px;border-radius:12px;border:3px solid #1e2438;background:#ff5e57;color:#fff;
  font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 #1e2438;transition:transform .06s}
.tr-bigbtn:active{transform:translateY(3px);box-shadow:0 1px 0 #1e2438}
.tr-bigbtn.ice{background:#0ea5e9}
.tr-bigbtn.boss{background:#ef4444}

.tr-mhead{flex:none;display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-radius:10px;background:#f1f5f9;border:2px solid #cbd5e1}
.tr-mhead.boss{background:#fee2e2;border-color:#ef4444}
.tr-mhead b{font-size:14px}
.tr-mhead span{font-size:11.5px;color:#475569}

/* 모자 찾기 */
.tr-hat-stage{flex:1;position:relative;min-height:140px;background:radial-gradient(circle at 50% 60%,#fff,#fde68a);border-radius:12px;border:2px dashed #d97706}
.tr-hat-slot{position:absolute;top:50%;left:var(--x);transform:translate(-50%,-50%);background:none;border:0;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;transition:left .3s ease-in-out;padding:4px}
.tr-coin{font-size:24px;height:26px;opacity:0;transform:translateY(10px);transition:opacity .2s,transform .2s}
.tr-coin.show{opacity:1;transform:translateY(0)}
.tr-hat-num{margin-top:2px;width:22px;height:22px;border-radius:50%;background:#1e2438;color:#ffd166;font-size:12px;font-weight:800;display:grid;place-items:center}
.tr-hat-tip{text-align:center;font-size:12.5px;font-weight:800;color:#b45309}

/* UFO */
.tr-ufo-grid{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;align-content:center}
.tr-ucell{aspect-ratio:1;border-radius:10px;border:2px solid #334155;background:#1e293b;color:#64748b;font-size:18px;
  display:grid;place-items:center;cursor:pointer;padding:0}
.tr-ucell.show{background:#0f172a;border-color:#38bdf8}
.tr-ucell.found{background:#064e3b;border-color:#34d399}
.tr-ucell.wrong{background:#450a0a;border-color:#f87171}

/* 물고기 */
.tr-pond{flex:1;position:relative;border-radius:12px;background:linear-gradient(180deg,#bae6fd,#38bdf8);border:2px solid #0284c7;overflow:hidden}
.tr-fish-btn{position:absolute;transform:translate(-50%,-50%);background:none;border:0;cursor:pointer;padding:0;transition:transform .1s}
.tr-fish-btn:active{transform:translate(-50%,-50%) scale(.92)}

/* 팥빙수 */
.tr-bin-area{flex:1;display:flex;align-items:center;justify-content:space-around;gap:8px}
.tr-bin-order{flex:1;display:flex;flex-direction:column;gap:5px}
.tr-bin-order small{font-size:11px;font-weight:800;color:#64748b}
.tr-order-row{display:flex;flex-wrap:wrap;gap:4px}
.tr-ord{display:flex;align-items:center;gap:3px;padding:4px 7px;border-radius:8px;background:#f1f5f9;border:2px solid #cbd5e1;font-size:12px;font-weight:700}
.tr-ord em{font-style:normal;font-size:11px}
.tr-ord.now{background:#fef08a;border-color:#eab308}
.tr-ord.done{background:#dcfce7;border-color:#22c55e;opacity:.6;text-decoration:line-through}
.tr-top-btns{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.tr-top-btn{padding:8px 4px;border-radius:10px;border:2px solid #1e2438;background:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}
.tr-top-btn i{font-style:normal;font-size:20px}
.tr-top-btn b{font-size:11.5px}
.tr-bar{position:relative;height:24px;border-radius:99px;background:#e2e8f0;border:2px solid #1e2438;overflow:hidden;flex:none}
.tr-bar-fill{height:100%;background:linear-gradient(90deg,#38bdf8,#22c55e);transition:width .15s}
.tr-bar.boss .tr-bar-fill{background:linear-gradient(90deg,#f97316,#ef4444)}
.tr-bar span{position:absolute;inset:0;display:grid;place-items:center;font-size:12px;font-weight:800;color:#1e2438}

/* 두더지 망치 */
.tr-mole-grid{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:center}
.tr-hole{position:relative;aspect-ratio:1.15;border-radius:14px;border:2px solid #78350f;background:#fef3c7;cursor:pointer;overflow:hidden;
  display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:0}
.tr-hole-in{height:75%;display:grid;place-items:center}
.tr-hole-rim{width:100%;height:14px;background:#92400e;border-top:2px solid #451a03}
.tr-hole.foe{background:#fee2e2;border-color:#dc2626}

/* 푸시맨 */
.tr-push-wrap{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:6px}
.tr-push-grid{width:min(100%,216px);aspect-ratio:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:4px}
.tr-pcell{min-height:0;border-radius:8px;border:2px solid #cbd5e1;background:#f8fafc;display:grid;place-items:center;font-size:22px;padding:0;cursor:pointer}
.tr-pcell.wall{background:#64748b;border-color:#334155;cursor:default}
.tr-pcell.goal{background:#fef9c3;border-color:#eab308}
.tr-pcell.box.sel{border-color:#ef4444;box-shadow:0 0 0 2px #ef4444}
.tr-dpad{display:grid;grid-template-columns:repeat(3,52px);gap:4px}
.tr-dpad button{height:38px;border-radius:8px;border:2px solid #1e2438;background:#ffd166;font-size:15px;font-weight:900;cursor:pointer}
.tr-dpad .tr-dmid{background:#e2e8f0;font-size:10px;line-height:1.1}

/* 보스전 */
.tr-wall-stage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-around;gap:8px}
.tr-wall-bar{position:relative;width:100%;height:34px;border-radius:10px;border:3px solid #1e2438;background:#fee2e2;display:flex;overflow:hidden}
.tr-wall-us{background:#38bdf8;display:flex;align-items:center;padding-left:8px;font-size:12px;font-weight:900;color:#fff;transition:width .1s}
.tr-wall-foe{flex:1;display:flex;align-items:center;justify-content:flex-end;padding-right:8px;font-size:12px;font-weight:900;color:#b91c1c}
.tr-wall-mid{position:absolute;top:0;bottom:0;width:6px;background:#1e2438;transform:translateX(-50%);transition:left .1s}
.tr-boss-art{display:grid;place-items:center;flex:1}
.tr-rope-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tr-rope-btn{padding:14px 8px;border-radius:12px;border:3px solid #1e2438;background:#e2e8f0;font-size:14px;font-weight:900;cursor:pointer}
.tr-rope-btn.want{background:#ffd166;box-shadow:0 4px 0 #1e2438}
.tr-shark-lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.tr-lane{padding:14px 4px;border-radius:12px;border:3px solid #1e2438;background:#e2e8f0;font-size:13px;font-weight:900;cursor:pointer}
.tr-lane.weak{background:#ff5e57;color:#fff;box-shadow:0 4px 0 #1e2438}

/* 배너 */
.tr-banner{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;padding:10px}
.tr-banner h2{margin:0;font-size:20px}
.tr-banner p{margin:0;font-size:13px;color:#475569}
.tr-ban-stat{padding:6px 12px;border-radius:99px;background:#fef3dc;border:2px solid #f59e0b;font-size:13px}
`;
