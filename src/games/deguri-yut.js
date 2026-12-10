// 데구리 윷놀이: 한 칸씩 통통 뛰는 이동·잡기 튕김 애니메이션과 약올리기 기능을 갖춘 2~4인 윷놀이
const GOAL = 99;
const PIECES_PER_PLAYER = 4;

const PLAYER_THEMES = [
  { name: '노랑', body: '#ffd84d', ear: '#f59e0b', cheek: '#ff8fab', badge: '#d97706', bg: '#fef9c3' },
  { name: '분홍', body: '#ff9ebb', ear: '#ec4899', cheek: '#ff595e', badge: '#db2777', bg: '#fce7f3' },
  { name: '민트', body: '#72efdd', ear: '#10b981', cheek: '#ff8fab', badge: '#059669', bg: '#d1fae5' },
  { name: '하늘', body: '#90dbf4', ear: '#3b82f6', cheek: '#ff8fab', badge: '#2563eb', bg: '#dbeafe' },
];

const NORMAL_EMOTES = [
  '🙏 아.. 나 제발!!',
  '😱 제발 잡지마!!',
  '🔥 가즈아!!',
  '😂 ㅋㅋㅋㅋ',
  '😭 아 망했다..',
  '👏 나이스!!',
];

const TAUNT_MOCK_EMOTES = [
  '😜 메롱~ 집 잘 가!',
  '👋 바이바이~ 처음부터!',
  '🤣 딱 걸렸네 ㅋㅋㅋㅋ',
  '🔥 윷놀이 맛집이네~',
];

const TAUNT_RAGE_EMOTES = [
  '😡 아!! 내 말!! 복수한다!!',
  '😭 한 번만 봐주지..',
  '🤬 다음 턴에 딱 기다려!!',
  '😱 으아악 내 데구리!!',
];

// 29칸 윷판 좌표 (viewBox 360 x 360)
const BOARD_NODES = [
  { id: 0, x: 316, y: 316, corner: true, label: '출발·도착' },
  { id: 1, x: 316, y: 262 },
  { id: 2, x: 316, y: 208 },
  { id: 3, x: 316, y: 154 },
  { id: 4, x: 316, y: 100 },
  { id: 5, x: 316, y: 44, corner: true, shortcut: true, label: '지름길' },
  { id: 6, x: 262, y: 44 },
  { id: 7, x: 208, y: 44 },
  { id: 8, x: 154, y: 44 },
  { id: 9, x: 100, y: 44 },
  { id: 10, x: 44, y: 44, corner: true, shortcut: true, label: '지름길' },
  { id: 11, x: 44, y: 100 },
  { id: 12, x: 44, y: 154 },
  { id: 13, x: 44, y: 208 },
  { id: 14, x: 44, y: 262 },
  { id: 15, x: 44, y: 316, corner: true, label: '모서리' },
  { id: 16, x: 100, y: 316 },
  { id: 17, x: 154, y: 316 },
  { id: 18, x: 208, y: 316 },
  { id: 19, x: 262, y: 316 },
  { id: 20, x: 270, y: 90 },
  { id: 21, x: 225, y: 135 },
  { id: 22, x: 180, y: 180, corner: true, shortcut: true, label: '방' },
  { id: 23, x: 135, y: 225 },
  { id: 24, x: 90, y: 270 },
  { id: 25, x: 90, y: 90 },
  { id: 26, x: 135, y: 135 },
  { id: 27, x: 225, y: 225 },
  { id: 28, x: 270, y: 270 },
];

const BOARD_LINES = [
  [0, 5],
  [5, 10],
  [10, 15],
  [15, 0],
  [5, 15],
  [10, 0],
];

