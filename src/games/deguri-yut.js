// 데구리 윷놀이: 4가락 윷을 던져 29칸 윷판을 돌고 4마리의 데구리 말을 먼저 완주시키는 2~4인 전통 보드게임
const GOAL = 99;
const PIECES_PER_PLAYER = 4;

const PLAYER_THEMES = [
  { name: '노랑', body: '#ffd84d', cheek: '#ff8fab', badge: '#f59e0b' },
  { name: '분홍', body: '#ff9ebb', cheek: '#ff595e', badge: '#ec4899' },
  { name: '민트', body: '#72efdd', cheek: '#ff8fab', badge: '#10b981' },
  { name: '하늘', body: '#90dbf4', cheek: '#ff8fab', badge: '#3b82f6' },
];

// 29칸 윷판 좌표 (viewBox 320 x 320)
const BOARD_NODES = [
  // 외곽 20칸 (0: 출발/도착, 5: 우상단 지름길, 10: 좌상단 지름길, 15: 좌하단 코너)
  { id: 0, x: 280, y: 280, corner: true, label: '출발' },
  { id: 1, x: 280, y: 232 },
  { id: 2, x: 280, y: 184 },
  { id: 3, x: 280, y: 136 },
  { id: 4, x: 280, y: 88 },
  { id: 5, x: 280, y: 40, corner: true, shortcut: true },
  { id: 6, x: 232, y: 40 },
  { id: 7, x: 184, y: 40 },
  { id: 8, x: 136, y: 40 },
  { id: 9, x: 88, y: 40 },
  { id: 10, x: 40, y: 40, corner: true, shortcut: true },
  { id: 11, x: 40, y: 88 },
  { id: 12, x: 40, y: 136 },
  { id: 13, x: 40, y: 184 },
  { id: 14, x: 40, y: 232 },
  { id: 15, x: 40, y: 280, corner: true },
  { id: 16, x: 88, y: 280 },
  { id: 17, x: 136, y: 280 },
  { id: 18, x: 184, y: 280 },
  { id: 19, x: 232, y: 280 },
  // 대각선 지름길 9칸 (20~24: 우상->좌하, 22: 방 중앙, 25~28: 좌상->우하)
  { id: 20, x: 240, y: 80 },
  { id: 21, x: 200, y: 120 },
  { id: 22, x: 160, y: 160, corner: true, shortcut: true, label: '방' },
  { id: 23, x: 120, y: 200 },
  { id: 24, x: 80, y: 240 },
  { id: 25, x: 80, y: 80 },
  { id: 26, x: 120, y: 120 },
  { id: 27, x: 200, y: 200 },
  { id: 28, x: 240, y: 240 },
];

const BOARD_LINES = [
  [0, 5],
  [5, 10],
  [10, 15],
  [15, 0],
  [5, 15],
  [10, 0],
];

// 기본 이전 칸 (빽도 판정용)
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
  if (val === 1) return '도 (1)';
  if (val === 2) return '개 (2)';
  if (val === 3) return '걸 (3)';
  if (val === 4) return '윷 (4)';
  if (val === 5) return '모 (5)';
  return `${val}`;
}

// 한 칸 전진 규칙 (startOfMove: 이번 이동의 첫 발걸음인지 여부)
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
  if (pos === 22) return 23; // 5번 코너에서 진입해 중앙을 통과하는 경우 직진
  if (pos === 23) return 24;
  if (pos === 24) return 15;
  if (pos === 25) return 26;
  if (pos === 26) return 22;
  if (pos === 27) return 28;
  return pos + 1;
}

