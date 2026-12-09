// 뒤집기: 6×6 판에서 데구리(컴퓨터)와 번갈아 돌을 놓아요.
// 놓은 돌과 내 다른 돌 사이에 끼인 상대 돌이 모두 내 색으로 뒤집혀요. 끝났을 때 돌이 많은 쪽이 이겨요.
// 순위표 점수: 이겼을 때 돌 차이(클수록 좋아요).
const N = 6;
const ME = 1, CPU = 2;
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
// 칸 점수: 모서리는 좋고, 모서리 바로 옆은 상대에게 모서리를 내주기 쉬워서 나빠요
const W = [
  [50, -12, 8, 8, -12, 50],
  [-12, -20, -2, -2, -20, -12],
  [8, -2, 1, 1, -2, 8],
  [8, -2, 1, 1, -2, 8],
  [-12, -20, -2, -2, -20, -12],
  [50, -12, 8, 8, -12, 50],
];

function flipsFor(b, r, c, who) {
  if (b[r][c]) return [];
  const other = 3 - who, out = [];
  for (const [dr, dc] of DIRS) {
    const line = [];
    let y = r + dr, x = c + dc;
    while (y >= 0 && y < N && x >= 0 && x < N && b[y][x] === other) { line.push([y, x]); y += dr; x += dc; }
    if (line.length && y >= 0 && y < N && x >= 0 && x < N && b[y][x] === who) out.push(...line);
  }
  return out;
}
function moves(b, who) {
  const m = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const f = flipsFor(b, r, c, who); if (f.length) m.push({ r, c, f }); }
  return m;
}
function apply(b, mv, who) {
  const nb = b.map((row) => row.slice());
  nb[mv.r][mv.c] = who;
  for (const [y, x] of mv.f) nb[y][x] = who;
  return nb;
}
const count = (b, who) => b.flat().filter((v) => v === who).length;

