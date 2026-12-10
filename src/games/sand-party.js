// 두근두근 미니파티: 7라운드 동안 13종의 데구리 미니게임을 동시에 풀고 속도로 경쟁하는 2~4인 실시간 게임
const ROUND_LIMIT_MS = 18000;
const TOTAL_ROUNDS = 7;
const RANK_POINTS = [100, 70, 45, 25];

const GAME_META = [
  { type: 'feed', title: '간식 먹이통 찾기', hint: '3번의 시식 반응을 보고 데구리가 좋아하는 통을 찾아!' },
  { type: 'apt-rescue', title: '불타는 아파트 옥상 구조', hint: '층 중앙을 망치로 때려 옥상 데구리를 구출해!' },
  { type: 'hat', title: '모자 속 데구리 찾기', hint: 'Lv.7+ 초고난도! 데구리가 숨은 모자를 끝까지 추적해!' },
  { type: 'fish', title: '어항 속 앞줄 데구리 찾기', hint: '겹쳐 헤엄치는 데구리 중 가장 앞쪽부터 차례로 터치!' },
  { type: 'spatial', title: '공간지각 입체 모양 맞추기', hint: '위·앞·옆 나무 블록 투영도와 일치하는 데구리 블록은?' },
  { type: 'lid', title: '열어! 뚜껑 열기', hint: '게이지가 최대가 되어 "열어!"가 뜰 때 정확히 클릭!' },
  { type: 'ladder', title: '데구리 왕관 사다리', hint: '불꽃을 피해 5줄 사다리를 올라 꼭대기 왕관을 차지해!' },
  { type: 'warm', title: '양손 비벼 따뜻하게', hint: '좌·우 버튼(또는 A/D, ←/→)을 번갈아 연타해 100°C 달성!' },
  { type: 'flag', title: '데구리 청기백기', hint: '데구리의 반전 지시문대로 주황·파랑 깃발을 조작해!' },
  { type: 'order', title: '숫자 순서 터치', hint: '1번부터 마지막 숫자까지 오름차순으로 빠르게 눌러!' },
  { type: 'arrows', title: '화살표 패턴 입력', hint: '제시된 긴 화살표 패턴을 순서대로 빠르게 입력!' },
  { type: 'memory', title: '짝 맞추기 기억력', hint: '잠깐 공개될 때 카드 위치를 외워 모든 짝을 맞춰!' },
  { type: 'math', title: '더 큰 수 고르기', hint: '양쪽 식 중 합이 더 큰 쪽을 연속으로 선택해!' },
];

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeRoundData(type, roundIdx, rng) {
  const lv = Math.min(7, roundIdx + 1);

  if (type === 'feed') {
    const answerBowl = Math.floor(rng() * 6);
    const others = shuffle([0, 1, 2, 3, 4, 5].filter((i) => i !== answerBowl), rng);
    const d1 = others[0];
    const d2 = others[1];
    const d3 = others[2];
    const d4 = others[3];
    const d5 = others[4];
    const trials = shuffle(
      [
        { bowls: shuffle([answerBowl, d1, d2], rng), happy: true },
        { bowls: shuffle([answerBowl, d1, d3], rng), happy: true },
        { bowls: shuffle([d1, d4, d5], rng), happy: false },
      ],
      rng
    );
    return { type, lv, answerBowl, trials };
  }

  if (type === 'apt-rescue') {
    const floors = Math.min(9, 5 + Math.floor(roundIdx / 2));
    const speed = 1.15 + roundIdx * 0.14;
    return { type, lv, floors, speed };
  }

  if (type === 'hat') {
    const hatLv = Math.max(7, lv + 4);
    const hatCount = 5;
    const targetSlot = Math.floor(rng() * hatCount);
    const swaps = 30 + roundIdx * 2;
    const ops = [];
    for (let s = 0; s < swaps; s++) {
      const modeRoll = rng();
      if (modeRoll < 0.34) {
        const order = shuffle([0, 1, 2, 3, 4], rng);
        ops.push({ kind: 'double', pairs: [[order[0], order[1]], [order[2], order[3]]] });
      } else if (modeRoll < 0.62) {
        const order = shuffle([0, 1, 2, 3, 4], rng);
        ops.push({ kind: 'triple', cycle: [order[0], order[1], order[2]] });
      } else {
        const order = shuffle([0, 1, 2, 3, 4], rng);
        ops.push({ kind: 'single', pairs: [[order[0], order[1]]] });
      }
    }
    return { type, lv: hatLv, hatCount, targetSlot, ops };
  }

  if (type === 'fish') {
    const count = Math.min(6, 4 + Math.floor(roundIdx / 3));
    const order = shuffle(Array.from({ length: count }, (_, i) => i), rng);
    const fishes = Array.from({ length: count }, (_, id) => ({
      id,
      z: order.indexOf(id) + 1,
      acc: id % 6,
      x: 22 + rng() * 56,
      y: 24 + rng() * 52,
      vx: (rng() < 0.5 ? -1 : 1) * (24 + roundIdx * 3.5 + rng() * 12),
      vy: (rng() < 0.5 ? -1 : 1) * (16 + roundIdx * 2.5 + rng() * 10),
    }));
    return { type, lv, count, fishes };
  }

  if (type === 'spatial') {
    const base = Array.from({ length: 3 }, () => Array(3).fill(0));
    const totalCells = 4 + Math.min(3, Math.floor(roundIdx / 2));
    let placed = 0;
    while (placed < totalCells) {
      const r = Math.floor(rng() * 3);
      const c = Math.floor(rng() * 3);
      if (base[r][c] < 3) {
        base[r][c]++;
        placed++;
      }
    }
    const cloneGrid = (g) => g.map((row) => [...row]);
    const options = [cloneGrid(base)];
    while (options.length < 4) {
      const cand = cloneGrid(base);
      const r = Math.floor(rng() * 3);
      const c = Math.floor(rng() * 3);
      cand[r][c] = (cand[r][c] + 1 + Math.floor(rng() * 2)) % 4;
      const sig = JSON.stringify(cand);
      if (!options.some((o) => JSON.stringify(o) === sig)) options.push(cand);
    }
    const shuffledOpts = shuffle(
      options.map((grid, idx) => ({ grid, isAnswer: idx === 0 })),
      rng
    );
    const answerIdx = shuffledOpts.findIndex((o) => o.isAnswer);
    return {
      type,
      lv,
      target: base,
      options: shuffledOpts.map((o) => o.grid),
      answerIdx,
    };
  }

  if (type === 'lid') {
    const speed = 1.45 + roundIdx * 0.16;
    return { type, lv, speed };
  }

  if (type === 'ladder') {
    const cols = 5;
    const height = 36 + roundIdx * 2;
    const rows = [];
    let safeCol = 2;
    for (let r = 0; r < height; r++) {
      if (r === 0 || r === height - 1) {
        rows.push(Array(cols).fill(0));
        continue;
      }
      const nextSafe = Math.max(0, Math.min(cols - 1, safeCol + (Math.floor(rng() * 3) - 1)));
      const row = Array(cols).fill(0);
      const fireCount = r % 2 === 1 ? Math.min(3, 1 + Math.floor(roundIdx / 2)) : 1;
      let placed = 0;
      let guard = 0;
      while (placed < fireCount && guard < 20) {
        guard++;
        const c = Math.floor(rng() * cols);
        if (c !== safeCol && c !== nextSafe && row[c] === 0) {
          row[c] = 1;
          placed++;
        }
      }
      safeCol = nextSafe;
      rows.push(row);
    }
    return { type, lv, cols, height, rows };
  }

  if (type === 'warm') {
    const targetTaps = 55 + roundIdx * 5;
    return { type, lv, targetTaps };
  }

  if (type === 'flag') {
    const steps = 4 + Math.min(2, Math.floor(roundIdx / 3));
    const prompts = [];
    let curO = false;
    let curB = false;
    for (let i = 0; i < steps; i++) {
      let nextO = rng() < 0.5;
      let nextB = rng() < 0.5;
      if (nextO === curO && nextB === curB) nextO = !nextO;
      const oTxt = nextO ? '주황 올려!' : '주황 내려!';
      const bTxt = nextB ? '파랑 올려!' : '파랑 내려!';
      const text =
        nextO && !nextB
          ? '파랑 올리지 말고 주황 올려!'
          : !nextO && nextB
          ? '주황 올리지 말고 파랑 올려!'
          : nextO && nextB
          ? '주황·파랑 둘 다 올려!'
          : '둘 다 올리지 말고 내려!';
      prompts.push({ text: `${text} (${oTxt} / ${bTxt})`, wantO: nextO, wantB: nextB });
      curO = nextO;
      curB = nextB;
    }
    return { type, lv, prompts };
  }

  if (type === 'order') {
    const size = roundIdx >= 4 ? 4 : 3;
    const maxNum = size * size;
    const nums = shuffle(Array.from({ length: maxNum }, (_, i) => i + 1), rng);
    return { type, lv, size, maxNum, nums };
  }

  if (type === 'arrows') {
    const len = 16 + roundIdx;
    const seq = Array.from({ length: len }, () => Math.floor(rng() * 4));
    return { type, lv, seq };
  }

  if (type === 'memory') {
    const pairs = roundIdx >= 3 ? 8 : 6;
    const pool = ['star', 'heart', 'flag', 'arrow', 'skull', 'stone', 'die', 'pawn'];
    const chosen = pool.slice(0, pairs);
    const deck = shuffle([...chosen, ...chosen], rng);
    return { type, lv, pairs, deck };
  }

  // math
  const count = 4 + Math.min(2, Math.floor(roundIdx / 3));
  const pairs = [];
  for (let i = 0; i < count; i++) {
    const base = 8 + roundIdx * 3;
    const a1 = base + Math.floor(rng() * 16);
    const a2 = 5 + Math.floor(rng() * 15);
    const b1 = base + Math.floor(rng() * 16);
    let b2 = 5 + Math.floor(rng() * 15);
    if (a1 + a2 === b1 + b2) b2 += 3;
    pairs.push({
      leftText: `${a1} + ${a2}`,
      rightText: `${b1} + ${b2}`,
      answer: a1 + a2 > b1 + b2 ? 0 : 1,
    });
  }
  return { type: 'math', lv, pairs };
}