const DEFAULT_PREV = {
  1: 19, 2: 1, 3: 2, 4: 3, 5: 4,
  6: 5, 7: 6, 8: 7, 9: 8, 10: 9,
  11: 10, 12: 11, 13: 12, 14: 13, 15: 14,
  16: 15, 17: 16, 18: 17, 19: 18,
  20: 5, 21: 20, 22: 21, 23: 22, 24: 23,
  25: 10, 26: 25, 27: 22, 28: 27,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextSeed(seed) {
  return ((Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0) || 987654321;
}

function moveLabel(val) {
  if (val === -1) return '빽도 (-1)';
  if (val === 1) return '도 (1칸)';
  if (val === 2) return '개 (2칸)';
  if (val === 3) return '걸 (3칸)';
  if (val === 4) return '윷 (4칸)';
  if (val === 5) return '모 (5칸)';
  return `${val}칸`;
}

function shortMoveName(val) {
  if (val === -1) return '빽도';
  if (val === 1) return '도';
  if (val === 2) return '개';
  if (val === 3) return '걸';
  if (val === 4) return '윷';
  if (val === 5) return '모';
  return `${val}`;
}

function stepForward(pos, startOfMove) {
  if (pos === GOAL) return GOAL;
  if (pos === -1) return 1;
  if (startOfMove) {
    if (pos === 5) return 20;
    if (pos === 10) return 25;
    if (pos === 22) return 27;
  }
  if (pos === 19 || pos === 28) return GOAL;
  if (pos === 20) return 21;
  if (pos === 21) return 22;
  if (pos === 22) return 23;
  if (pos === 23) return 24;
  if (pos === 24) return 15;
  if (pos === 25) return 26;
  if (pos === 26) return 22;
  if (pos === 27) return 28;
  return pos + 1;
}

function getMovePath(pos, prev, steps) {
  if (pos === GOAL) return null;
  if (steps === -1) {
    if (pos === -1) return null;
    const backPos = prev && prev >= 1 ? prev : DEFAULT_PREV[pos] || 19;
    return {
      nodes: [pos, backPos],
      dest: backPos,
      prev: DEFAULT_PREV[backPos] || -1,
    };
  }
  const nodes = pos >= 0 ? [pos] : [0];
  let cur = pos;
  let last = prev;
  for (let i = 0; i < steps; i++) {
    if (cur === GOAL) break;
    last = cur;
    cur = stepForward(cur, i === 0);
    nodes.push(cur === GOAL ? 0 : cur);
  }
  return {
    nodes,
    dest: cur,
    prev: cur === GOAL ? -1 : last,
  };
}

function simulateMove(pos, prev, steps) {
  const path = getMovePath(pos, prev, steps);
  if (!path) return null;
  return { pos: path.dest, prev: path.prev };
}

function hasAnyValidMove(pieces, pendingMoves) {
  for (const val of pendingMoves) {
    for (const pc of pieces) {
      if (pc.pos === GOAL) continue;
      if (val === -1 && pc.pos === -1) continue;
      return true;
    }
  }
  return false;
}

function cleanupUnplayableMoves(s) {
  const myPieces = s.pieces[s.turn];
  while (s.pendingMoves.length > 0 && !hasAnyValidMove(myPieces, s.pendingMoves)) {
    s.pendingMoves.shift();
    s.log = '빽도가 나왔지만 판 위에 말이 없어 이동이 생략됐어요!';
  }
}

// 4가락 윷 SVG (던지기 회전 애니메이션 포함)
function renderYutSticksSvg(sticks, animFrame = 0) {
  const arr = sticks || [1, 0, 1, 0];
  const parts = [];

  parts.push(`<ellipse cx="104" cy="48" rx="98" ry="38" fill="#f4d58d" stroke="#8d6e63" stroke-width="2" stroke-dasharray="4 3"/>`);

  arr.forEach((rawFlat, idx) => {
    const isTumbling = animFrame > 0;
    const flat = isTumbling ? ((rawFlat + animFrame + idx) % 2) : rawFlat;
    const x = 18 + idx * 45;
    const baseRot = flat ? (idx % 2 === 0 ? -5 : 5) : (idx % 2 === 0 ? 4 : -4);
    const rot = isTumbling
      ? baseRot + (idx % 2 === 0 ? 1 : -1) * (animFrame === 1 ? 26 : animFrame === 2 ? -18 : 8)
      : baseRot;
    const dy = isTumbling ? (animFrame === 1 ? -14 : animFrame === 2 ? -7 : 2) : 0;

    if (flat) {
      const mark =
        idx === 0
          ? `<polygon points="${x + 15},36 ${x + 17.8},41.8 ${x + 24},42.4 ${x + 19.3},46.6 ${x + 20.6},52.6 ${x + 15},49.3 ${x + 9.4},52.6 ${x + 10.7},46.6 ${x + 6},42.4 ${x + 12.2},41.8" fill="#ff595e" stroke="#2b2d42" stroke-width="1.3"/>
             <text x="${x + 15}" y="68" text-anchor="middle" font-size="9.5" font-weight="900" fill="#ff595e">빽도</text>`
          : `<line x1="${x + 9}" y1="23" x2="${x + 21}" y2="35" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/>
             <line x1="${x + 21}" y1="23" x2="${x + 9}" y2="35" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/>
             <line x1="${x + 9}" y1="52" x2="${x + 21}" y2="64" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/>
             <line x1="${x + 21}" y1="52" x2="${x + 9}" y2="64" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/>`;
      parts.push(`<g transform="translate(0 ${dy}) rotate(${rot} ${x + 15} 44)">
        <rect x="${x}" y="9" width="30" height="70" rx="12" fill="#fff7e2" stroke="#2b2d42" stroke-width="2.3"/>
        ${mark}
      </g>`);
    } else {
      parts.push(`<g transform="translate(0 ${dy}) rotate(${rot} ${x + 15} 44)">
        <rect x="${x}" y="9" width="30" height="70" rx="12" fill="#c68642" stroke="#2b2d42" stroke-width="2.3"/>
        <path d="M${x + 10},19 Q${x + 13},44 ${x + 10},69" fill="none" stroke="#8d5524" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M${x + 20},19 Q${x + 17},44 ${x + 20},69" fill="none" stroke="#8d5524" stroke-width="1.9" stroke-linecap="round"/>
      </g>`);
    }
  });

  if (animFrame === 3) {
    parts.push(`<text x="16" y="20" font-size="14">✨</text><text x="184" y="20" font-size="14">✨</text>`);
  }

  return `<svg viewBox="0 0 208 90" width="190" height="82" style="display:block;overflow:visible;">${parts.join('')}</svg>`;
}

// 귀여운 데구리 말 토큰 SVG
function renderDeguriTokenSvg(playerIdx, stackCount = 1, size = 32, selected = false) {
  const th = PLAYER_THEMES[playerIdx % PLAYER_THEMES.length];
  const ring = selected
    ? `<circle cx="22" cy="24" r="20" fill="none" stroke="#ff595e" stroke-width="2.6" stroke-dasharray="4 2"/>`
    : '';
  const badge =
    stackCount > 1
      ? `<circle cx="35" cy="11" r="8.5" fill="${th.badge}" stroke="#2b2d42" stroke-width="1.8"/>
         <text x="35" y="14.5" text-anchor="middle" font-size="10" font-weight="900" fill="#ffffff">×${stackCount}</text>`
      : '';
  return `<svg viewBox="0 0 44 46" width="${size}" height="${size}" style="display:block;overflow:visible;">
    ${ring}
    <circle cx="13" cy="11" r="4.5" fill="${th.ear}" stroke="#2b2d42" stroke-width="1.8"/>
    <circle cx="31" cy="11" r="4.5" fill="${th.ear}" stroke="#2b2d42" stroke-width="1.8"/>
    <rect x="7" y="11" width="30" height="29" rx="10" fill="${th.body}" stroke="#2b2d42" stroke-width="2.2"/>
    <circle cx="17" cy="23" r="2.2" fill="#2b2d42"/>
    <circle cx="27" cy="23" r="2.2" fill="#2b2d42"/>
    <ellipse cx="13.5" cy="28" rx="2.8" ry="1.5" fill="${th.cheek}" opacity="0.88"/>
    <ellipse cx="30.5" cy="28" rx="2.8" ry="1.5" fill="${th.cheek}" opacity="0.88"/>
    <path d="M19,29 Q22,32.5 25,29" fill="none" stroke="#2b2d42" stroke-width="2" stroke-linecap="round"/>
    ${badge}
  </svg>`;
}

// SVG 윷판 내부용 데구리 말 그룹 조각
function renderBoardPieceGroupSvg(playerIdx, stackCount, px, py, opts = {}) {
  const th = PLAYER_THEMES[playerIdx % PLAYER_THEMES.length];
  const scaleX = opts.scaleX || 1;
  const scaleY = opts.scaleY || 1;
  const rot = opts.rot || 0;
  const opacity = opts.opacity !== undefined ? opts.opacity : 1;
  const ring = opts.isSelected
    ? `<circle cx="0" cy="0" r="19" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="4 2"/>`
    : opts.canSelect
    ? `<circle cx="0" cy="0" r="17.5" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2"/>`
    : '';
  const face = opts.shocked
    ? `<line x1="-6.5" y1="-3" x2="-2" y2="1" stroke="#2b2d42" stroke-width="1.8" stroke-linecap="round"/>
       <line x1="-2" y1="-3" x2="-6.5" y2="1" stroke="#2b2d42" stroke-width="1.8" stroke-linecap="round"/>
       <line x1="2" y1="-3" x2="6.5" y2="1" stroke="#2b2d42" stroke-width="1.8" stroke-linecap="round"/>
       <line x1="6.5" y1="-3" x2="2" y2="1" stroke="#2b2d42" stroke-width="1.8" stroke-linecap="round"/>
       <circle cx="0" cy="5.5" r="2.8" fill="#ff595e" stroke="#2b2d42" stroke-width="1.3"/>`
    : `<circle cx="-4.2" cy="-1" r="1.9" fill="#2b2d42"/>
       <circle cx="4.2" cy="-1" r="1.9" fill="#2b2d42"/>
       <ellipse cx="-7" cy="3.2" rx="2.3" ry="1.3" fill="${th.cheek}" opacity="0.88"/>
       <ellipse cx="7" cy="3.2" rx="2.3" ry="1.3" fill="${th.cheek}" opacity="0.88"/>
       <path d="M-2.8,4 Q0,7.2 2.8,4" fill="none" stroke="#2b2d42" stroke-width="1.8" stroke-linecap="round"/>`;
  const badge =
    stackCount > 1
      ? `<circle cx="12" cy="-11" r="8" fill="${th.badge}" stroke="#2b2d42" stroke-width="1.6"/>
         <text x="12" y="-7.8" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff">×${stackCount}</text>`
      : '';

  return `<g transform="translate(${px} ${py}) rotate(${rot}) scale(${scaleX} ${scaleY})" opacity="${opacity}">
    ${ring}
    <circle cx="-7" cy="-11" r="3.8" fill="${th.ear}" stroke="#2b2d42" stroke-width="1.6"/>
    <circle cx="7" cy="-11" r="3.8" fill="${th.ear}" stroke="#2b2d42" stroke-width="1.6"/>
    <rect x="-13" y="-11" width="26" height="24" rx="8.5" fill="${th.body}" stroke="#2b2d42" stroke-width="2.2"/>
    ${face}
    ${badge}
  </g>`;
}

export default {
  id: 'deguri-yut',
  name: '데구리 윷놀이',
  desc: '한 칸씩 통통 뛰며 이동하고 상대 말을 날려버린 뒤 약올리기까지 즐기는 2~4인 윷놀이',
  author: '민욱',
  minutes: '5분',
  players: { min: 2, max: 4 },
  rules: [
    '자기 차례에 "윷 던지기!"를 눌러 빽도(-1)·도(1)·개(2)·걸(3)·윷(4)·모(5) 중 하나를 뽑아요.',
    '이동할 데구리 말을 먼저 터치하면 이동 경로와 도착 칸이 미리 표시돼요! 도착 칸(또는 이동 확정 버튼)을 눌러 이동하세요.',
    '상대 말을 잡으면 튕겨 나가는 연출과 함께 한 번 더 던지고, 약올리기 버튼으로 상대를 도발할 수 있어요!',
  ],
  score: {
    label: '완주한 데구리 말',
    order: 'high',
    format: (v) => v + '마리',
  },
  thumb(kit) {
    return kit.px(
      [
        '..kk..kk....',
        '.kdykkydk...',
        '.kdykkydk...',
        '.kdykkydk...',
        '.kdykkydk...',
        '.kdykkydk...',
        '.kdykkydk...',
        '..kk..kk....',
        '....kkkk....',
        '...kyyyyk...',
      ],
      0,
      { k: 'var(--ink)', d: '#d4a373', y: '#ffd84d' }
    );
  },

  setup(n, rng) {
    const seed = Math.floor(rng() * 2147483647) || 20261210;
    const pieces = Array.from({ length: n }, () =>
      Array.from({ length: PIECES_PER_PLAYER }, () => ({ pos: -1, prev: -1 }))
    );
    return {
      n,
      seed,
      turn: 0,
      throwsLeft: 1,
      pendingMoves: [],
      pieces,
      lastRoll: null,
      lastMoveAnim: null,
      lastCapture: null,
      log: '1번 플레이어부터 윷을 던져 주세요!',
      step: 0,
    };
  },

  actors(state) {
    if (this.result(state)) return [];
    return [state.turn];
  },

  current(state) {
    if (this.result(state)) return -1;
    return state.turn;
  },

  points(state, i) {
    const finished = (state.pieces[i] || []).filter((pc) => pc.pos === GOAL).length;
    return `${finished} / ${PIECES_PER_PLAYER}마리`;
  },

  botKey(state, p) {
    const posSig = state.pieces[p].map((pc) => pc.pos).join(',');
    return `${state.turn}-${state.step}-${state.throwsLeft}-${state.pendingMoves.join('.')}-${posSig}`;
  },

  botDelay(state, p, rng) {
    return 850 + Math.floor(rng() * 500);
  },

  bot(state, p, rng) {
    if (p !== state.turn || this.result(state)) return null;
    if (state.throwsLeft > 0 && (state.pendingMoves.length === 0 || rng() < 0.65)) {
      return { t: 'throw' };
    }
    if (state.pendingMoves.length > 0) {
      let bestAction = null;
      let bestScore = -9999;

      for (let mIdx = 0; mIdx < state.pendingMoves.length; mIdx++) {
        const val = state.pendingMoves[mIdx];
        for (let pIdx = 0; pIdx < PIECES_PER_PLAYER; pIdx++) {
          const pc = state.pieces[p][pIdx];
          const sim = simulateMove(pc.pos, pc.prev, val);
          if (!sim) continue;

          let score = val * 10;
          if (sim.pos === GOAL) {
            score += 500;
          } else {
            for (let opp = 0; opp < state.n; opp++) {
              if (opp === p) continue;
              const oppCount = state.pieces[opp].filter((opPc) => opPc.pos === sim.pos).length;
              if (oppCount > 0) score += 320 + oppCount * 60;
            }
            const myCount = state.pieces[p].filter((myPc) => myPc.pos === sim.pos).length;
            if (myCount > 0) score += 140;
            if (sim.pos === 5 || sim.pos === 10 || sim.pos === 22) score += 110;
            if (pc.pos === -1) score += 45;
          }
          score += rng() * 15;
          if (score > bestScore) {
            bestScore = score;
            bestAction = { t: 'move', moveIdx: mIdx, pieceIdx: pIdx };
          }
        }
      }
      if (bestAction) return bestAction;
    }
    if (state.throwsLeft > 0) return { t: 'throw' };
    return null;
  },

  play(state, p, action) {
    if (!Number.isInteger(p) || p !== state.turn || this.result(state)) return null;
    if (!action || typeof action !== 'object') return null;

    const s = structuredClone(state);
    s.step += 1;

    if (action.t === 'throw') {
      if (s.throwsLeft <= 0) return null;
      const prng = mulberry32(s.seed);
      s.seed = nextSeed(s.seed);

      const sticks = [0, 1, 2, 3].map(() => (prng() < 0.45 ? 1 : 0));
      const flatCount = sticks.reduce((acc, v) => acc + v, 0);
      let val = 1;
      if (flatCount === 0) val = 5;
      else if (flatCount === 4) val = 4;
      else if (flatCount === 3) val = 3;
      else if (flatCount === 2) val = 2;
      else val = sticks[0] === 1 ? -1 : 1;

      s.throwsLeft -= 1;
      if (val === 4 || val === 5) {
        s.throwsLeft += 1;
      }
      s.pendingMoves.push(val);
      s.lastRoll = {
        sticks,
        val,
        label: moveLabel(val),
        by: p,
        rollId: s.step,
      };

      const bonusTxt = val === 4 || val === 5 ? ' 한 번 더 던지기! 🎉' : '';
      s.log = `${moveLabel(val)}이(가) 나왔어요!${bonusTxt}`;

      if (s.throwsLeft === 0) {
        cleanupUnplayableMoves(s);
        if (s.pendingMoves.length === 0) {
          s.turn = (s.turn + 1) % s.n;
          s.throwsLeft = 1;
        }
      }
      return s;
    }

    if (action.t === 'move') {
      const mIdx = Number(action.moveIdx);
      const pIdx = Number(action.pieceIdx);
      if (!Number.isInteger(mIdx) || mIdx < 0 || mIdx >= s.pendingMoves.length) return null;
      if (!Number.isInteger(pIdx) || pIdx < 0 || pIdx >= PIECES_PER_PLAYER) return null;

      const stepVal = s.pendingMoves[mIdx];
      const targetPc = s.pieces[p][pIdx];
      const pathObj = getMovePath(targetPc.pos, targetPc.prev, stepVal);
      if (!pathObj) return null;

      s.pendingMoves.splice(mIdx, 1);
      const originPos = targetPc.pos;

      const movingGroup =
        originPos >= 1
          ? s.pieces[p].filter((pc) => pc.pos === originPos)
          : [targetPc];

      for (const pc of movingGroup) {
        pc.pos = pathObj.dest;
        pc.prev = pathObj.prev;
      }

      const capturedList = [];
      let totalCaptured = 0;

      if (pathObj.dest === GOAL) {
        s.log = `데구리 ${movingGroup.length}마리 완주 성공! 🎉`;
      } else {
        for (let opp = 0; opp < s.n; opp++) {
          if (opp === p) continue;
          let oppHitCount = 0;
          for (const opPc of s.pieces[opp]) {
            if (opPc.pos === pathObj.dest) {
              opPc.pos = -1;
              opPc.prev = -1;
              oppHitCount++;
              totalCaptured++;
            }
          }
          if (oppHitCount > 0) {
            capturedList.push({ player: opp, count: oppHitCount });
          }
        }
        if (totalCaptured > 0) {
          s.throwsLeft += 1;
          s.log = `상대 말 ${totalCaptured}마리를 잡았다! 한 번 더 던지기! 🔥`;
          s.lastCapture = {
            by: p,
            victims: capturedList.map((c) => c.player),
            count: totalCaptured,
            atStep: s.step,
          };
        } else {
          const totalOnSpot = s.pieces[p].filter((pc) => pc.pos === pathObj.dest).length;
          if (totalOnSpot > movingGroup.length) {
            s.log = `데구리 ${totalOnSpot}마리 업기 성공! 🤝`;
          } else {
            s.log = `${moveLabel(stepVal)}만큼 이동했어요.`;
          }
        }
      }

      s.lastMoveAnim = {
        animId: s.step,
        player: p,
        count: movingGroup.length,
        path: pathObj.nodes,
        destPos: pathObj.dest,
        captured: capturedList,
      };

      if (!this.result(s)) {
        if (s.throwsLeft === 0) {
          cleanupUnplayableMoves(s);
          if (s.pendingMoves.length === 0) {
            s.turn = (s.turn + 1) % s.n;
            s.throwsLeft = 1;
          }
        }
      }
      return s;
    }

    return null;
  },

  result(state) {
    for (let i = 0; i < state.n; i++) {
      const done = state.pieces[i].filter((pc) => pc.pos === GOAL).length;
      if (done >= PIECES_PER_PLAYER) {
        const scores = state.pieces.map((arr) => arr.filter((pc) => pc.pos === GOAL).length);
        return { winners: [i], scores };
      }
    }
    return null;
  },

  view(ctx) {
    const css = (el, styles) => Object.assign(el.style, styles);

    ctx.board.innerHTML = '';
    const wrap = document.createElement('div');
    css(wrap, {
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      boxSizing: 'border-box',
      userSelect: 'none',
      overflow: 'hidden',
    });

    // 1. 상단 명확한 차례 배너 + 플레이어 현황/말풍선 카드
    const topSection = document.createElement('div');
    css(topSection, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '13px',
      padding: '7px 9px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      flexShrink: '0',
      boxSizing: 'border-box',
    });

    const turnBanner = document.createElement('div');
    css(turnBanner, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '6px',
      padding: '6px 10px',
      borderRadius: '10px',
      border: '2px solid var(--ink)',
      background: '#fef9c3',
      boxShadow: '0 2px 0 var(--ink)',
    });

    const turnLeft = document.createElement('div');
    css(turnLeft, { display: 'flex', alignItems: 'center', gap: '6px', minWidth: '0' });
    const turnAvatar = document.createElement('div');
    css(turnAvatar, { flexShrink: '0' });
    const turnTitle = document.createElement('div');
    css(turnTitle, {
      fontSize: '13.5px',
      fontWeight: '900',
      color: 'var(--ink)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });
    turnLeft.append(turnAvatar, turnTitle);

    const turnGuidePill = document.createElement('span');
    css(turnGuidePill, {
      fontSize: '11px',
      fontWeight: '900',
      padding: '3px 8px',
      borderRadius: '999px',
      background: '#ffffff',
      border: '1.5px solid var(--ink)',
      color: 'var(--ink)',
      flexShrink: '0',
    });
    turnBanner.append(turnLeft, turnGuidePill);

    const playersGrid = document.createElement('div');
    css(playersGrid, { display: 'grid', gap: '5px' });

    topSection.append(turnBanner, playersGrid);

    // 2. 중앙 크고 귀여운 윷판 + 대형 약올리기 팝업 + 출발 대기석
    const centerCard = document.createElement('div');
    css(centerCard, {
      flex: '1',
      minHeight: '0',
      background: 'linear-gradient(180deg, #fffdf5 0%, #fef3c7 100%)',
      border: '2.5px solid var(--ink)',
      borderRadius: '16px',
      padding: '6px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'relative',
      overflow: 'hidden',
    });

    // 대형 도발/약올리기 팝업 배너
    const tauntBannerEl = document.createElement('div');
    css(tauntBannerEl, {
      position: 'absolute',
      top: '10px',
      left: '50%',
      transform: 'translateX(-50%) scale(0.9)',
      display: 'none',
      alignItems: 'center',
      gap: '7px',
      background: '#ffffff',
      border: '2.5px solid var(--ink)',
      borderRadius: '999px',
      padding: '5px 14px 5px 8px',
      boxShadow: '0 4px 0 var(--ink)',
      zIndex: '30',
      maxWidth: '92%',
      pointerEvents: 'none',
      transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
    });

    const boardSvgHost = document.createElement('div');
    css(boardSvgHost, {
      flex: '1',
      minHeight: '0',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    });

    const benchBar = document.createElement('div');
    css(benchBar, {
      width: '100%',
      maxWidth: '380px',
      background: 'rgba(255, 255, 255, 0.92)',
      border: '2px solid var(--ink)',
      borderRadius: '11px',
      padding: '4px 8px',
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '6px',
      flexShrink: '0',
    });

    centerCard.append(tauntBannerEl, boardSvgHost, benchBar);

    // 3. 하단 윷 던지기 애니메이션 패널 + 이동 확정 + 약올리기/이모티콘 바
    const bottomPanel = document.createElement('div');
    css(bottomPanel, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '13px',
      padding: '7px 9px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      flexShrink: '0',
      boxSizing: 'border-box',
    });

    const yutAndBtns = document.createElement('div');
    css(yutAndBtns, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
    });

    const yutBox = document.createElement('div');
    css(yutBox, {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: '0',
    });
    const yutSvgHost = document.createElement('div');
    const yutBadge = document.createElement('div');
    css(yutBadge, {
      marginTop: '-4px',
      padding: '2px 9px',
      borderRadius: '999px',
      border: '1.5px solid var(--ink)',
      background: '#fff3b0',
      fontSize: '12px',
      fontWeight: '900',
      color: 'var(--ink)',
    });
    yutBox.append(yutSvgHost, yutBadge);

    const rightControls = document.createElement('div');
    css(rightControls, {
      flex: '1',
      minWidth: '0',
      display: 'flex',
      flexDirection: 'column',
      gap: '5px',
    });

    const logBanner = document.createElement('div');
    css(logBanner, {
      fontSize: '11.5px',
      fontWeight: '800',
      color: 'var(--ink)',
      background: 'var(--bg)',
      padding: '4px 8px',
      borderRadius: '7px',
      border: '1px solid var(--line)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });

    const moveChipsRow = document.createElement('div');
    css(moveChipsRow, {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '4px',
      minHeight: '28px',
      alignItems: 'center',
    });

    const actionBtnRow = document.createElement('div');
    css(actionBtnRow, { display: 'flex', gap: '6px' });

    const throwBtn = document.createElement('button');
    throwBtn.type = 'button';
    css(throwBtn, {
      flex: '1',
      minWidth: '0',
      padding: '10px 6px',
      borderRadius: '10px',
      border: '2.5px solid var(--ink)',
      background: 'var(--accent)',
      color: '#fff',
      fontSize: '13.5px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '0 3px 0 var(--ink)',
      whiteSpace: 'nowrap',
    });

    const confirmMoveBtn = document.createElement('button');
    confirmMoveBtn.type = 'button';
    css(confirmMoveBtn, {
      flex: '1',
      minWidth: '0',
      padding: '10px 6px',
      borderRadius: '10px',
      border: '2.5px solid var(--ink)',
      background: '#6fd6b3',
      color: 'var(--ink)',
      fontSize: '13px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '0 3px 0 var(--ink)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });

    actionBtnRow.append(throwBtn, confirmMoveBtn);
    rightControls.append(logBanner, moveChipsRow, actionBtnRow);
    yutAndBtns.append(yutBox, rightControls);

    // 약올리기 & 감정표현 이모티콘 퀵 바
    const emoteWrap = document.createElement('div');
    css(emoteWrap, {
      display: 'flex',
      alignItems: 'center',
      gap: '5px',
      paddingTop: '2px',
    });

    const tauntToggleBtn = document.createElement('button');
    tauntToggleBtn.type = 'button';
    css(tauntToggleBtn, {
      flexShrink: '0',
      padding: '4px 9px',
      borderRadius: '999px',
      border: '2px solid var(--ink)',
      background: '#ffccd5',
      fontSize: '11px',
      fontWeight: '900',
      color: 'var(--ink)',
      cursor: 'pointer',
    });
    tauntToggleBtn.textContent = '😈 약올리기';

    const emoteBar = document.createElement('div');
    css(emoteBar, {
      flex: '1',
      minWidth: '0',
      display: 'flex',
      gap: '4px',
      overflowX: 'auto',
    });

    emoteWrap.append(tauntToggleBtn, emoteBar);
    bottomPanel.append(yutAndBtns, emoteWrap);
    wrap.append(topSection, centerCard, bottomPanel);
    ctx.board.appendChild(wrap);

    let latestState = null;
    let selectedMoveIdx = 0;
    let selectedPieceIdx = -1;
    let lastAnimRollId = -1;
    let lastPlayedMoveAnimId = -1;
    let lastHandledCaptureStep = -1;
    let yutAnimTimer = 0;
    let moveAnimRaf = 0;
    let activeMoveAnim = null; // { data, startAt, hopDur, bounceDur, lastStepIdx, bounceSoundPlayed }
    let playerEmotes = {}; // p -> { text, at }
    let tauntBannerTimer = 0;
    let emoteSweepTimer = 0;
    let tauntMode = 'normal'; // 'normal' | 'mock' | 'rage'

    function showBigTauntBanner(p, text, kind = 'mock') {
      clearTimeout(tauntBannerTimer);
      const th = PLAYER_THEMES[p % PLAYER_THEMES.length];
      const senderName = ctx.names[p] || `${p + 1}P`;
      tauntBannerEl.style.background =
        kind === 'rage' ? '#ffe4e6' : kind === 'mock' ? '#fef08a' : '#ffffff';
      tauntBannerEl.innerHTML = `
        ${renderDeguriTokenSvg(p, 1, 28)}
        <div style="min-width:0;">
          <div style="font-size:10px;font-weight:900;color:${th.badge};">${senderName}</div>
          <div style="font-size:12.5px;font-weight:900;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${text}</div>
        </div>
      `;
      tauntBannerEl.style.display = 'flex';
      requestAnimationFrame(() => {
        tauntBannerEl.style.transform = 'translateX(-50%) scale(1)';
      });
      tauntBannerTimer = setTimeout(() => {
        tauntBannerEl.style.transform = 'translateX(-50%) scale(0.9)';
        tauntBannerEl.style.display = 'none';
      }, 2800);
    }

    function triggerEmote(p, text, broadcast = false, big = false, kind = 'normal') {
      if (p < 0) return;
      playerEmotes[p] = { text, at: performance.now() };
      if (big) {
        showBigTauntBanner(p, text, kind);
      }
      if (broadcast && ctx.me >= 0) {
        ctx.sound(kind === 'mock' ? 'good' : 'tap');
        ctx.peek({ emote: text, big, kind });
      }
      if (latestState) renderPlayersHeader(latestState);
    }

    function renderEmoteButtons() {
      emoteBar.innerHTML = '';
      const list =
        tauntMode === 'mock'
          ? TAUNT_MOCK_EMOTES
          : tauntMode === 'rage'
          ? TAUNT_RAGE_EMOTES
          : NORMAL_EMOTES;

      tauntToggleBtn.style.background =
        tauntMode === 'mock' ? '#ffd84d' : tauntMode === 'rage' ? '#ff9ebb' : '#e2e8f0';
      tauntToggleBtn.textContent =
        tauntMode === 'mock' ? '😈 약올리기 ON' : tauntMode === 'rage' ? '😤 발끈 모드' : '😈 약올리기';

      list.forEach((em) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isTaunt = tauntMode !== 'normal';
        css(btn, {
          flexShrink: '0',
          padding: '4px 9px',
          borderRadius: '999px',
          border: isTaunt ? '2px solid var(--ink)' : '1.5px solid var(--ink)',
          background:
            tauntMode === 'mock' ? '#fef9c3' : tauntMode === 'rage' ? '#ffe4e6' : 'var(--bg)',
          fontSize: '11px',
          fontWeight: '900',
          color: 'var(--ink)',
          cursor: 'pointer',
        });
        btn.textContent = em;
        btn.onclick = () => {
          if (ctx.me < 0) return;
          triggerEmote(ctx.me, em, true, isTaunt, tauntMode);
        };
        emoteBar.appendChild(btn);
      });
    }

    tauntToggleBtn.onclick = () => {
      ctx.sound('tap');
      tauntMode = tauntMode === 'normal' ? 'mock' : tauntMode === 'mock' ? 'rage' : 'normal';
      renderEmoteButtons();
    };
    renderEmoteButtons();

    emoteSweepTimer = setInterval(() => {
      const now = performance.now();
      let changed = false;
      for (const k of Object.keys(playerEmotes)) {
        if (now - playerEmotes[k].at > 3200) {
          delete playerEmotes[k];
          changed = true;
        }
      }
      if (changed && latestState) renderPlayersHeader(latestState);
    }, 500);

    function playYutTumbleAnimation(sticks, rollObj) {
      clearTimeout(yutAnimTimer);
      const frames = [1, 2, 3, 0];
      const delays = [95, 95, 95, 0];
      let idx = 0;

      const stepAnim = () => {
        const f = frames[idx];
        yutSvgHost.innerHTML = renderYutSticksSvg(sticks, f);
        if (f > 0) {
          yutBadge.style.background = '#ffd84d';
          yutBadge.textContent = '데구르르… 🎲';
          yutAnimTimer = setTimeout(() => {
            idx++;
            stepAnim();
          }, delays[idx]);
        } else {
          const isSpecial = rollObj && (rollObj.val === 4 || rollObj.val === 5 || rollObj.val === -1);
          yutBadge.style.background =
            rollObj?.val === -1 ? '#ffccd5' : isSpecial ? '#80ed99' : '#fff3b0';
          yutBadge.textContent = rollObj ? rollObj.label : '윷을 던져봐!';
        }
      };
      stepAnim();
    }

    function startMoveAnimation(animData) {
      cancelAnimationFrame(moveAnimRaf);
      const hops = Math.max(1, animData.path.length - 1);
      const hopDur = hops * 215;
      const bounceDur = animData.captured && animData.captured.length > 0 ? 680 : animData.destPos === GOAL ? 450 : 0;

      activeMoveAnim = {
        data: animData,
        startAt: performance.now(),
        hopDur,
        bounceDur,
        lastStepIdx: -1,
        bounceSoundPlayed: false,
      };

      const tickMove = () => {
        if (!activeMoveAnim || !latestState) return;
        const now = performance.now();
        const elapsed = now - activeMoveAnim.startAt;
        const totalDur = activeMoveAnim.hopDur + activeMoveAnim.bounceDur;

        if (elapsed < activeMoveAnim.hopDur) {
          const stepIdx = Math.floor(elapsed / 215);
          if (stepIdx > activeMoveAnim.lastStepIdx) {
            activeMoveAnim.lastStepIdx = stepIdx;
            ctx.sound('step');
          }
        } else if (!activeMoveAnim.bounceSoundPlayed) {
          activeMoveAnim.bounceSoundPlayed = true;
          if (activeMoveAnim.data.captured && activeMoveAnim.data.captured.length > 0) {
            ctx.sound('bad');
          } else if (activeMoveAnim.data.destPos === GOAL) {
            ctx.sound('good');
          }
        }

        renderBoardSvg(latestState);

        if (elapsed < totalDur) {
          moveAnimRaf = requestAnimationFrame(tickMove);
        } else {
          activeMoveAnim = null;
          renderBoardSvg(latestState);
        }
      };

      moveAnimRaf = requestAnimationFrame(tickMove);
    }

    function renderPlayersHeader(state) {
      const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;
      const turnTheme = PLAYER_THEMES[state.turn % PLAYER_THEMES.length];
      const turnName = ctx.names[state.turn] || `${state.turn + 1}P`;

      turnBanner.style.background = turnTheme.bg;
      turnAvatar.innerHTML = renderDeguriTokenSvg(state.turn, 1, 26);

      if (isMyTurn) {
        if (state.throwsLeft > 0 && state.pendingMoves.length === 0) {
          turnTitle.textContent = `👑 내 차례! 윷을 던져주세요!`;
          turnGuidePill.textContent = '1단계: 윷 던지기';
          turnGuidePill.style.background = '#ffd84d';
        } else if (selectedPieceIdx < 0) {
          turnTitle.textContent = `👆 내 차례! 이동할 말을 터치하세요!`;
          turnGuidePill.textContent = '2단계: 말 선택';
          turnGuidePill.style.background = '#ffccd5';
        } else {
          turnTitle.textContent = `🎯 도착 칸을 눌러 이동 확정!`;
          turnGuidePill.textContent = '3단계: 이동 확정';
          turnGuidePill.style.background = '#80ed99';
        }
      } else {
        turnTitle.textContent = `⏳ ${turnName} 님의 차례입니다`;
        turnGuidePill.textContent = state.throwsLeft > 0 ? '윷 던지는 중…' : '말 고르는 중…';
        turnGuidePill.style.background = '#ffffff';
      }

      playersGrid.style.gridTemplateColumns = `repeat(${state.n}, minmax(0, 1fr))`;
      playersGrid.innerHTML = '';
      const now = performance.now();

      for (let i = 0; i < state.n; i++) {
        const th = PLAYER_THEMES[i % PLAYER_THEMES.length];
        const isTurn = i === state.turn;
        const waiting = state.pieces[i].filter((pc) => pc.pos === -1).length;
        const finished = state.pieces[i].filter((pc) => pc.pos === GOAL).length;
        const emoteObj = playerEmotes[i] && now - playerEmotes[i].at <= 3200 ? playerEmotes[i] : null;

        const card = document.createElement('div');
        css(card, {
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 6px',
          borderRadius: '9px',
          border: isTurn ? '2.5px solid var(--ink)' : '1.5px solid var(--line)',
          background: isTurn ? th.bg : 'var(--chip)',
          boxShadow: isTurn ? '0 2px 0 var(--ink)' : 'none',
          minWidth: '0',
          boxSizing: 'border-box',
        });

        const infoCol = document.createElement('div');
        css(infoCol, { minWidth: '0', flex: '1' });
        infoCol.innerHTML = `
          <div style="font-size:11px;font-weight:900;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${isTurn ? '▶ ' : ''}${ctx.names[i]}
          </div>
          <div style="font-size:10px;font-weight:700;color:var(--soft);">
            대기 ${waiting} · 완주 ${finished}/${PIECES_PER_PLAYER}
          </div>
        `;

        card.innerHTML = renderDeguriTokenSvg(i, 1, 22);
        card.appendChild(infoCol);

        if (emoteObj) {
          const bubble = document.createElement('div');
          css(bubble, {
            position: 'absolute',
            left: '50%',
            bottom: '104%',
            transform: 'translateX(-50%)',
            background: '#ffffff',
            border: '2px solid var(--ink)',
            borderRadius: '10px',
            padding: '2px 7px',
            fontSize: '10.5px',
            fontWeight: '900',
            color: 'var(--ink)',
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 0 var(--ink)',
            zIndex: '20',
            pointerEvents: 'none',
          });
          bubble.textContent = emoteObj.text;
          card.appendChild(bubble);
        }

        playersGrid.appendChild(card);
      }
    }

    function renderBenchBar(state) {
      const viewPlayer = ctx.me >= 0 ? ctx.me : state.turn;
      const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;
      const activeMoveVal =
        isMyTurn && state.pendingMoves.length > 0
          ? state.pendingMoves[Math.min(selectedMoveIdx, state.pendingMoves.length - 1)]
          : null;

      benchBar.innerHTML = '';

      const leftGroup = document.createElement('div');
      css(leftGroup, { display: 'flex', alignItems: 'center', gap: '5px', minWidth: '0' });

      const lbl = document.createElement('span');
      css(lbl, { fontSize: '11px', fontWeight: '900', color: 'var(--ink)', flexShrink: '0' });
      lbl.textContent = ctx.me >= 0 ? '내 대기 말:' : `${ctx.names[viewPlayer]} 대기:`;
      leftGroup.appendChild(lbl);

      const waitingIndices = [];
      state.pieces[viewPlayer].forEach((pc, idx) => {
        if (pc.pos === -1) waitingIndices.push(idx);
      });

      if (waitingIndices.length === 0) {
        const noneTxt = document.createElement('span');
        css(noneTxt, { fontSize: '11px', color: 'var(--soft)', fontWeight: '700' });
        noneTxt.textContent = '모두 출전 중!';
        leftGroup.appendChild(noneTxt);
      } else {
        waitingIndices.forEach((pIdx) => {
          const canSelect = isMyTurn && activeMoveVal !== null && activeMoveVal !== -1;
          const isSelected = isMyTurn && selectedPieceIdx === pIdx;
          const tokBtn = document.createElement('button');
          tokBtn.type = 'button';
          css(tokBtn, {
            background: isSelected ? '#fee2e2' : 'transparent',
            border: isSelected ? '2px solid #ef4444' : '1.5px dashed transparent',
            borderRadius: '8px',
            padding: '1px 3px',
            cursor: canSelect ? 'pointer' : 'default',
            opacity: isMyTurn && activeMoveVal === -1 ? '0.4' : '1',
            transform: isSelected ? 'scale(1.12)' : 'none',
            transition: 'transform 0.15s',
          });
          tokBtn.innerHTML = renderDeguriTokenSvg(viewPlayer, 1, 26, isSelected);
          if (canSelect) {
            tokBtn.onclick = () => {
              ctx.sound('tap');
              selectedPieceIdx = isSelected ? -1 : pIdx;
              drawAll(state);
            };
          }
          leftGroup.appendChild(tokBtn);
        });
      }

      const rightGroup = document.createElement('div');
      css(rightGroup, { display: 'flex', alignItems: 'center', gap: '3px', flexShrink: '0' });
      const finishedCount = state.pieces[viewPlayer].filter((pc) => pc.pos === GOAL).length;
      const goalLbl = document.createElement('span');
      css(goalLbl, { fontSize: '11px', fontWeight: '900', color: '#059669' });
      goalLbl.textContent = `👑 완주 ${finishedCount}/${PIECES_PER_PLAYER}`;
      rightGroup.appendChild(goalLbl);

      benchBar.append(leftGroup, rightGroup);
    }

    function renderBoardSvg(state) {
      const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;
      const activeMoveVal =
        isMyTurn && state.pendingMoves.length > 0
          ? state.pendingMoves[Math.min(selectedMoveIdx, state.pendingMoves.length - 1)]
          : null;

      const movablePieces = new Set();
      if (isMyTurn && activeMoveVal !== null && !activeMoveAnim) {
        state.pieces[ctx.me].forEach((pc, pIdx) => {
          if (simulateMove(pc.pos, pc.prev, activeMoveVal)) {
            movablePieces.add(pIdx);
          }
        });
      }

      let selectedPath = null;
      let previewBadgeText = '';
      if (isMyTurn && activeMoveVal !== null && selectedPieceIdx >= 0 && movablePieces.has(selectedPieceIdx)) {
        const pc = state.pieces[ctx.me][selectedPieceIdx];
        selectedPath = getMovePath(pc.pos, pc.prev, activeMoveVal);
        if (selectedPath) {
          if (selectedPath.dest === GOAL) {
            previewBadgeText = '🎉 완주!';
          } else {
            let oppHits = 0;
            for (let opp = 0; opp < state.n; opp++) {
              if (opp === ctx.me) continue;
              oppHits += state.pieces[opp].filter((opPc) => opPc.pos === selectedPath.dest).length;
            }
            const myStack = state.pieces[ctx.me].filter((myPc) => myPc.pos === selectedPath.dest).length;
            if (oppHits > 0) previewBadgeText = `💥 잡기! (+1턴)`;
            else if (myStack > 0) previewBadgeText = `🤝 업기!`;
            else if (selectedPath.dest === 5 || selectedPath.dest === 10 || selectedPath.dest === 22) {
              previewBadgeText = `🚀 지름길!`;
            } else {
              previewBadgeText = `여기로 이동!`;
            }
          }
        }
      }

      const svgParts = [];

      // 외곽 한옥 마당 장식 테두리
      svgParts.push(
        `<rect x="14" y="14" width="332" height="332" rx="28" fill="#fffbeb" stroke="#d4a373" stroke-width="3"/>`
      );

      // 윷판 연결 선
      for (const [a, b] of BOARD_LINES) {
        const na = BOARD_NODES[a];
        const nb = BOARD_NODES[b];
        svgParts.push(
          `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="#bc6c25" stroke-width="5" stroke-linecap="round"/>`
        );
      }

      // 진행 방향 안내 화살표
      svgParts.push(`<text x="334" y="184" font-size="12" font-weight="900" fill="#bc6c25">▲</text>`);
      svgParts.push(`<text x="176" y="26" font-size="12" font-weight="900" fill="#bc6c25">◀</text>`);
      svgParts.push(`<text x="18" y="184" font-size="12" font-weight="900" fill="#bc6c25">▼</text>`);
      svgParts.push(`<text x="176" y="346" font-size="12" font-weight="900" fill="#bc6c25">▶</text>`);

      // 선택된 말의 이동 경로 점선 하이라이트
      if (selectedPath && selectedPath.nodes.length >= 2) {
        const pts = selectedPath.nodes.map((nid) => `${BOARD_NODES[nid].x},${BOARD_NODES[nid].y}`).join(' ');
        svgParts.push(
          `<polyline points="${pts}" fill="none" stroke="#10b981" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 6" opacity="0.9"/>`
        );
      }

      const destNodeId = selectedPath ? (selectedPath.dest === GOAL ? 0 : selectedPath.dest) : -1;

      for (const nd of BOARD_NODES) {
        const r = nd.corner ? 21 : 14.5;
        const isDest = nd.id === destNodeId;
        const fill = nd.id === 0 ? '#ffd166' : nd.shortcut ? '#ffccd5' : '#ffffff';

        if (isDest) {
          svgParts.push(
            `<circle cx="${nd.x}" cy="${nd.y}" r="${r + 7}" fill="#6ee7b7" fill-opacity="0.65" stroke="#059669" stroke-width="2.8"/>`
          );
        }

        svgParts.push(
          `<circle cx="${nd.x}" cy="${nd.y}" r="${r}" fill="${fill}" stroke="#2b2d42" stroke-width="2.4" data-node="${nd.id}" style="cursor:${isDest ? 'pointer' : 'default'};"/>`
        );

        if (nd.label) {
          svgParts.push(
            `<text x="${nd.x}" y="${nd.y + 3.5}" text-anchor="middle" font-size="${nd.id === 0 ? '9.5' : '10'}" font-weight="900" fill="#2b2d42" pointer-events="none">${nd.label}</text>`
          );
        }
      }

      // 애니메이션 상태 계산
      const anim = activeMoveAnim;
      const animElapsed = anim ? performance.now() - anim.startAt : 0;
      const isHoppingPhase = anim && animElapsed < anim.hopDur;
      const isBouncePhase = anim && animElapsed >= anim.hopDur;

      // 판 위 정지 상태 데구리 말 렌더링
      for (let nodeId = 1; nodeId <= 28; nodeId++) {
        const nd = BOARD_NODES[nodeId];
        const occupants = [];

        for (let p = 0; p < state.n; p++) {
          const pIndices = [];
          state.pieces[p].forEach((pc, idx) => {
            if (pc.pos === nodeId) pIndices.push(idx);
          });
          let count = pIndices.length;

          // 현재 통통 튀며 이동 중인 그룹은 도착 전까지 목적지 칸에서 제외
          if (anim && anim.player === p && anim.destPos === nodeId && isHoppingPhase) {
            count = Math.max(0, count - anim.count);
          }

          if (count > 0) {
            occupants.push({ player: p, indices: pIndices, count, repIdx: pIndices[0] });
          }
        }

        // 아직 밟히기 전(홉 이동 중)인 피격 대상 말은 원래 자리에서 대기 표시
        if (isHoppingPhase && anim.destPos === nodeId && anim.captured && anim.captured.length > 0) {
          for (const cap of anim.captured) {
            occupants.push({ player: cap.player, indices: [], count: cap.count, repIdx: -1 });
          }
        }

        occupants.forEach((occ, k) => {
          const offsetX = occupants.length > 1 ? (k === 0 ? -9 : 9) : 0;
          const canSelectPiece =
            !anim && isMyTurn && occ.player === ctx.me && occ.repIdx >= 0 && movablePieces.has(occ.repIdx);
          const isSelectedPiece =
            !anim &&
            isMyTurn &&
            occ.player === ctx.me &&
            selectedPieceIdx >= 0 &&
            occ.indices.includes(selectedPieceIdx);
          const isTargetNode = nodeId === destNodeId;
          const px = nd.x + offsetX;
          const py = nd.y - 3;

          const innerSvg = renderBoardPieceGroupSvg(occ.player, occ.count, px, py, {
            isSelected: isSelectedPiece,
            canSelect: canSelectPiece,
          });
          svgParts.push(
            `<g data-piece-player="${occ.player}" data-piece-idx="${occ.repIdx}" data-node="${nodeId}" style="cursor:${canSelectPiece || isTargetNode ? 'pointer' : 'default'};">${innerSvg}</g>`
          );
        });
      }

      // 1) 한 칸씩 통통 뛰는 이동 중인 말 렌더링
      if (isHoppingPhase && anim.data.path.length >= 2) {
        const segIdx = Math.min(anim.data.path.length - 2, Math.floor(animElapsed / 215));
        const segT = Math.min(1, (animElapsed - segIdx * 215) / 215);
        const nA = BOARD_NODES[anim.data.path[segIdx]];
        const nB = BOARD_NODES[anim.data.path[segIdx + 1]];
        const hopHeight = Math.sin(segT * Math.PI) * 28;
        const curX = nA.x + (nB.x - nA.x) * segT;
        const curY = nA.y + (nB.y - nA.y) * segT - 3 - hopHeight;
        const stretch = 1 + Math.sin(segT * Math.PI) * 0.16;

        // 바닥 그림자
        svgParts.push(
          `<ellipse cx="${curX}" cy="${nA.y + (nB.y - nA.y) * segT + 10}" rx="${11 - hopHeight * 0.16}" ry="4" fill="rgba(0,0,0,0.2)"/>`
        );
        svgParts.push(
          renderBoardPieceGroupSvg(anim.data.player, anim.data.count, curX, curY, {
            scaleX: 2 - stretch,
            scaleY: stretch,
          })
        );
      }

      // 2) 상대 말 잡기 충돌 & 튕겨 나가는 연출 렌더링
      if (isBouncePhase && anim.data.destPos >= 1) {
        const destNd = BOARD_NODES[anim.data.destPos];
        const bT = Math.min(1, (animElapsed - anim.hopDur) / anim.bounceDur);

        if (anim.data.captured && anim.data.captured.length > 0) {
          // 충격 폭발 별 & "퍽!!" 텍스트
          if (bT < 0.65) {
            const boomScale = 0.7 + bT * 0.9;
            svgParts.push(
              `<g transform="translate(${destNd.x} ${destNd.y - 14}) scale(${boomScale})" opacity="${1 - bT}">
                <circle cx="0" cy="0" r="22" fill="#ffd84d" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 3"/>
                <text x="0" y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#dc2626">💥 퍽!!</text>
              </g>`
            );
          }

          // 잡힌 상대 말(들)이 포물선으로 빙글빙글 회전하며 화면 밖으로 날아감
          anim.data.captured.forEach((cap, idx) => {
            const dirX = destNd.x > 180 ? -1 : 1;
            const spread = idx === 0 ? 1 : 0.7;
            const flyX = destNd.x + dirX * bT * 175 * spread;
            const flyY = destNd.y - Math.sin(bT * Math.PI * 0.85) * 125 + bT * bT * 95;
            const spin = dirX * bT * 720;
            const alpha = Math.max(0, 1 - Math.max(0, (bT - 0.55) / 0.45));

            svgParts.push(
              renderBoardPieceGroupSvg(cap.player, cap.count, flyX, flyY, {
                rot: spin,
                opacity: alpha,
                shocked: true,
              })
            );
          });
        } else if (anim.data.destPos === GOAL) {
          // 완주 축하 이펙트
          svgParts.push(
            `<g transform="translate(${destNd.x} ${destNd.y - 26 - bT * 16})" opacity="${1 - bT}">
              <text x="0" y="0" text-anchor="middle" font-size="15" font-weight="900" fill="#059669">🎉 완주!</text>
            </g>`
          );
        }
      }

      // 도착 칸 플로팅 미리보기 말풍선 배지
      if (!anim && destNodeId >= 0 && previewBadgeText) {
        const dnd = BOARD_NODES[destNodeId];
        const bx = Math.max(48, Math.min(312, dnd.x));
        const by = dnd.y < 70 ? dnd.y + 34 : dnd.y - 28;
        svgParts.push(
          `<g data-node="${destNodeId}" style="cursor:pointer;">
            <rect x="${bx - 42}" y="${by - 12}" width="84" height="21" rx="10.5" fill="#10b981" stroke="#111827" stroke-width="2"/>
            <text x="${bx}" y="${by + 2}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffffff">${previewBadgeText}</text>
          </g>`
        );
      }

      boardSvgHost.innerHTML = `<svg viewBox="0 0 360 360" style="width:100%;height:100%;max-width:340px;max-height:340px;display:block;">${svgParts.join('')}</svg>`;

      if (!anim && isMyTurn && activeMoveVal !== null) {
        const mIdx = Math.min(selectedMoveIdx, state.pendingMoves.length - 1);

        boardSvgHost.querySelectorAll('[data-node]').forEach((el) => {
          const nid = Number(el.getAttribute('data-node'));
          if (nid === destNodeId && selectedPieceIdx >= 0) {
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              const pIdx = selectedPieceIdx;
              selectedPieceIdx = -1;
              ctx.sound('step');
              ctx.send({ t: 'move', moveIdx: mIdx, pieceIdx: pIdx });
            });
          }
        });

        boardSvgHost.querySelectorAll('[data-piece-player]').forEach((el) => {
          const pl = Number(el.getAttribute('data-piece-player'));
          const pIdx = Number(el.getAttribute('data-piece-idx'));
          const nid = Number(el.getAttribute('data-node'));
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (nid === destNodeId && selectedPieceIdx >= 0 && pl !== ctx.me) {
              const chosen = selectedPieceIdx;
              selectedPieceIdx = -1;
              ctx.sound('step');
              ctx.send({ t: 'move', moveIdx: mIdx, pieceIdx: chosen });
              return;
            }
            if (pl === ctx.me && pIdx >= 0 && movablePieces.has(pIdx)) {
              ctx.sound('tap');
              selectedPieceIdx = selectedPieceIdx === pIdx ? -1 : pIdx;
              drawAll(state);
            }
          });
        });
      }
    }

    function drawAll(state) {
      latestState = state;
      const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;

      if (selectedMoveIdx >= state.pendingMoves.length) selectedMoveIdx = 0;

      if (isMyTurn && state.pendingMoves.length > 0) {
        const activeVal = state.pendingMoves[selectedMoveIdx];
        const validIndices = [];
        state.pieces[ctx.me].forEach((pc, idx) => {
          if (simulateMove(pc.pos, pc.prev, activeVal)) validIndices.push(idx);
        });
        if (selectedPieceIdx >= 0 && !validIndices.includes(selectedPieceIdx)) {
          selectedPieceIdx = -1;
        }
        if (selectedPieceIdx < 0 && validIndices.length === 1) {
          selectedPieceIdx = validIndices[0];
        }
      } else {
        selectedPieceIdx = -1;
      }

      // 말 이동 애니메이션 트리거
      if (state.lastMoveAnim && state.lastMoveAnim.animId !== lastPlayedMoveAnimId) {
        lastPlayedMoveAnimId = state.lastMoveAnim.animId;
        startMoveAnimation(state.lastMoveAnim);
      }

      // 잡기 발생 시 약올리기/발끈 모드 자동 전환 + 봇 반응 도발
      if (state.lastCapture && state.lastCapture.atStep !== lastHandledCaptureStep) {
        lastHandledCaptureStep = state.lastCapture.atStep;
        const cap = state.lastCapture;
        if (ctx.me >= 0) {
          if (cap.by === ctx.me) {
            tauntMode = 'mock';
            renderEmoteButtons();
          } else if (cap.victims.includes(ctx.me)) {
            tauntMode = 'rage';
            renderEmoteButtons();
          }
        }
        // AI 봇이 잡았거나 잡혔을 때 0.7초 뒤 자동 약올리기/발끈 말풍선
        if (cap.by !== ctx.me) {
          const mockLine = TAUNT_MOCK_EMOTES[cap.atStep % TAUNT_MOCK_EMOTES.length];
          ctx.later(700, () => triggerEmote(cap.by, mockLine, false, true, 'mock'));
        } else if (cap.victims.length > 0 && cap.victims[0] !== ctx.me) {
          const victim = cap.victims[0];
          const rageLine = TAUNT_RAGE_EMOTES[cap.atStep % TAUNT_RAGE_EMOTES.length];
          ctx.later(750, () => triggerEmote(victim, rageLine, false, true, 'rage'));
        }
      }

      renderPlayersHeader(state);
      renderBenchBar(state);
      logBanner.textContent = state.log || '';

      // 윷가락 애니메이션
      if (state.lastRoll && state.lastRoll.rollId !== lastAnimRollId) {
        lastAnimRollId = state.lastRoll.rollId;
        playYutTumbleAnimation(state.lastRoll.sticks, state.lastRoll);
        if (state.n >= 2 && (state.lastRoll.val === 4 || state.lastRoll.val === 5)) {
          const opp = (state.lastRoll.by + 1) % state.n;
          if (opp !== ctx.me) {
            ctx.later(450, () => triggerEmote(opp, '헐 윷·모야?! 😱', false, false, 'normal'));
          }
        }
      } else if (!yutAnimTimer) {
        yutSvgHost.innerHTML = renderYutSticksSvg(state.lastRoll?.sticks, 0);
        yutBadge.textContent = state.lastRoll ? state.lastRoll.label : '윷을 던져봐!';
      }

      // 나온 윷 결과 칩 렌더링
      moveChipsRow.innerHTML = '';
      if (state.pendingMoves.length === 0) {
        const empty = document.createElement('span');
        css(empty, { fontSize: '11px', color: 'var(--soft)', fontWeight: '800' });
        empty.textContent =
          state.throwsLeft > 0 ? `🎲 남은 던지기: ${state.throwsLeft}회` : '이동 대기 중';
        moveChipsRow.appendChild(empty);
      } else {
        state.pendingMoves.forEach((val, idx) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          const active = isMyTurn && idx === selectedMoveIdx;
          css(chip, {
            padding: '4px 9px',
            borderRadius: '8px',
            border: '2px solid var(--ink)',
            background: active ? '#ffd84d' : 'var(--bg)',
            fontSize: '11.5px',
            fontWeight: '900',
            color: 'var(--ink)',
            cursor: isMyTurn ? 'pointer' : 'default',
            boxShadow: active ? '0 2px 0 var(--ink)' : 'none',
          });
          chip.textContent = `${shortMoveName(val)} (${val > 0 ? `+${val}` : val})`;
          if (isMyTurn) {
            chip.onclick = () => {
              ctx.sound('tap');
              selectedMoveIdx = idx;
              drawAll(state);
            };
          }
          moveChipsRow.appendChild(chip);
        });
      }

      // 하단 버튼 1: 윷 던지기
      throwBtn.disabled = !(isMyTurn && state.throwsLeft > 0);
      throwBtn.style.opacity = throwBtn.disabled ? '0.45' : '1';
      throwBtn.textContent =
        state.throwsLeft > 1 ? `🎲 윷 던지기! (${state.throwsLeft}회)` : '🎲 윷 던지기!';
      throwBtn.onclick = () => {
        if (throwBtn.disabled) return;
        ctx.sound('roll');
        ctx.send({ t: 'throw' });
      };

      // 하단 버튼 2: 선택한 말 이동 확정
      const activeVal = state.pendingMoves[selectedMoveIdx];
      const hasMoves = isMyTurn && state.pendingMoves.length > 0;
      const canConfirm = hasMoves && selectedPieceIdx >= 0;
      const waitingIdx = isMyTurn ? state.pieces[ctx.me].findIndex((pc) => pc.pos === -1) : -1;
      const canPickWaiting = hasMoves && !canConfirm && activeVal !== -1 && waitingIdx >= 0;

      if (canConfirm) {
        confirmMoveBtn.disabled = false;
        confirmMoveBtn.style.opacity = '1';
        confirmMoveBtn.style.background = '#6fd6b3';
        confirmMoveBtn.textContent = `✅ ${shortMoveName(activeVal)} 이동 확정!`;
        confirmMoveBtn.onclick = () => {
          const pIdx = selectedPieceIdx;
          selectedPieceIdx = -1;
          ctx.sound('step');
          ctx.send({ t: 'move', moveIdx: selectedMoveIdx, pieceIdx: pIdx });
        };
      } else if (canPickWaiting) {
        confirmMoveBtn.disabled = false;
        confirmMoveBtn.style.opacity = '1';
        confirmMoveBtn.style.background = '#fef08a';
        confirmMoveBtn.textContent = `🐣 새 말 선택하기`;
        confirmMoveBtn.onclick = () => {
          ctx.sound('tap');
          selectedPieceIdx = waitingIdx;
          drawAll(state);
        };
      } else {
        confirmMoveBtn.disabled = true;
        confirmMoveBtn.style.opacity = '0.45';
        confirmMoveBtn.style.background = 'var(--chip)';
        confirmMoveBtn.textContent = hasMoves ? '말을 먼저 터치!' : '이동 대기';
        confirmMoveBtn.onclick = null;
      }

      renderBoardSvg(state);
    }

    return {
      draw(state) {
        drawAll(state);
      },
      peek(p, data) {
        if (!data || typeof data.emote !== 'string') return;
        triggerEmote(p, data.emote, false, Boolean(data.big), data.kind || 'normal');
      },
      dispose() {
        clearTimeout(yutAnimTimer);
        clearTimeout(tauntBannerTimer);
        clearInterval(emoteSweepTimer);
        cancelAnimationFrame(moveAnimRaf);
      },
    };
  },
};