// 컴퓨터 생각: 두 수 앞까지 보고, 칸 점수 + 둘 수 있는 곳 수로 판단해요
function evaluate(b) {
  let s = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += b[r][c] === CPU ? W[r][c] : b[r][c] === ME ? -W[r][c] : 0;
  return s + 3 * (moves(b, CPU).length - moves(b, ME).length);
}
function search(b, depth, who, alpha, beta) {
  const ms = moves(b, who);
  if (depth === 0 || (!ms.length && !moves(b, 3 - who).length)) {
    if (!ms.length && !moves(b, 3 - who).length) return (count(b, CPU) - count(b, ME)) * 1000;
    return evaluate(b);
  }
  if (!ms.length) return search(b, depth - 1, 3 - who, alpha, beta);
  if (who === CPU) {
    let best = -Infinity;
    for (const m of ms) { best = Math.max(best, search(apply(b, m, CPU), depth - 1, ME, alpha, beta)); alpha = Math.max(alpha, best); if (beta <= alpha) break; }
    return best;
  }
  let best = Infinity;
  for (const m of ms) { best = Math.min(best, search(apply(b, m, ME), depth - 1, CPU, alpha, beta)); beta = Math.min(beta, best); if (beta <= alpha) break; }
  return best;
}
function cpuMove(b, rand) {
  const ms = moves(b, CPU);
  let best = null, bestV = -Infinity;
  for (const m of ms) {
    const v = search(apply(b, m, CPU), 2, ME, -Infinity, Infinity) + rand() * 6; // 조금씩 다르게 둬요
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}

export default {
  id: 'flip',
  name: '뒤집기',
  desc: '사이에 낀 상대 돌을 뒤집어요. 많이 가진 쪽이 이겨요.',
  author: '지현',
  mode: '컴퓨터 대전',
  minutes: '5분',
  rules: [
    '나는 흰 돌, 데구리는 파란 돌이에요. 내가 먼저 둬요.',
    '내 돌 두 개 사이에 상대 돌이 끼도록 놓아야 해요. 끼인 돌은 모두 내 색으로 뒤집혀요.',
    '가로, 세로, 대각선 모두 돼요. 놓을 수 있는 칸은 반짝여요.',
    '놓을 곳이 없으면 차례를 넘겨요. 둘 다 못 두면 끝나요.',
    '돌이 더 많은 쪽이 이겨요. 이긴 돌 차이가 순위표에 올라가요.',
  ],
  score: { label: '이긴 돌 차이', order: 'high', format: (v) => '+' + v + '돌' },
  thumb(kit) {
    const s = (c) => `<div style="background:var(--cell);display:grid;place-items:center;padding:2px">${c ? kit.stone(c) : ''}</div>`;
    return `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:2px;width:58px;height:58px">${
      [0, 0, 0, 0, 0, 'white', 'blue', 0, 0, 'blue', 'white', 0, 0, 0, 0, 0].map(s).join('')}</div>`;
  },

  start(ctx) {
    const { kit } = ctx;
    const PIECE = { [ME]: kit.stone('white'), [CPU]: kit.stone('blue') };
    let b = Array.from({ length: N }, () => Array(N).fill(0));
    b[2][2] = CPU; b[3][3] = CPU; b[2][3] = ME; b[3][2] = ME;
    let myTurn = true, over = false;

    const sb = ctx.scoreboard([
      { icon: kit.stone('white'), name: '나 (' + ctx.player + ')', value: 2 },
      { icon: kit.stone('blue'), name: '데구리', value: 2 },
    ]);
    const g = kit.grid(ctx.board, N, N, tap);

    function draw(changed = []) {
      const pop = new Set(changed.map(([r, c]) => r * N + c));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) g.set(r, c, b[r][c] ? PIECE[b[r][c]] : '', pop.has(r * N + c));
      sb.set(0, count(b, ME)); sb.set(1, count(b, CPU));
    }
    function showMoves() {
      g.clearMarks();
      if (myTurn && !over) for (const m of moves(b, ME)) g.mark(m.r, m.c);
    }

    async function tap(r, c) {
      if (!myTurn || over) return;
      const f = flipsFor(b, r, c, ME);
      if (!f.length) { ctx.sound('bad'); ctx.say('거기는 못 놓아', '반짝이는 칸에 놓을 수 있어', 'sad'); return; }
      b = apply(b, { r, c, f }, ME);
      ctx.sound('flip');
      draw([[r, c], ...f]);
      myTurn = false; showMoves();
      await next();
    }

    async function next() {
      // 데구리 차례
      while (!over) {
        if (!moves(b, CPU).length) {
          if (!moves(b, ME).length) return end();
          ctx.say('나 놓을 데가 없어…', '한 번 쉬어 갈게', 'sad');
          break;
        }
        sb.turn(1); ctx.busy(true);
        ctx.say('음… 어디 두지?', '데구리가 생각하는 중', 'wink');
        await ctx.wait(700);
        const m = cpuMove(b, ctx.random);
        b = apply(b, m, CPU);
        ctx.sound('tap');
        draw([[m.r, m.c], ...m.f]);
        g.hot(m.r, m.c, true);
        await ctx.wait(250);
        ctx.busy(false);
        if (moves(b, ME).length) break;
        if (!moves(b, CPU).length) return end();
        ctx.say('네가 놓을 곳이 없어', '데구리가 한 번 더 둘게', 'wow');
        await ctx.wait(900);
      }
      if (over) return;
      myTurn = true; sb.turn(0); showMoves();
      const lead = count(b, ME) - count(b, CPU);
      ctx.say('네 차례야!', lead > 4 ? '으앗, 네가 앞서고 있어' : lead < -4 ? '내가 이기고 있지롱' : '반짝이는 칸에 놓을 수 있어');
    }

    function end() {
      over = true; g.clearMarks(); sb.turn(-1);
      const me = count(b, ME), cpu = count(b, CPU);
      if (me > cpu) ctx.finish({ win: true, score: me - cpu, text: `${me} 대 ${cpu}` });
      else ctx.finish({ win: false, text: me === cpu ? `${me} 대 ${cpu} 비겼어` : `${me} 대 ${cpu}` });
    }

    draw(); sb.turn(0); showMoves();
    ctx.say('네 차례야!', '반짝이는 칸에 놓을 수 있어');
  },
};