export default {
  id: 'sand-party',
  name: '두근두근 미니파티',
  desc: '7라운드 동안 바뀌는 13종의 데구리 미니게임! 속도 경쟁으로 1등을 차지해요',
  author: '민욱',
  minutes: '4분',
  players: { min: 2, max: 4 },
  rules: [
    '총 7라운드 동안 매 라운드 무작위로 뽑히는 13종의 데구리 미니게임을 동시에 진행해요.',
    '라운드가 올라갈수록 난이도가 높아지며, 오답 시 개인 제한 시간이 차감되거나 스턴에 걸려요.',
    '제한 시간(18초) 안에 먼저 클리어할수록 순위 점수와 속도 보너스를 받아 우승해요.',
  ],
  score: {
    label: '누적 파티 점수',
    order: 'high',
    format: (v) => v + '점',
  },
  thumb(kit) {
    return kit.px(
      [
        '..kkkkkkkk..',
        '.kdyyyyyydk.',
        'kdyrrrrrrydk',
        'kyrwwwwwwryk',
        'kyrwkkkkwryk',
        'kyrwwwwwwryk',
        'kdyrrrrrrydk',
        '.kdyyyyyydk.',
        '..kkkkkkkk..',
        '....k..k....',
      ],
      0,
      { k: 'var(--ink)', d: '#e0a417', y: '#ffd84d', r: '#ff7a59', w: '#ffffff' }
    );
  },

  setup(n, rng) {
    const order = shuffle(GAME_META.map((g) => g.type), rng);
    const rounds = order.slice(0, TOTAL_ROUNDS).map((t, idx) => makeRoundData(t, idx, rng));
    return {
      n,
      round: 0,
      totalRounds: TOTAL_ROUNDS,
      rounds,
      scores: Array(n).fill(0),
      roundDone: Array(n).fill(null),
      lastSummary: null,
    };
  },

  actors(state) {
    if (state.round >= state.totalRounds) return [];
    const active = [];
    for (let i = 0; i < state.n; i++) {
      if (state.roundDone[i] === null) active.push(i);
    }
    return active;
  },

  current(state) {
    if (state.round >= state.totalRounds) return -1;
    return state.roundDone.findIndex((x) => x === null);
  },

  points(state, i) {
    return `${state.scores[i] || 0}점`;
  },

  botKey(state, p) {
    return `${state.round}-${state.roundDone[p] ? 1 : 0}`;
  },

  botDelay(state, p, rng) {
    return 5600 + state.round * 350 + Math.floor(rng() * 4400);
  },

  bot(state, p, rng) {
    if (state.round >= state.totalRounds || state.roundDone[p] !== null) return null;
    if (rng() < 0.08 + state.round * 0.015) return { t: 'timeout' };
    const ms = 3600 + state.round * 350 + Math.floor(rng() * 4500);
    return { t: 'clear', ms };
  },

  play(state, p, action) {
    if (!Number.isInteger(p) || p < 0 || p >= state.n) return null;
    if (state.round >= state.totalRounds || state.roundDone[p] !== null) return null;
    if (!action || (action.t !== 'clear' && action.t !== 'timeout')) return null;

    const s = structuredClone(state);
    if (action.t === 'clear') {
      const ms = Number(action.ms);
      if (!Number.isFinite(ms) || ms < 100 || ms > ROUND_LIMIT_MS + 3000) return null;
      const clearedCount = s.roundDone.filter((x) => x && x.ok).length;
      const rank = clearedCount + 1;
      const rankPts = RANK_POINTS[clearedCount] || 20;
      const clampedMs = Math.min(ROUND_LIMIT_MS, Math.max(500, Math.round(ms)));
      const speedBonus = Math.max(0, Math.round((ROUND_LIMIT_MS - clampedMs) / 320));
      const pts = rankPts + speedBonus;
      s.roundDone[p] = { ok: true, ms: clampedMs, pts, rank };
      s.scores[p] += pts;
    } else {
      s.roundDone[p] = { ok: false, ms: ROUND_LIMIT_MS, pts: 0, rank: 0 };
    }

    if (s.roundDone.every((x) => x !== null)) {
      s.lastSummary = {
        round: s.round,
        results: structuredClone(s.roundDone),
      };
      s.round += 1;
      s.roundDone = Array(s.n).fill(null);
    }
    return s;
  },

  result(state) {
    if (state.round < state.totalRounds) return null;
    const best = Math.max(...state.scores);
    const winners = state.scores.map((sc, i) => (sc === best ? i : -1)).filter((i) => i >= 0);
    return { winners, scores: [...state.scores] };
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
      gap: '7px',
      boxSizing: 'border-box',
      userSelect: 'none',
      overflow: 'hidden',
    });

    const topBox = document.createElement('div');
    css(topBox, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '12px',
      padding: '8px 10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '5px',
      flexShrink: '0',
    });

    const headRow = document.createElement('div');
    css(headRow, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: '13px',
      fontWeight: '800',
      color: 'var(--ink)',
    });

    const titleEl = document.createElement('span');
    titleEl.textContent = '준비 중…';

    const badgeWrap = document.createElement('div');
    css(badgeWrap, { display: 'flex', gap: '4px', alignItems: 'center' });

    const timeTextEl = document.createElement('span');
    css(timeTextEl, { fontSize: '11px', fontWeight: '700', color: 'var(--soft)' });
    timeTextEl.textContent = '18.0초';

    const rnumEl = document.createElement('span');
    css(rnumEl, {
      background: 'var(--accent)',
      color: '#fff',
      padding: '2px 8px',
      borderRadius: '999px',
      fontSize: '11px',
    });
    rnumEl.textContent = `1 / ${TOTAL_ROUNDS}`;

    badgeWrap.append(timeTextEl, rnumEl);
    headRow.append(titleEl, badgeWrap);

    const barBg = document.createElement('div');
    css(barBg, {
      width: '100%',
      height: '8px',
      background: 'var(--bg)',
      border: '1.5px solid var(--ink)',
      borderRadius: '999px',
      overflow: 'hidden',
    });
    const barEl = document.createElement('div');
    css(barEl, { height: '100%', width: '100%', background: 'var(--accent)' });
    barBg.appendChild(barEl);

    const peersEl = document.createElement('div');
    css(peersEl, { display: 'flex', flexWrap: 'wrap', gap: '4px' });

    topBox.append(headRow, barBg, peersEl);

    const stageEl = document.createElement('div');
    css(stageEl, {
      flex: '1',
      minHeight: '0',
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '14px',
      padding: '10px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
    });

    wrap.append(topBox, stageEl);
    ctx.board.appendChild(wrap);

    let latestState = null;
    let renderedRound = -1;
    let roundActive = false;
    let roundStartAt = 0;
    let penaltyMs = 0;
    let submittedThisRound = false;
    let rafId = 0;
    let livePcts = {};
    let cleanupGame = null;

    function clearStage() {
      if (cleanupGame) {
        try { cleanupGame(); } catch {}
        cleanupGame = null;
      }
      stageEl.innerHTML = '';
    }

    function applyTimePenalty(ms, label) {
      if (!roundActive) return;
      penaltyMs += ms;
      ctx.sound('bad');
      ctx.toast(`${label} (-${(ms / 1000).toFixed(1)}초)`);
    }

    function renderPeers(state) {
      peersEl.innerHTML = '';
      ctx.names.forEach((nm, i) => {
        const chip = document.createElement('span');
        const d = state.roundDone[i];
        css(chip, {
          fontSize: '11px',
          padding: '2px 7px',
          borderRadius: '6px',
          border: '1px solid var(--line)',
          background: d ? '#d1fae5' : 'var(--chip)',
          borderColor: d ? '#10b981' : 'var(--line)',
          fontWeight: d ? '700' : '500',
          color: 'var(--ink)',
        });
        if (d) {
          chip.textContent = `${nm}: ${d.ok ? `${d.rank}등 (${(d.ms / 1000).toFixed(1)}초)` : '시간초과'}`;
        } else {
          chip.textContent = `${nm}: ${livePcts[i] || 0}%`;
        }
        peersEl.appendChild(chip);
      });
    }

    function reportProgress(pct) {
      if (ctx.me >= 0) {
        livePcts[ctx.me] = pct;
        if (latestState) renderPeers(latestState);
        ctx.peek({ r: renderedRound, pct });
      }
    }

    function showBanner(iconHtml, heading, sub) {
      clearStage();
      const box = document.createElement('div');
      css(box, {
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        padding: '8px',
      });
      if (iconHtml) {
        const ic = document.createElement('div');
        css(ic, { width: '52px', height: '52px' });
        ic.innerHTML = iconHtml;
        box.appendChild(ic);
      }
      const h = document.createElement('h3');
      css(h, { margin: '0', fontSize: '19px', color: 'var(--ink)' });
      h.textContent = heading;
      box.appendChild(h);
      if (sub) {
        const p = document.createElement('p');
        css(p, { margin: '0', fontSize: '13px', color: 'var(--soft)' });
        p.textContent = sub;
        box.appendChild(p);
      }
      stageEl.appendChild(box);
      return box;
    }

    function finishLocalRound(ok) {
      if (!roundActive || submittedThisRound || ctx.me < 0) return;
      roundActive = false;
      submittedThisRound = true;
      cancelAnimationFrame(rafId);
      const elapsed = Math.max(300, Math.round(performance.now() - roundStartAt + penaltyMs));
      if (ok) {
        ctx.sound('good');
        showBanner(
          ctx.kit.icon('star'),
          `클리어! (${(elapsed / 1000).toFixed(2)}초)`,
          '다른 친구들이 끝낼 때까지 잠깐 기다려 줘!'
        );
        ctx.send({ t: 'clear', ms: elapsed }, { quiet: true });
      } else {
        ctx.sound('bad');
        showBanner(ctx.kit.icon('skull'), '시간 초과!', '다음 라운드를 준비할게!');
        ctx.send({ t: 'timeout' }, { quiet: true });
      }
    }

    function startTimerLoop() {
      cancelAnimationFrame(rafId);
      const tick = () => {
        if (!roundActive) return;
        const left = Math.max(0, ROUND_LIMIT_MS - (performance.now() - roundStartAt + penaltyMs));
        barEl.style.width = `${(left / ROUND_LIMIT_MS) * 100}%`;
        timeTextEl.textContent = `${(left / 1000).toFixed(1)}초`;
        if (left <= 0) {
          finishLocalRound(false);
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function makeTileBtn(labelHtml, extraStyle = {}) {
      const btn = document.createElement('button');
      btn.type = 'button';
      css(btn, {
        background: 'var(--cell)',
        border: '2px solid var(--ink)',
        borderRadius: '10px',
        fontSize: '20px',
        fontWeight: '800',
        color: 'var(--ink)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        padding: '4px',
        boxShadow: '0 2px 0 var(--shade)',
        ...extraStyle,
      });
      if (typeof labelHtml === 'string' && labelHtml.startsWith('<')) {
        btn.innerHTML = labelHtml;
      } else {
        btn.textContent = labelHtml;
      }
      return btn;
    }

    function mountMiniGame(data) {
      clearStage();
      if (ctx.me < 0) {
        const meta = GAME_META.find((g) => g.type === data.type) || {};
        showBanner(ctx.kit.mascot(5, 'wink'), '구경 중이에요', `${meta.title || ''} 진행 중!`);
        return;
      }

      roundActive = true;
      submittedThisRound = false;
      penaltyMs = 0;
      roundStartAt = performance.now();
      barEl.style.width = '100%';
      startTimerLoop();

      // 1. 간식 먹이통 찾기 (표 없이 시식 애니메이션 + 표정 추리)
      if (data.type === 'feed') {
        const BOWL_COLORS = ['#ff8fb1', '#ffd84d', '#6fd6b3', '#6f9bff', '#b892ff', '#ff9a6b'];
        const arena = document.createElement('div');
        css(arena, {
          position: 'relative',
          width: '100%',
          maxWidth: '300px',
          height: '250px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        });

        const statusBadge = document.createElement('div');
        css(statusBadge, {
          fontSize: '12px',
          fontWeight: '700',
          color: 'var(--ink)',
          marginBottom: '6px',
          background: 'var(--chip)',
          padding: '4px 10px',
          borderRadius: '999px',
          border: '1.5px solid var(--ink)',
        });
        statusBadge.textContent = '데구리 시식 중… 반응을 잘 봐!';

        const centerMascot = document.createElement('div');
        css(centerMascot, {
          width: '72px',
          height: '72px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: '2',
          transition: 'transform 0.2s',
        });
        centerMascot.innerHTML = ctx.kit.mascot(5, 'smile');
        arena.appendChild(centerMascot);

        const bowlEls = [];
        let readyToPick = false;

        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
          const bx = 50 + Math.cos(angle) * 38;
          const by = 50 + Math.sin(angle) * 37;
          const b = document.createElement('button');
          b.type = 'button';
          css(b, {
            position: 'absolute',
            left: `${bx}%`,
            top: `${by}%`,
            transform: 'translate(-50%, -50%)',
            width: '54px',
            height: '44px',
            borderRadius: '12px 12px 18px 18px',
            border: '2.5px solid var(--ink)',
            background: BOWL_COLORS[i],
            fontWeight: '800',
            fontSize: '15px',
            color: 'var(--ink)',
            cursor: 'pointer',
            boxShadow: '0 3px 0 var(--shade)',
            transition: 'transform 0.28s ease, left 0.28s ease, top 0.28s ease',
            zIndex: '3',
          });
          b.textContent = `${i + 1}번`;
          b.dataset.bx = `${bx}%`;
          b.dataset.by = `${by}%`;
          b.onclick = () => {
            if (!roundActive || !readyToPick) return;
            if (i === data.answerBowl) {
              reportProgress(100);
              finishLocalRound(true);
            } else {
              b.style.opacity = '0.35';
              b.disabled = true;
              centerMascot.innerHTML = ctx.kit.mascot(5, 'sad');
              applyTimePenalty(2500, '시큼한 먹이통이야!');
            }
          };
          arena.appendChild(b);
          bowlEls.push(b);
        }

        stageEl.append(statusBadge, arena);

        // 3회차 시식 애니메이션 순차 재생
        data.trials.forEach((tr, tIdx) => {
          const startAt = 250 + tIdx * 1350;
          ctx.later(startAt, () => {
            if (!roundActive) return;
            statusBadge.textContent = `${tIdx + 1}번째 시식 중…`;
            tr.bowls.forEach((bi, k) => {
              const el = bowlEls[bi];
              el.style.left = `${34 + k * 16}%`;
              el.style.top = '26%';
              el.style.transform = 'translate(-50%, -50%) scale(1.08)';
            });
          });
          ctx.later(startAt + 420, () => {
            if (!roundActive) return;
            if (tr.happy) {
              ctx.sound('good');
              centerMascot.innerHTML = ctx.kit.mascot(5, 'wow');
              centerMascot.style.transform = 'scale(1.16) translateY(-4px)';
              statusBadge.textContent = `${tIdx + 1}번째 결과: 좋아한다! 😍`;
            } else {
              ctx.sound('bad');
              centerMascot.innerHTML = ctx.kit.mascot(5, 'sad');
              centerMascot.style.transform = 'scale(0.94)';
              statusBadge.textContent = `${tIdx + 1}번째 결과: 시큼해한다! 😖`;
            }
          });
          ctx.later(startAt + 1080, () => {
            if (!roundActive) return;
            centerMascot.innerHTML = ctx.kit.mascot(5, 'smile');
            centerMascot.style.transform = 'none';
            tr.bowls.forEach((bi) => {
              const el = bowlEls[bi];
              el.style.left = el.dataset.bx;
              el.style.top = el.dataset.by;
              el.style.transform = 'translate(-50%, -50%)';
            });
            if (tIdx === data.trials.length - 1) {
              readyToPick = true;
              statusBadge.textContent = '좋아한 먹이통 1개를 눌러 줘!';
              reportProgress(50);
            }
          });
        });
        return;
      }

      // 2. 불타는 아파트 옥상 구조작전 (픽셀 데구리 망치 + 층 정중앙 타격 / 경계 스턴)
      if (data.type === 'apt-rescue') {
        let floors = Array.from({ length: data.floors }, (_, i) => data.floors - i);
        const totalFloors = data.floors;
        let stunnedUntil = 0;
        let hammerPhase = 0;
        let hammerRaf = 0;

        const field = document.createElement('div');
        css(field, {
          width: '100%',
          maxWidth: '320px',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          cursor: 'pointer',
          position: 'relative',
        });

        const hammerTrack = document.createElement('div');
        css(hammerTrack, {
          width: '66px',
          height: '240px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        });

        const hammerEl = document.createElement('div');
        css(hammerEl, {
          position: 'absolute',
          left: '4px',
          top: '0px',
          width: '58px',
          height: '44px',
          transformOrigin: 'left center',
          transition: 'transform 0.08s ease-out',
        });
        hammerEl.innerHTML = ctx.kit.px(
          [
            '....kkkkkk..',
            '...kdyyyydk.',
            'kkkdwykkywdk',
            'kkkdwwwwwwdk',
            'kkkdwykkywdk',
            '...kdyyyydk.',
            '....kkkkkk..',
          ],
          0,
          { k: 'var(--ink)', d: '#e0623a', y: '#ffd84d', w: '#ffffff' }
        );
        hammerTrack.appendChild(hammerEl);

        const bldgCol = document.createElement('div');
        css(bldgCol, {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          width: '140px',
        });

        const roofEl = document.createElement('div');
        css(roofEl, { width: '40px', height: '40px', marginBottom: '2px' });
        roofEl.innerHTML = ctx.kit.mascot(3, 'wow');

        const floorsBox = document.createElement('div');
        css(floorsBox, {
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          width: '100%',
        });

        const matEl = document.createElement('div');
        css(matEl, {
          width: '148px',
          height: '14px',
          marginTop: '4px',
          background: '#6fd6b3',
          border: '2px solid var(--ink)',
          borderRadius: '6px',
          fontSize: '10px',
          fontWeight: '800',
          textAlign: 'center',
          lineHeight: '11px',
        });
        matEl.textContent = '구조 에어매트';

        bldgCol.append(roofEl, floorsBox, matEl);
        field.append(hammerTrack, bldgCol);
        stageEl.appendChild(field);

        function drawFloors() {
          floorsBox.innerHTML = '';
          const hPerFloor = Math.max(20, Math.min(34, Math.floor(175 / totalFloors)));
          floors.forEach((fNum) => {
            const row = document.createElement('div');
            css(row, {
              width: '100%',
              height: `${hPerFloor}px`,
              background: '#ff9a6b',
              border: '2px solid var(--ink)',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 10px',
              boxSizing: 'border-box',
              fontSize: '12px',
              fontWeight: '800',
              color: 'var(--ink)',
            });
            row.dataset.fnum = String(fNum);
            row.innerHTML = `<span>${fNum}층</span><span>🔥 🪟 🔥</span>`;
            floorsBox.appendChild(row);
          });
        }
        drawFloors();

        const moveHammer = () => {
          if (!roundActive) return;
          if (performance.now() >= stunnedUntil) {
            hammerPhase += 0.032 * data.speed;
          }
          const trackH = hammerTrack.clientHeight || 240;
          const y = ((Math.sin(hammerPhase) + 1) / 2) * (trackH - 44);
          hammerEl.style.top = `${y}px`;
          hammerRaf = requestAnimationFrame(moveHammer);
        };
        hammerRaf = requestAnimationFrame(moveHammer);

        const swingHammer = () => {
          if (!roundActive) return;
          if (performance.now() < stunnedUntil) return;
          hammerEl.style.transform = 'translateX(24px) rotate(12deg)';
          ctx.later(110, () => {
            hammerEl.style.transform = 'none';
          });

          const hRect = hammerEl.getBoundingClientRect();
          const aimY = hRect.top + hRect.height / 2;
          const rowEls = [...floorsBox.children];
          let hitIdx = -1;
          let seamMsg = '';

          for (let i = 0; i < rowEls.length; i++) {
            const r = rowEls[i].getBoundingClientRect();
            const margin = r.height * 0.16;
            if (aimY >= r.top + margin && aimY <= r.bottom - margin) {
              hitIdx = i;
              break;
            }
            if (aimY >= r.top - 4 && aimY < r.top + margin) {
              seamMsg = i > 0 ? `${floors[i - 1]}층-${floors[i]}층 경계!` : '옥상 난간 경계!';
              break;
            }
            if (aimY > r.bottom - margin && aimY <= r.bottom + 4) {
              seamMsg = i < rowEls.length - 1 ? `${floors[i]}층-${floors[i + 1]}층 경계!` : '바닥 경계!';
              break;
            }
          }

          if (hitIdx >= 0) {
            ctx.sound('step');
            floors.splice(hitIdx, 1);
            drawFloors();
            const cleared = totalFloors - floors.length;
            reportProgress(Math.round((cleared / totalFloors) * 100));
            if (floors.length === 0) {
              finishLocalRound(true);
            }
          } else {
            ctx.sound('bad');
            stunnedUntil = performance.now() + 500;
            ctx.toast(`${seamMsg || '허공 헛스윙!'} 0.5초 스턴! 💫`);
          }
        };

        field.onclick = swingHammer;
        const onKey = (e) => {
          if (e.code === 'Space') {
            e.preventDefault();
            swingHammer();
          }
        };
        window.addEventListener('keydown', onKey);
        cleanupGame = () => {
          cancelAnimationFrame(hammerRaf);
          window.removeEventListener('keydown', onKey);
        };
        return;
      }

      // 3. 모자 속 데구리 찾기 (Lv.7+ · 번호 제거 · 가로 포물선 스왑)
      if (data.type === 'hat') {
        const info = document.createElement('div');
        css(info, { fontSize: '12px', fontWeight: '800', color: 'var(--ink)', marginBottom: '16px' });
        info.textContent = `Lv.${data.lv} · 데구리 위치를 잘 기억해!`;

        const row = document.createElement('div');
        css(row, {
          position: 'relative',
          width: '100%',
          maxWidth: '320px',
          height: '130px',
        });

        const slots = [0, 1, 2, 3, 4]; // slot -> hatId
        const hats = [];
        let canPick = false;

        for (let id = 0; id < 5; id++) {
          const holder = document.createElement('button');
          holder.type = 'button';
          css(holder, {
            position: 'absolute',
            left: `${id * 20}%`,
            top: '36px',
            width: '20%',
            height: '64px',
            background: 'transparent',
            border: 'none',
            padding: '0',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          });

          const deguriEl = document.createElement('div');
          css(deguriEl, {
            position: 'absolute',
            bottom: '4px',
            width: '36px',
            height: '36px',
            display: 'none',
            visibility: 'hidden',
          });
          if (id === data.targetSlot) {
            deguriEl.innerHTML = ctx.kit.mascot(3, 'wink');
          }

          const capEl = document.createElement('div');
          css(capEl, {
            width: '48px',
            height: '46px',
            background: '#4a5568',
            border: '2.5px solid var(--ink)',
            borderRadius: '14px 14px 4px 4px',
            borderBottom: '8px solid var(--accent)',
            boxSizing: 'border-box',
            transition: 'transform 0.25s ease',
            zIndex: '2',
          });

          holder.append(deguriEl, capEl);
          holder.onclick = () => {
            if (!roundActive || !canPick) return;
            if (id === data.targetSlot) {
              deguriEl.style.display = 'block';
              deguriEl.style.visibility = 'visible';
              capEl.style.transform = 'translateY(-32px)';
              reportProgress(100);
              finishLocalRound(true);
            } else {
              canPick = false;
              capEl.style.transform = 'translateY(-28px)';
              applyTimePenalty(2000, '빈 모자야!');
              ctx.later(420, () => {
                capEl.style.transform = 'none';
                canPick = true;
              });
            }
          };

          row.appendChild(holder);
          hats.push({ id, holder, deguriEl, capEl });
        }

        stageEl.append(info, row);

        // 시작 시 1.1초간 데구리 공개 후 완전히 숨김
        const targetHat = hats[data.targetSlot];
        targetHat.deguriEl.style.display = 'block';
        targetHat.deguriEl.style.visibility = 'visible';
        targetHat.capEl.style.transform = 'translateY(-32px)';

        ctx.later(1100, () => {
          if (!roundActive) return;
          targetHat.capEl.style.transform = 'none';
          ctx.later(220, () => {
            if (!roundActive) return;
            targetHat.deguriEl.style.display = 'none';
            targetHat.deguriEl.style.visibility = 'hidden';
            runSwaps(0);
          });
        });

        function animatePair(slotA, slotB, dur, arcDir) {
          const hatA = hats[slots[slotA]];
          const hatB = hats[slots[slotB]];
          const startX_A = slotA * 20;
          const startX_B = slotB * 20;
          const t0 = performance.now();
          return new Promise((resolve) => {
            const step = (now) => {
              if (!roundActive) return resolve();
              const t = Math.min(1, (now - t0) / dur);
              const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
              const arc = Math.sin(t * Math.PI) * 32 * arcDir;
              hatA.holder.style.left = `${startX_A + (startX_B - startX_A) * ease}%`;
              hatA.holder.style.top = `${36 - arc}px`;
              hatB.holder.style.left = `${startX_B + (startX_A - startX_B) * ease}%`;
              hatB.holder.style.top = `${36 + arc}px`;
              if (t < 1) requestAnimationFrame(step);
              else {
                hatA.holder.style.top = '36px';
                hatB.holder.style.top = '36px';
                resolve();
              }
            };
            requestAnimationFrame(step);
          });
        }

        async function runSwaps(idx) {
          if (!roundActive) return;
          if (idx >= data.ops.length) {
            info.textContent = '데구리가 들어있는 모자를 골라!';
            canPick = true;
            reportProgress(60);
            return;
          }
          info.textContent = `셔플 중… (${idx + 1} / ${data.ops.length}회)`;
          const op = data.ops[idx];
          const dur = 265;
          if (op.kind === 'triple') {
            const [a, b, c] = op.cycle;
            const hA = slots[a], hB = slots[b], hC = slots[c];
            await Promise.all([animatePair(a, b, dur, 1), animatePair(b, c, dur, -1)]);
            slots[a] = hC;
            slots[b] = hA;
            slots[c] = hB;
            [a, b, c].forEach((s) => {
              hats[slots[s]].holder.style.left = `${s * 20}%`;
            });
          } else {
            await Promise.all(op.pairs.map(([a, b], k) => animatePair(a, b, dur, k === 0 ? 1 : -1)));
            for (const [a, b] of op.pairs) {
              const tmp = slots[a];
              slots[a] = slots[b];
              slots[b] = tmp;
              hats[slots[a]].holder.style.left = `${a * 20}%`;
              hats[slots[b]].holder.style.left = `${b * 20}%`;
            }
          }
          ctx.later(25, () => runSwaps(idx + 1));
        }
        return;
      }

      // 4. 어항 속 앞줄 데구리 찾기
      if (data.type === 'fish') {
        const tank = document.createElement('div');
        css(tank, {
          position: 'relative',
          width: '100%',
          maxWidth: '320px',
          height: '240px',
          background: '#cfe8ff',
          border: '2.5px solid var(--ink)',
          borderRadius: '14px',
          overflow: 'hidden',
        });
        stageEl.appendChild(tank);

        const ACC_COLORS = ['#ff7a59', '#ffd84d', '#6fd6b3', '#b892ff', '#ff8fb1', '#5b7cff'];
        const stateFishes = data.fishes.map((f) => ({ ...f, cleared: false }));
        const els = new Map();

        stateFishes.forEach((f) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          css(btn, {
            position: 'absolute',
            left: `${f.x}%`,
            top: `${f.y}%`,
            transform: 'translate(-50%, -50%)',
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            background: ACC_COLORS[f.acc],
            border: '2.5px solid var(--ink)',
            zIndex: String(f.z * 10),
            cursor: 'pointer',
            padding: '4px',
            boxShadow: '0 3px 0 rgba(0,0,0,0.25)',
          });
          btn.innerHTML = ctx.kit.mascot(3, 'smile');
          btn.onclick = () => {
            if (!roundActive || f.cleared) return;
            const remaining = stateFishes.filter((x) => !x.cleared);
            const frontZ = Math.max(...remaining.map((x) => x.z));
            if (f.z === frontZ) {
              ctx.sound('step');
              f.cleared = true;
              btn.style.display = 'none';
              const done = stateFishes.filter((x) => x.cleared).length;
              reportProgress(Math.round((done / data.count) * 100));
              if (done >= data.count) finishLocalRound(true);
            } else {
              applyTimePenalty(2500, '더 앞에 있는 데구리가 있어!');
            }
          };
          tank.appendChild(btn);
          els.set(f.id, btn);
        });

        let lastT = performance.now();
        let swimRaf = 0;
        const swim = (now) => {
          if (!roundActive) return;
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          for (const f of stateFishes) {
            if (f.cleared) continue;
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            if (f.x < 12) { f.x = 12; f.vx = Math.abs(f.vx); }
            if (f.x > 88) { f.x = 88; f.vx = -Math.abs(f.vx); }
            if (f.y < 14) { f.y = 14; f.vy = Math.abs(f.vy); }
            if (f.y > 86) { f.y = 86; f.vy = -Math.abs(f.vy); }
            const el = els.get(f.id);
            el.style.left = `${f.x}%`;
            el.style.top = `${f.y}%`;
          }
          swimRaf = requestAnimationFrame(swim);
        };
        swimRaf = requestAnimationFrame(swim);
        cleanupGame = () => cancelAnimationFrame(swimRaf);
        return;
      }

      // 5. 공간지각 입체 모양 맞추기 (위·앞·옆 나무 블록 투영도 + 데구리 블록 선택지)
      if (data.type === 'spatial') {
        const topView = data.target.map((row) => row.map((v) => v));
        const frontView = [0, 1, 2].map((c) => Math.max(data.target[0][c], data.target[1][c], data.target[2][c]));
        const sideView = [0, 1, 2].map((r) => Math.max(data.target[r][0], data.target[r][1], data.target[r][2]));

        const viewsRow = document.createElement('div');
        css(viewsRow, { display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'flex-end' });

        function woodBox(label, grid2d) {
          const box = document.createElement('div');
          css(box, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' });
          const g = document.createElement('div');
          css(g, {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 18px)',
            gap: '2px',
            background: 'var(--bg)',
            padding: '4px',
            border: '1.5px solid var(--ink)',
            borderRadius: '6px',
          });
          grid2d.flat().forEach((val) => {
            const cell = document.createElement('div');
            css(cell, {
              width: '18px',
              height: '18px',
              borderRadius: '3px',
              border: '1px solid var(--ink)',
              background: val > 0 ? '#d4a373' : '#fff',
              fontSize: '10px',
              fontWeight: '800',
              textAlign: 'center',
              lineHeight: '16px',
            });
            cell.textContent = val > 0 ? String(val) : '';
            g.appendChild(cell);
          });
          const cap = document.createElement('span');
          css(cap, { fontSize: '11px', fontWeight: '700' });
          cap.textContent = label;
          box.append(g, cap);
          return box;
        }

        const front2d = [3, 2, 1].map((h) => frontView.map((v) => (v >= h ? 1 : 0)));
        const side2d = [3, 2, 1].map((h) => sideView.map((v) => (v >= h ? 1 : 0)));
        viewsRow.append(woodBox('위에서 본 모습', topView), woodBox('앞에서 본 모습', front2d), woodBox('옆에서 본 모습', side2d));

        const optsGrid = document.createElement('div');
        css(optsGrid, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', width: '100%', maxWidth: '300px' });

        data.options.forEach((grid, idx) => {
          const btn = makeTileBtn('', { height: '74px', flexDirection: 'column', gap: '2px' });
          const mini = document.createElement('div');
          css(mini, { display: 'grid', gridTemplateColumns: 'repeat(3, 16px)', gap: '2px' });
          const layerCols = ['#fff', '#fff8e7', '#ffd84d', '#ff8fb1'];
          grid.flat().forEach((h) => {
            const c = document.createElement('div');
            css(c, {
              width: '16px',
              height: '16px',
              border: '1px solid var(--ink)',
              borderRadius: '3px',
              background: layerCols[h],
              fontSize: '10px',
              lineHeight: '14px',
            });
            c.textContent = h > 0 ? `${h}` : '';
            mini.appendChild(c);
          });
          const lbl = document.createElement('span');
          css(lbl, { fontSize: '11px' });
          lbl.textContent = `${idx + 1}번 데구리 블록`;
          btn.append(mini, lbl);
          btn.onclick = () => {
            if (!roundActive) return;
            if (idx === data.answerIdx) {
              reportProgress(100);
              finishLocalRound(true);
            } else {
              applyTimePenalty(2500, '투영도와 다른 모양이야!');
            }
          };
          optsGrid.appendChild(btn);
        });

        stageEl.append(viewsRow, optsGrid);
        return;
      }

      // 6. 열어! 뚜껑 열기
      if (data.type === 'lid') {
        let phase = 0;
        let lidRaf = 0;
        let cooldown = 0;

        const ring = document.createElement('div');
        css(ring, {
          width: '132px',
          height: '132px',
          borderRadius: '50%',
          border: '3px dashed var(--ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          cursor: 'pointer',
          background: 'var(--bg)',
        });

        const fillCircle = document.createElement('div');
        css(fillCircle, {
          width: '30px',
          height: '30px',
          borderRadius: '50%',
          background: '#ffd84d',
          border: '2.5px solid var(--ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: '900',
          fontSize: '22px',
          color: 'var(--ink)',
        });
        ring.appendChild(fillCircle);

        const cheer = document.createElement('div');
        css(cheer, { marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700' });
        cheer.innerHTML = `${ctx.kit.mascot(3, 'wow')}<span>글자가 뜰 때 눌러!</span>`;

        stageEl.append(ring, cheer);

        const updateGauge = () => {
          if (!roundActive) return;
          phase += 0.045 * data.speed;
          const ratio = (Math.sin(phase) + 1) / 2;
          const size = 28 + ratio * 100;
          fillCircle.style.width = `${size}px`;
          fillCircle.style.height = `${size}px`;
          if (ratio >= 0.86) {
            fillCircle.style.background = '#ff7a59';
            fillCircle.style.color = '#fff';
            fillCircle.textContent = '열어!';
          } else {
            fillCircle.style.background = '#ffd84d';
            fillCircle.textContent = '';
          }
          lidRaf = requestAnimationFrame(updateGauge);
        };
        lidRaf = requestAnimationFrame(updateGauge);

        const tryOpen = () => {
          if (!roundActive || performance.now() < cooldown) return;
          const ratio = (Math.sin(phase) + 1) / 2;
          if (ratio >= 0.84) {
            reportProgress(100);
            finishLocalRound(true);
          } else {
            cooldown = performance.now() + 350;
            applyTimePenalty(1500, '아직 "열어!" 타이밍이 아니야!');
          }
        };

        ring.onclick = tryOpen;
        const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); tryOpen(); } };
        window.addEventListener('keydown', onKey);
        cleanupGame = () => {
          cancelAnimationFrame(lidRaf);
          window.removeEventListener('keydown', onKey);
        };
        return;
      }

      // 7. 데구리 왕관 사다리
      if (data.type === 'ladder') {
        let curRow = 0;
        let curCol = 2;

        const info = document.createElement('div');
        css(info, { fontSize: '12px', fontWeight: '800', marginBottom: '6px' });

        const viewport = document.createElement('div');
        css(viewport, {
          width: '100%',
          maxWidth: '290px',
          height: '175px',
          border: '2px solid var(--ink)',
          borderRadius: '10px',
          background: 'var(--bg)',
          padding: '6px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        });

        const ctrl = document.createElement('div');
        css(ctrl, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', width: '100%', maxWidth: '290px', marginTop: '8px' });

        function renderLadder() {
          info.textContent = `높이: ${curRow} / ${data.height - 1}층 👑`;
          viewport.innerHTML = '';
          const startR = Math.min(data.height - 5, Math.max(0, curRow - 1));
          for (let r = startR + 4; r >= startR; r--) {
            const line = document.createElement('div');
            css(line, { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', height: '28px' });
            for (let c = 0; c < 5; c++) {
              const cell = document.createElement('div');
              css(cell, {
                border: '1.5px solid var(--line)',
                borderRadius: '6px',
                background: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
              });
              if (r === curRow && c === curCol) {
                cell.style.background = '#ffd84d';
                cell.innerHTML = ctx.kit.mascot(2, 'wow');
              } else if (r === data.height - 1) {
                cell.textContent = '👑';
              } else if (data.rows[r][c] === 1) {
                cell.style.background = '#ffe4e6';
                cell.textContent = '🔥';
              } else {
                cell.textContent = '═';
              }
              line.appendChild(cell);
            }
            viewport.appendChild(line);
          }
        }

        function moveStep(dc) {
          if (!roundActive) return;
          const nextCol = Math.max(0, Math.min(4, curCol + dc));
          const nextRow = Math.min(data.height - 1, curRow + 1);
          if (data.rows[nextRow][nextCol] === 1) {
            curRow = Math.max(0, curRow - 2);
            applyTimePenalty(1500, '불꽃에 닿았어!');
            renderLadder();
            return;
          }
          ctx.sound('step');
          curCol = nextCol;
          curRow = nextRow;
          reportProgress(Math.round((curRow / (data.height - 1)) * 100));
          if (curRow >= data.height - 1) {
            finishLocalRound(true);
            return;
          }
          renderLadder();
        }

        const btnL = makeTileBtn('↖ 왼쪽 위', { fontSize: '13px', padding: '8px' });
        const btnU = makeTileBtn('⬆ 바로 위', { fontSize: '13px', padding: '8px' });
        const btnR = makeTileBtn('↗ 오른쪽 위', { fontSize: '13px', padding: '8px' });
        btnL.onclick = () => moveStep(-1);
        btnU.onclick = () => moveStep(0);
        btnR.onclick = () => moveStep(1);
        ctrl.append(btnL, btnU, btnR);

        stageEl.append(info, viewport, ctrl);
        renderLadder();

        const onKey = (e) => {
          if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveStep(-1);
          else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') moveStep(0);
          else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveStep(1);
        };
        window.addEventListener('keydown', onKey);
        cleanupGame = () => window.removeEventListener('keydown', onKey);
        return;
      }

      // 8. 양손 비벼 따뜻하게 (데구리 뎁히기)
      if (data.type === 'warm') {
        let heat = 0;
        let lastSide = '';

        const status = document.createElement('div');
        css(status, { fontSize: '15px', fontWeight: '800', marginBottom: '6px' });

        const mascotBox = document.createElement('div');
        css(mascotBox, {
          width: '92px',
          height: '92px',
          borderRadius: '18px',
          border: '2.5px solid var(--ink)',
          background: '#dbeafe',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '12px',
        });
        mascotBox.innerHTML = ctx.kit.mascot(6, 'sad');

        const btnRow = document.createElement('div');
        css(btnRow, { display: 'flex', gap: '12px', width: '100%', maxWidth: '300px' });

        const leftBtn = makeTileBtn('🧤 왼손 (A / ←)', { flex: '1', height: '64px', fontSize: '15px' });
        const rightBtn = makeTileBtn('🧤 오른손 (D / →)', { flex: '1', height: '64px', fontSize: '15px' });

        function updateWarmUI() {
          const pct = Math.min(100, Math.round((heat / data.targetTaps) * 100));
          status.textContent = `체온: ${pct}°C / 100°C`;
          if (pct >= 70) {
            mascotBox.style.background = '#fed7aa';
            mascotBox.innerHTML = ctx.kit.mascot(6, 'wow');
          } else if (pct >= 35) {
            mascotBox.style.background = '#fef08a';
            mascotBox.innerHTML = ctx.kit.mascot(6, 'smile');
          } else {
            mascotBox.style.background = '#dbeafe';
            mascotBox.innerHTML = ctx.kit.mascot(6, 'sad');
          }
        }

        function rub(side) {
          if (!roundActive) return;
          if (lastSide === side) return;
          lastSide = side;
          ctx.sound('step');
          heat += 1;
          const pct = Math.min(100, Math.round((heat / data.targetTaps) * 100));
          reportProgress(pct);
          updateWarmUI();
          if (heat >= data.targetTaps) finishLocalRound(true);
        }

        leftBtn.onclick = () => rub('L');
        rightBtn.onclick = () => rub('R');
        btnRow.append(leftBtn, rightBtn);
        stageEl.append(status, mascotBox, btnRow);
        updateWarmUI();

        const coolTimer = setInterval(() => {
          if (!roundActive) return;
          if (heat > 0) {
            heat = Math.max(0, heat - 0.5);
            updateWarmUI();
          }
        }, 250);

        const onKey = (e) => {
          if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') rub('L');
          else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') rub('R');
        };
        window.addEventListener('keydown', onKey);
        cleanupGame = () => {
          clearInterval(coolTimer);
          window.removeEventListener('keydown', onKey);
        };
        return;
      }

      // 9. 데구리 청기백기
      if (data.type === 'flag') {
        let stepIdx = 0;
        let orangeUp = false;
        let blueUp = false;

        const promptBox = document.createElement('div');
        css(promptBox, {
          fontSize: '14px',
          fontWeight: '800',
          textAlign: 'center',
          padding: '8px 10px',
          background: 'var(--bg)',
          border: '2px solid var(--ink)',
          borderRadius: '10px',
          marginBottom: '12px',
          width: '100%',
          maxWidth: '310px',
          boxSizing: 'border-box',
        });

        const flagsRow = document.createElement('div');
        css(flagsRow, { display: 'flex', gap: '12px', width: '100%', maxWidth: '300px', marginBottom: '10px' });

        const oBtn = makeTileBtn('', { flex: '1', height: '74px', flexDirection: 'column', fontSize: '13px' });
        const bBtn = makeTileBtn('', { flex: '1', height: '74px', flexDirection: 'column', fontSize: '13px' });
        const okBtn = makeTileBtn('결정 완료!', { width: '100%', maxWidth: '300px', padding: '10px', background: 'var(--accent)', color: '#fff', fontSize: '15px' });

        function syncFlags() {
          promptBox.textContent = `(${stepIdx + 1}/${data.prompts.length}) ${data.prompts[stepIdx].text}`;
          oBtn.style.background = orangeUp ? '#ff9a6b' : 'var(--cell)';
          oBtn.textContent = orangeUp ? '🚩 주황: 올림' : '🏳️ 주황: 내림';
          bBtn.style.background = blueUp ? '#6f9bff' : 'var(--cell)';
          bBtn.textContent = blueUp ? '🚩 파랑: 올림' : '🏳️ 파랑: 내림';
        }

        oBtn.onclick = () => { ctx.sound('tap'); orangeUp = !orangeUp; syncFlags(); };
        bBtn.onclick = () => { ctx.sound('tap'); blueUp = !blueUp; syncFlags(); };
        okBtn.onclick = () => {
          if (!roundActive) return;
          const cur = data.prompts[stepIdx];
          if (orangeUp === cur.wantO && blueUp === cur.wantB) {
            ctx.sound('good');
            stepIdx++;
            reportProgress(Math.round((stepIdx / data.prompts.length) * 100));
            if (stepIdx >= data.prompts.length) finishLocalRound(true);
            else syncFlags();
          } else {
            applyTimePenalty(2000, '깃발 방향이 틀렸어!');
          }
        };

        flagsRow.append(oBtn, bBtn);
        stageEl.append(promptBox, flagsRow, okBtn);
        syncFlags();
        return;
      }

      // 10. 숫자 순서 터치
      if (data.type === 'order') {
        let nextNum = 1;
        const grid = document.createElement('div');
        css(grid, {
          display: 'grid',
          gridTemplateColumns: `repeat(${data.size}, 1fr)`,
          gap: '6px',
          width: '100%',
          maxWidth: '280px',
          aspectRatio: '1',
        });
        data.nums.forEach((n) => {
          const btn = makeTileBtn(String(n), { fontSize: data.size === 4 ? '18px' : '22px' });
          btn.onclick = () => {
            if (!roundActive) return;
            if (n === nextNum) {
              ctx.sound('step');
              btn.style.background = '#6fd6b3';
              btn.style.color = '#fff';
              btn.disabled = true;
              reportProgress(Math.round((nextNum / data.maxNum) * 100));
              nextNum++;
              if (nextNum > data.maxNum) finishLocalRound(true);
            } else {
              applyTimePenalty(1500, '순서가 틀렸어!');
            }
          };
          grid.appendChild(btn);
        });
        stageEl.appendChild(grid);
        return;
      }

      // 11. 화살표 패턴 입력
      if (data.type === 'arrows') {
        const SYM = ['⬆', '⬇', '⬅', '➡'];
        let cursor = 0;

        const progText = document.createElement('div');
        css(progText, { fontSize: '12px', fontWeight: '800', marginBottom: '6px' });

        const strip = document.createElement('div');
        css(strip, {
          display: 'flex',
          gap: '6px',
          justifyContent: 'center',
          marginBottom: '16px',
        });

        const dpad = document.createElement('div');
        css(dpad, { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', width: '100%', maxWidth: '300px' });

        function renderStrip() {
          progText.textContent = `남은 화살표: ${data.seq.length - cursor}개`;
          strip.innerHTML = '';
          const slice = data.seq.slice(cursor, cursor + 6);
          slice.forEach((dir, idx) => {
            const box = document.createElement('div');
            css(box, {
              width: '40px',
              height: '40px',
              border: '2px solid var(--ink)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              background: idx === 0 ? '#ffd84d' : 'var(--bg)',
              transform: idx === 0 ? 'scale(1.08)' : 'none',
            });
            box.textContent = SYM[dir];
            strip.appendChild(box);
          });
        }

        function pressDir(dir) {
          if (!roundActive) return;
          if (dir === data.seq[cursor]) {
            ctx.sound('step');
            cursor++;
            reportProgress(Math.round((cursor / data.seq.length) * 100));
            if (cursor >= data.seq.length) {
              finishLocalRound(true);
            } else {
              renderStrip();
            }
          } else {
            applyTimePenalty(1500, '다른 방향이야!');
          }
        }

        [2, 0, 1, 3].forEach((dir) => {
          const btn = makeTileBtn(SYM[dir], { height: '54px' });
          btn.onclick = () => pressDir(dir);
          dpad.appendChild(btn);
        });

        stageEl.append(progText, strip, dpad);
        renderStrip();

        const onKey = (e) => {
          const map = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 };
          if (e.key in map) {
            e.preventDefault();
            pressDir(map[e.key]);
          }
        };
        window.addEventListener('keydown', onKey);
        cleanupGame = () => window.removeEventListener('keydown', onKey);
        return;
      }

      // 12. 짝 맞추기 기억력
      if (data.type === 'memory') {
        const renderCard = (kind) => {
          if (kind === 'stone') return ctx.kit.stone('pink', 28);
          if (kind === 'die') return ctx.kit.die(5, 28);
          if (kind === 'pawn') return ctx.kit.pawn('mint', 28);
          return ctx.kit.icon(kind, 28);
        };
        const grid = document.createElement('div');
        css(grid, { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', width: '100%', maxWidth: '300px' });

        const cards = [];
        let memorizing = true;
        let firstIdx = -1;
        let busy = false;
        let matched = 0;

        data.deck.forEach((kind, idx) => {
          const btn = makeTileBtn(renderCard(kind), { height: '48px' });
          btn.dataset.back = '0';
          btn.onclick = () => {
            if (!roundActive || memorizing || busy) return;
            if (btn.dataset.back !== '1' || idx === firstIdx) return;
            ctx.sound('flip');
            btn.dataset.back = '0';
            btn.style.background = 'var(--cell)';
            btn.style.color = 'var(--ink)';
            btn.innerHTML = renderCard(kind);

            if (firstIdx < 0) {
              firstIdx = idx;
              return;
            }
            const prevIdx = firstIdx;
            firstIdx = -1;
            if (data.deck[prevIdx] === kind) {
              ctx.sound('good');
              cards[prevIdx].style.background = '#6fd6b3';
              btn.style.background = '#6fd6b3';
              matched++;
              reportProgress(Math.round((matched / data.pairs) * 100));
              if (matched >= data.pairs) finishLocalRound(true);
            } else {
              busy = true;
              ctx.later(400, () => {
                [cards[prevIdx], btn].forEach((c) => {
                  c.dataset.back = '1';
                  c.style.background = '#5b7cff';
                  c.style.color = '#fff';
                  c.textContent = '?';
                });
                busy = false;
              });
            }
          };
          grid.appendChild(btn);
          cards.push(btn);
        });
        stageEl.appendChild(grid);

        ctx.later(1500, () => {
          if (!roundActive) return;
          memorizing = false;
          cards.forEach((c) => {
            c.dataset.back = '1';
            c.style.background = '#5b7cff';
            c.style.color = '#fff';
            c.textContent = '?';
          });
        });
        return;
      }

      // 13. 더 큰 수 고르기
      if (data.type === 'math') {
        let step = 0;
        const drawPair = () => {
          stageEl.innerHTML = '';
          const p = data.pairs[step];
          const lbl = document.createElement('div');
          css(lbl, { fontSize: '13px', fontWeight: '700', marginBottom: '10px', color: 'var(--soft)' });
          lbl.textContent = `문제 ${step + 1} / ${data.pairs.length}`;

          const row = document.createElement('div');
          css(row, { display: 'flex', gap: '10px', width: '100%', maxWidth: '310px' });

          [p.leftText, p.rightText].forEach((txt, side) => {
            const btn = makeTileBtn(txt, { flex: '1', minHeight: '105px', fontSize: '20px' });
            btn.onclick = () => {
              if (!roundActive) return;
              if (side === p.answer) {
                ctx.sound('step');
                step++;
                reportProgress(Math.round((step / data.pairs.length) * 100));
                if (step >= data.pairs.length) finishLocalRound(true);
                else drawPair();
              } else {
                applyTimePenalty(2000, '더 큰 쪽을 골라야 해!');
              }
            };
            row.appendChild(btn);
          });
          stageEl.append(lbl, row);
        };
        drawPair();
      }
    }

    function beginRoundSequence(state) {
      const rIdx = state.round;
      const data = state.rounds[rIdx];
      const meta = GAME_META.find((g) => g.type === data.type) || {};
      livePcts = {};
      roundActive = false;
      submittedThisRound = false;
      cancelAnimationFrame(rafId);

      rnumEl.textContent = `${rIdx + 1} / ${state.totalRounds}`;
      titleEl.textContent = '종목 추첨 중…';
      barEl.style.width = '100%';
      timeTextEl.textContent = '18.0초';
      renderPeers(state);

      const startRoulette = () => {
        ctx.sound('roll');
        let spin = 0;
        const spinStep = () => {
          if (renderedRound !== rIdx) return;
          if (spin < 7) {
            const sample = GAME_META[spin % GAME_META.length];
            showBanner(null, `🎰 ${sample.title}`, `라운드 ${rIdx + 1}`);
            spin++;
            ctx.later(110, spinStep);
          } else {
            titleEl.textContent = `${meta.title} (Lv.${data.lv})`;
            showBanner(null, meta.title, meta.hint || '');
            ctx.later(850, () => {
              if (renderedRound === rIdx) mountMiniGame(data);
            });
          }
        };
        spinStep();
      };

      if (state.lastSummary && state.lastSummary.round === rIdx - 1) {
        const box = showBanner(null, `라운드 ${rIdx} 결과`, '');
        const ul = document.createElement('ul');
        css(ul, {
          listStyle: 'none',
          padding: '0',
          margin: '4px 0 0',
          width: '100%',
          maxWidth: '270px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          fontSize: '12px',
        });
        state.lastSummary.results
          .map((res, i) => ({ name: ctx.names[i], res }))
          .sort((a, b) => (b.res.pts || 0) - (a.res.pts || 0))
          .forEach((item) => {
            const li = document.createElement('li');
            css(li, {
              display: 'flex',
              justifyContent: 'space-between',
              padding: '4px 8px',
              background: 'var(--bg)',
              borderRadius: '6px',
              border: '1px solid var(--line)',
            });
            li.innerHTML = `<span>${item.name}</span><b>${
              item.res.ok ? `${item.res.rank}등 (+${item.res.pts}점)` : '시간초과 (0점)'
            }</b>`;
            ul.appendChild(li);
          });
        box.appendChild(ul);
        ctx.later(1500, startRoulette);
      } else {
        startRoulette();
      }
    }

    return {
      draw(state) {
        latestState = state;
        if (state.round >= state.totalRounds) {
          renderedRound = state.round;
          roundActive = false;
          cancelAnimationFrame(rafId);
          titleEl.textContent = '최종 집계 완료!';
          rnumEl.textContent = `${state.totalRounds} / ${state.totalRounds}`;
          showBanner(ctx.kit.mascot(5, 'wow'), '모든 라운드 종료!', '최종 순위표를 확인해 봐!');
          return;
        }
        if (state.round !== renderedRound) {
          renderedRound = state.round;
          beginRoundSequence(state);
        } else {
          renderPeers(state);
        }
      },
      peek(p, data) {
        if (!data || data.r !== renderedRound) return;
        livePcts[p] = data.pct;
        if (latestState) renderPeers(latestState);
      },
      dispose() {
        roundActive = false;
        cancelAnimationFrame(rafId);
        if (cleanupGame) {
          try { cleanupGame(); } catch {}
        }
      },
    };
  },
};