function simulateMove(pos, prev, steps) {
  if (pos === GOAL) return null;
  if (steps === -1) {
    if (pos === -1) return null;
    const backPos = prev && prev >= 1 ? prev : DEFAULT_PREV[pos] || 19;
    return { pos: backPos, prev: DEFAULT_PREV[backPos] || -1 };
  }
  let cur = pos;
  let last = prev;
  for (let i = 0; i < steps; i++) {
    if (cur === GOAL) break;
    last = cur;
    cur = stepForward(cur, i === 0);
  }
  return { pos: cur, prev: cur === GOAL ? -1 : last };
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

function renderYutSticksSvg(sticks) {
  // sticks: [0|1, 0|1, 0|1, 0|1], 1 = 배(평평한 면), 0 = 등(둥근 면)
  const arr = sticks || [1, 0, 1, 0];
  const parts = arr.map((flat, idx) => {
    const x = 14 + idx * 44;
    const rot = flat ? (idx % 2 === 0 ? -4 : 4) : (idx % 2 === 0 ? 3 : -3);
    if (flat) {
      // 배 (밝은 나무색 + X자 홈 + 0번 윷은 빨간 별 빽도 표시)
      const mark =
        idx === 0
          ? `<polygon points="${x + 14},34 ${x + 16.5},39.5 ${x + 22.5},40 ${x + 18},44 ${x + 19.3},49.8 ${x + 14},46.6 ${x + 8.7},49.8 ${x + 10},44 ${x + 5.5},40 ${x + 11.5},39.5" fill="#ff595e" stroke="#2b2d42" stroke-width="1.2"/>
             <text x="${x + 14}" y="66" text-anchor="middle" font-size="9" font-weight="900" fill="#ff595e">빽도</text>`
          : `<line x1="${x + 8}" y1="22" x2="${x + 20}" y2="34" stroke="#8d6e63" stroke-width="2.2" stroke-linecap="round"/>
             <line x1="${x + 20}" y1="22" x2="${x + 8}" y2="34" stroke="#8d6e63" stroke-width="2.2" stroke-linecap="round"/>
             <line x1="${x + 8}" y1="50" x2="${x + 20}" y2="62" stroke="#8d6e63" stroke-width="2.2" stroke-linecap="round"/>
             <line x1="${x + 20}" y1="50" x2="${x + 8}" y2="62" stroke="#8d6e63" stroke-width="2.2" stroke-linecap="round"/>`;
      return `<g transform="rotate(${rot} ${x + 14} 42)">
        <rect x="${x}" y="8" width="28" height="68" rx="11" fill="#fff3d6" stroke="#2b2d42" stroke-width="2.2"/>
        ${mark}
      </g>`;
    }
    // 등 (짙은 갈색 나무 결)
    return `<g transform="rotate(${rot} ${x + 14} 42)">
      <rect x="${x}" y="8" width="28" height="68" rx="11" fill="#bc6c25" stroke="#2b2d42" stroke-width="2.2"/>
      <path d="M${x + 9},18 Q${x + 12},42 ${x + 9},66" fill="none" stroke="#8d5524" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M${x + 19},18 Q${x + 16},42 ${x + 19},66" fill="none" stroke="#8d5524" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;
  });
  return `<svg viewBox="0 0 192 84" width="184" height="78" style="display:block;">${parts.join('')}</svg>`;
}

function renderDeguriTokenSvg(playerIdx, stackCount = 1, size = 30) {
  const th = PLAYER_THEMES[playerIdx % PLAYER_THEMES.length];
  const badge =
    stackCount > 1
      ? `<circle cx="33" cy="11" r="8.5" fill="${th.badge}" stroke="#2b2d42" stroke-width="1.8"/>
         <text x="33" y="14.5" text-anchor="middle" font-size="10" font-weight="900" fill="#ffffff">×${stackCount}</text>`
      : '';
  return `<svg viewBox="0 0 44 44" width="${size}" height="${size}" style="display:block;overflow:visible;">
    <rect x="7" y="9" width="28" height="28" rx="9" fill="${th.body}" stroke="#2b2d42" stroke-width="2.2"/>
    <circle cx="16" cy="21" r="2.1" fill="#2b2d42"/>
    <circle cx="26" cy="21" r="2.1" fill="#2b2d42"/>
    <ellipse cx="13" cy="26" rx="2.6" ry="1.4" fill="${th.cheek}" opacity="0.85"/>
    <ellipse cx="29" cy="26" rx="2.6" ry="1.4" fill="${th.cheek}" opacity="0.85"/>
    <path d="M18,27 Q21,30.5 24,27" fill="none" stroke="#2b2d42" stroke-width="1.9" stroke-linecap="round"/>
    ${badge}
  </svg>`;
}

export default {
  id: 'deguri-yut',
  name: '데구리 윷놀이',
  desc: '4가락 윷을 던져 지름길·업기·잡기로 4마리 데구리를 먼저 완주시키는 2~4인 윷놀이',
  author: '민욱',
  minutes: '5분',
  players: { min: 2, max: 4 },
  rules: [
    '자기 차례에 "윷 던지기!"를 눌러 빽도(-1)·도(1)·개(2)·걸(3)·윷(4)·모(5) 중 하나를 뽑아요.',
    '윷이나 모가 나오거나 상대 말을 잡으면 한 번 더 던질 수 있어요! 내 말끼리 만나면 업어서 함께 이동해요.',
    '우상단·좌상단·중앙 지름길을 잘 활용해 4마리의 데구리 말을 가장 먼저 완주시키면 승리해요.',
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
    return 650 + Math.floor(rng() * 450);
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
            // 상대 말 잡기 최우선
            for (let opp = 0; opp < state.n; opp++) {
              if (opp === p) continue;
              const oppCount = state.pieces[opp].filter((opPc) => opPc.pos === sim.pos).length;
              if (oppCount > 0) score += 320 + oppCount * 60;
            }
            // 내 말 업기
            const myCount = state.pieces[p].filter((myPc) => myPc.pos === sim.pos).length;
            if (myCount > 0) score += 140;
            // 지름길 코너 착지
            if (sim.pos === 5 || sim.pos === 10 || sim.pos === 22) score += 110;
            // 새 말 출발 보너스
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

      const bonusTxt = val === 4 || val === 5 ? ' 한 번 더 던질 수 있어요!' : '';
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
      const sim = simulateMove(targetPc.pos, targetPc.prev, stepVal);
      if (!sim) return null;

      s.pendingMoves.splice(mIdx, 1);
      const originPos = targetPc.pos;

      // 같은 칸에 업혀 있는 내 말들 함께 이동
      const movingGroup =
        originPos >= 1
          ? s.pieces[p].filter((pc) => pc.pos === originPos)
          : [targetPc];

      for (const pc of movingGroup) {
        pc.pos = sim.pos;
        pc.prev = sim.prev;
      }

      if (sim.pos === GOAL) {
        s.log = `데구리 ${movingGroup.length}마리 완주 성공! 🎉`;
      } else {
        // 상대 말 잡기 확인
        let captured = 0;
        for (let opp = 0; opp < s.n; opp++) {
          if (opp === p) continue;
          for (const opPc of s.pieces[opp]) {
            if (opPc.pos === sim.pos) {
              opPc.pos = -1;
              opPc.prev = -1;
              captured++;
            }
          }
        }
        if (captured > 0) {
          s.throwsLeft += 1;
          s.log = `상대 말 ${captured}마리를 잡았다! 한 번 더 던지기! 🔥`;
        } else {
          const totalOnSpot = s.pieces[p].filter((pc) => pc.pos === sim.pos).length;
          if (totalOnSpot > movingGroup.length) {
            s.log = `데구리 ${totalOnSpot}마리 업기 성공!`;
          } else {
            s.log = `${moveLabel(stepVal)} 칸만큼 이동했어요.`;
          }
        }
      }

      // 게임 종료가 아니면 남은 이동 가능 여부 체크 및 턴 전환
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

    // 상단 상태 바
    const topBar = document.createElement('div');
    css(topBar, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '11px',
      padding: '6px 9px',
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      flexShrink: '0',
    });

    const turnRow = document.createElement('div');
    css(turnRow, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: '12px',
      fontWeight: '800',
      color: 'var(--ink)',
    });
    const turnBadge = document.createElement('span');
    const logText = document.createElement('span');
    css(logText, { fontSize: '11px', color: 'var(--soft)', fontWeight: '700', textAlign: 'right' });
    turnRow.append(turnBadge, logText);

    const playersRow = document.createElement('div');
    css(playersRow, { display: 'flex', flexWrap: 'wrap', gap: '4px' });

    topBar.append(turnRow, playersRow);

    // 중앙 윷판 영역
    const boardBox = document.createElement('div');
    css(boardBox, {
      flex: '1',
      minHeight: '0',
      background: '#fefae0',
      border: '2px solid var(--ink)',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      padding: '4px',
    });

    // 하단 윷가락 & 컨트롤 영역
    const ctrlBox = document.createElement('div');
    css(ctrlBox, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '12px',
      padding: '7px 9px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      flexShrink: '0',
    });

    const yutPanel = document.createElement('div');
    css(yutPanel, {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '2px',
      flexShrink: '0',
    });
    const yutSvgBox = document.createElement('div');
    const yutResultLbl = document.createElement('div');
    css(yutResultLbl, { fontSize: '12px', fontWeight: '900', color: 'var(--ink)' });
    yutPanel.append(yutSvgBox, yutResultLbl);

    const actionCol = document.createElement('div');
    css(actionCol, {
      flex: '1',
      minWidth: '0',
      display: 'flex',
      flexDirection: 'column',
      gap: '5px',
    });

    const movesChipRow = document.createElement('div');
    css(movesChipRow, { display: 'flex', flexWrap: 'wrap', gap: '4px', minHeight: '26px', alignItems: 'center' });

    const btnRow = document.createElement('div');
    css(btnRow, { display: 'flex', gap: '6px' });

    const throwBtn = document.createElement('button');
    throwBtn.type = 'button';
    css(throwBtn, {
      flex: '1',
      padding: '9px 6px',
      borderRadius: '9px',
      border: '2px solid var(--ink)',
      background: 'var(--accent)',
      color: '#fff',
      fontSize: '13px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '0 2px 0 var(--ink)',
    });
    throwBtn.textContent = '윷 던지기!';

    const spawnBtn = document.createElement('button');
    spawnBtn.type = 'button';
    css(spawnBtn, {
      flex: '1',
      padding: '9px 6px',
      borderRadius: '9px',
      border: '2px solid var(--ink)',
      background: '#ffd84d',
      color: 'var(--ink)',
      fontSize: '12px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '0 2px 0 var(--ink)',
    });
    spawnBtn.textContent = '새 말 출발';

    btnRow.append(throwBtn, spawnBtn);
    actionCol.append(movesChipRow, btnRow);
    ctrlBox.append(yutPanel, actionCol);

    wrap.append(topBar, boardBox, ctrlBox);
    ctx.board.appendChild(wrap);

    let selectedMoveIdx = 0;
    let lastAnimRollId = -1;

    function renderBoardSvg(state) {
      const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;
      const activeMoveVal =
        isMyTurn && state.pendingMoves.length > 0
          ? state.pendingMoves[Math.min(selectedMoveIdx, state.pendingMoves.length - 1)]
          : null;

      // 이동 가능한 후보 목적지 맵 (destPos -> pieceIdx)
      const destChoices = new Map();
      const movablePieces = new Set();
      if (isMyTurn && activeMoveVal !== null) {
        state.pieces[ctx.me].forEach((pc, pIdx) => {
          const sim = simulateMove(pc.pos, pc.prev, activeMoveVal);
          if (sim) {
            movablePieces.add(pIdx);
            if (!destChoices.has(sim.pos)) destChoices.set(sim.pos, pIdx);
          }
        });
      }

      const svgParts = [];
      // 윷판 배경 선
      for (const [a, b] of BOARD_LINES) {
        const na = BOARD_NODES[a];
        const nb = BOARD_NODES[b];
        svgParts.push(
          `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="#bc6c25" stroke-width="4" stroke-linecap="round"/>`
        );
      }

      // 29개 칸 노드
      for (const nd of BOARD_NODES) {
        const r = nd.corner ? 17 : 12;
        const isDest = destChoices.has(nd.id) || (nd.id === 0 && destChoices.has(GOAL));
        const fill = nd.id === 0 ? '#ffd166' : nd.shortcut ? '#ffccd5' : '#ffffff';
        if (isDest) {
          svgParts.push(
            `<circle cx="${nd.x}" cy="${nd.y}" r="${r + 5}" fill="#80ed99" fill-opacity="0.55" stroke="#10b981" stroke-width="2.2"/>`
          );
        }
        svgParts.push(
          `<circle cx="${nd.x}" cy="${nd.y}" r="${r}" fill="${fill}" stroke="#2b2d42" stroke-width="2.2" data-node="${nd.id}" style="cursor:${isDest ? 'pointer' : 'default'};"/>`
        );
        if (nd.label) {
          svgParts.push(
            `<text x="${nd.x}" y="${nd.y + 3.5}" text-anchor="middle" font-size="9" font-weight="900" fill="#2b2d42" pointer-events="none">${nd.label}</text>`
          );
        }
      }

      // 각 칸 위에 올라와 있는 말 그룹 렌더링
      for (let nodeId = 1; nodeId <= 28; nodeId++) {
        const nd = BOARD_NODES[nodeId];
        const occupants = [];
        for (let p = 0; p < state.n; p++) {
          const pIndices = [];
          state.pieces[p].forEach((pc, idx) => {
            if (pc.pos === nodeId) pIndices.push(idx);
          });
          if (pIndices.length > 0) {
            occupants.push({ player: p, count: pIndices.length, repIdx: pIndices[0] });
          }
        }
        occupants.forEach((occ, k) => {
          const offsetX = occupants.length > 1 ? (k === 0 ? -7 : 7) : 0;
          const canClickPiece = isMyTurn && occ.player === ctx.me && movablePieces.has(occ.repIdx);
          const th = PLAYER_THEMES[occ.player % PLAYER_THEMES.length];
          const px = nd.x + offsetX;
          const py = nd.y - 2;
          svgParts.push(
            `<g data-piece-player="${occ.player}" data-piece-idx="${occ.repIdx}" data-node="${nodeId}" style="cursor:${canClickPiece ? 'pointer' : 'default'};">
              ${canClickPiece ? `<circle cx="${px}" cy="${py}" r="16" fill="none" stroke="#ff595e" stroke-width="2.4" stroke-dasharray="3 2"/>` : ''}
              <rect x="${px - 11}" y="${py - 11}" width="22" height="22" rx="7" fill="${th.body}" stroke="#2b2d42" stroke-width="2"/>
              <circle cx="${px - 3.5}" cy="${py - 1.5}" r="1.7" fill="#2b2d42"/>
              <circle cx="${px + 3.5}" cy="${py - 1.5}" r="1.7" fill="#2b2d42"/>
              <path d="M${px - 2.5},${py + 3} Q${px},${py + 6} ${px + 2.5},${py + 3}" fill="none" stroke="#2b2d42" stroke-width="1.6" stroke-linecap="round"/>
              ${
                occ.count > 1
                  ? `<circle cx="${px + 10}" cy="${py - 10}" r="7" fill="${th.badge}" stroke="#2b2d42" stroke-width="1.5"/>
                     <text x="${px + 10}" y="${py - 7}" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff">×${occ.count}</text>`
                  : ''
              }
            </g>`
          );
        });
      }

      boardBox.innerHTML = `<svg viewBox="0 0 320 320" style="width:100%;height:100%;max-width:295px;max-height:295px;display:block;">${svgParts.join('')}</svg>`;

      // 클릭 이벤트 바인딩 (말 클릭 또는 목적지 칸 클릭)
      if (isMyTurn && activeMoveVal !== null) {
        const mIdx = Math.min(selectedMoveIdx, state.pendingMoves.length - 1);
        boardBox.querySelectorAll('[data-piece-player]').forEach((el) => {
          const pl = Number(el.getAttribute('data-piece-player'));
          const pIdx = Number(el.getAttribute('data-piece-idx'));
          if (pl === ctx.me && movablePieces.has(pIdx)) {
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              ctx.sound('step');
              ctx.send({ t: 'move', moveIdx: mIdx, pieceIdx: pIdx });
            });
          }
        });
        boardBox.querySelectorAll('[data-node]').forEach((el) => {
          const nid = Number(el.getAttribute('data-node'));
          const targetDest = nid === 0 && destChoices.has(GOAL) ? GOAL : nid;
          if (destChoices.has(targetDest)) {
            el.addEventListener('click', () => {
              const pIdx = destChoices.get(targetDest);
              ctx.sound('step');
              ctx.send({ t: 'move', moveIdx: mIdx, pieceIdx: pIdx });
            });
          }
        });
      }
    }

    return {
      draw(state) {
        const isMyTurn = ctx.me >= 0 && state.turn === ctx.me;
        const curName = ctx.names[state.turn] || `${state.turn + 1}P`;
        turnBadge.textContent = isMyTurn ? '내 차례!' : `${curName} 차례`;
        logText.textContent = state.log || '';

        // 플레이어별 말 현황 칩
        playersRow.innerHTML = '';
        for (let i = 0; i < state.n; i++) {
          const th = PLAYER_THEMES[i % PLAYER_THEMES.length];
          const waiting = state.pieces[i].filter((pc) => pc.pos === -1).length;
          const finished = state.pieces[i].filter((pc) => pc.pos === GOAL).length;
          const chip = document.createElement('div');
          css(chip, {
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '2px 7px',
            borderRadius: '7px',
            border: i === state.turn ? '2px solid var(--ink)' : '1px solid var(--line)',
            background: i === state.turn ? th.body : 'var(--chip)',
            fontSize: '11px',
            fontWeight: i === state.turn ? '800' : '600',
            color: 'var(--ink)',
          });
          chip.innerHTML = `${renderDeguriTokenSvg(i, 1, 16)}<span>${ctx.names[i]}: 대기 ${waiting} · 완주 ${finished}/${PIECES_PER_PLAYER}</span>`;
          playersRow.appendChild(chip);
        }

        // 윷가락 표시 및 던지기 연출
        yutSvgBox.innerHTML = renderYutSticksSvg(state.lastRoll?.sticks);
        yutResultLbl.textContent = state.lastRoll ? state.lastRoll.label : '윷을 던져봐!';
        if (state.lastRoll && state.lastRoll.rollId !== lastAnimRollId) {
          lastAnimRollId = state.lastRoll.rollId;
          yutSvgBox.style.transform = 'scale(1.12) rotate(-3deg)';
          ctx.later(180, () => {
            yutSvgBox.style.transform = 'none';
          });
        }

        // 선택된 이동 칩 보정
        if (selectedMoveIdx >= state.pendingMoves.length) selectedMoveIdx = 0;

        movesChipRow.innerHTML = '';
        if (state.pendingMoves.length === 0) {
          const empty = document.createElement('span');
          css(empty, { fontSize: '11px', color: 'var(--soft)', fontWeight: '700' });
          empty.textContent = state.throwsLeft > 0 ? `남은 던지기: ${state.throwsLeft}회` : '이동 대기 중';
          movesChipRow.appendChild(empty);
        } else {
          state.pendingMoves.forEach((val, idx) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            const active = isMyTurn && idx === selectedMoveIdx;
            css(chip, {
              padding: '3px 8px',
              borderRadius: '7px',
              border: '2px solid var(--ink)',
              background: active ? '#6fd6b3' : 'var(--bg)',
              fontSize: '11px',
              fontWeight: '900',
              color: 'var(--ink)',
              cursor: isMyTurn ? 'pointer' : 'default',
            });
            chip.textContent = moveLabel(val);
            if (isMyTurn) {
              chip.onclick = () => {
                ctx.sound('tap');
                selectedMoveIdx = idx;
                renderBoardSvg(state);
                this.draw(state);
              };
            }
            movesChipRow.appendChild(chip);
          });
        }

        // 하단 버튼 활성화 상태
        throwBtn.disabled = !(isMyTurn && state.throwsLeft > 0);
        throwBtn.style.opacity = throwBtn.disabled ? '0.45' : '1';
        throwBtn.textContent = state.throwsLeft > 1 ? `윷 던지기! (${state.throwsLeft}회)` : '윷 던지기!';
        throwBtn.onclick = () => {
          if (throwBtn.disabled) return;
          ctx.sound('roll');
          ctx.send({ t: 'throw' });
        };

        const activeVal = state.pendingMoves[selectedMoveIdx];
        const waitingIdx = isMyTurn ? state.pieces[ctx.me].findIndex((pc) => pc.pos === -1) : -1;
        const canSpawn = isMyTurn && state.pendingMoves.length > 0 && activeVal !== -1 && waitingIdx >= 0;
        spawnBtn.disabled = !canSpawn;
        spawnBtn.style.opacity = canSpawn ? '1' : '0.45';
        spawnBtn.onclick = () => {
          if (!canSpawn) return;
          ctx.sound('step');
          ctx.send({ t: 'move', moveIdx: selectedMoveIdx, pieceIdx: waitingIdx });
        };

        renderBoardSvg(state);
      },
    };
  },
};