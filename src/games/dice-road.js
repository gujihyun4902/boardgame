// 주사위 말판: 혼자 하는 기록 게임이에요. 주사위 두 개를 굴려 하나를 골라 그만큼 가요.
// 지름길(화살표)은 앞으로 껑충, 함정(해골)은 뒤로 미끄러져요. 별에 서면 한 번 공짜로 더 굴려요.
// 도착 칸에 딱 맞게 들어가야 하고, 넘치면 넘친 만큼 되돌아와요.
// 순위표 점수: 도착까지 굴린 횟수(작을수록 좋아요).
const N = 6, LAST = N * N - 1;
const JUMP = { 4: 11, 13: 20, 22: 28 };            // 지름길: 여기서 → 여기로
const TRAP = { 9: 5, 17: 12, 26: 19, 33: 27 };     // 함정
const STAR = new Set([7, 15, 24, 30]);              // 한 번 더
const MAX_TURNS = 30;

// 칸 번호 → 판 위치. 맨 아래 줄 왼쪽에서 출발해 지그재그로 올라가요
function pos(i) {
  const row = Math.floor(i / N), col = row % 2 === 0 ? i % N : N - 1 - (i % N);
  return [N - 1 - row, col];
}

export default {
  id: 'dice-road',
  name: '주사위 말판',
  desc: '주사위 두 개 중 하나를 골라 가요. 지름길 타고, 함정 피해서!',
  author: '지현',
  mode: '혼자 기록',
  minutes: '3분',
  solo: true,
  rules: [
    '판을 누르면 주사위 두 개를 굴려요. 둘 중 하나를 골라 그만큼 앞으로 가요.',
    '화살표 칸에 서면 지름길을 타고 앞으로 껑충 가요.',
    '해골 칸에 서면 함정에 빠져 뒤로 미끄러져요.',
    '별 칸에 서면 한 번 더 굴려요. 이건 횟수에 안 세요.',
    '깃발 칸에 딱 맞게 도착해야 해요. 넘치면 넘친 만큼 되돌아와요.',
    `적게 굴리고 도착할수록 좋아요. ${MAX_TURNS}번 안에 못 가면 져요.`,
  ],
  score: { label: '굴린 횟수', order: 'low', format: (v) => v + '번' },
  thumb(kit) { return `<div style="width:50px;height:50px">${kit.die(3)}</div>`; },

  start(ctx) {
    const { kit } = ctx;
    let at = 0, turns = 0, rolling = false, over = false;
    const sb = ctx.scoreboard([
      { icon: kit.pawn('blue'), name: '지금 칸', value: '출발' },
      { icon: kit.die(6), name: '굴린 횟수', value: 0 },
    ]);
    sb.turn(0);
    const g = kit.grid(ctx.board, N, N, roll, { checker: true });

    // 칸 그림 + 왼쪽 위 작은 칸 번호(길 순서가 보이게)
    function base(i) {
      const name = i === LAST ? 'flag' : JUMP[i] !== undefined ? 'arrow' : TRAP[i] !== undefined ? 'skull' : STAR.has(i) ? 'star' : '';
      return name ? `<div style="width:64%;height:64%">${kit.icon(name)}</div>` : '';
    }
    const num = (i) => `<span style="position:absolute;left:3px;top:1px;font-size:10px;color:var(--soft)">${i === 0 ? '출발' : i}</span>`;
    function drawCell(i, pop = false) {
      const [r, c] = pos(i);
      g.set(r, c, num(i) + (i === at ? `<div style="width:80%;height:80%">${kit.pawn('blue')}</div>` : base(i)), pop);
    }
    function drawAll() {
      for (let i = 0; i <= LAST; i++) drawCell(i);
      const [r, c] = pos(LAST); g.hot(r, c, true);
      sb.set(0, at === 0 ? '출발' : at + '칸');
      sb.set(1, turns);
    }
    async function moveTo(to) {
      const from = at; at = to;
      drawCell(from); drawCell(at, true);
      sb.set(0, at === 0 ? '출발' : at + '칸');
    }
    async function walk(n) {
      let dir = 1;
      for (let k = 0; k < n; k++) {
        if (at + dir > LAST) dir = -1; // 넘치면 되돌아와요
        await moveTo(at + dir);
        ctx.sound('step');
        await ctx.wait(170);
      }
    }

    async function roll() {
      if (rolling || over) return;
      rolling = true; ctx.busy(true);
      ctx.sound('roll');
      const a = 1 + Math.floor(ctx.random() * 6), b = 1 + Math.floor(ctx.random() * 6);
      ctx.say('데구르르…', '');
      await ctx.wait(350);
      const opt = (n) => `<span style="display:inline-block;width:40px;height:40px;vertical-align:middle">${kit.die(n)}</span> ${n}칸`;
      const pick = a === b ? 0 : await ctx.choose('몇 칸 갈까?', [opt(a), opt(b)], `지금 ${at === 0 ? '출발' : at + '칸'} · 도착은 ${LAST}칸`);
      const n = pick === 0 ? a : b;
      let free = false;
      await walk(n);
      if (JUMP[at] !== undefined) {
        ctx.sound('good'); ctx.say('지름길이다!', `${at}칸 → ${JUMP[at]}칸`, 'wow');
        await ctx.wait(450); await moveTo(JUMP[at]);
      } else if (TRAP[at] !== undefined) {
        ctx.sound('bad'); ctx.say('으악, 함정이야!', `${at}칸 → ${TRAP[at]}칸`, 'sad');
        await ctx.wait(450); await moveTo(TRAP[at]);
      } else if (STAR.has(at)) {
        ctx.sound('good'); ctx.say('별이다! 한 번 더!', '이번 판은 횟수에 안 세요', 'wink');
        free = true;
      }
      if (!free) turns++;
      sb.set(1, turns);
      if (at === LAST) {
        over = true;
        return ctx.finish({ win: true, score: turns, text: `${turns}번 굴려서 도착` });
      }
      if (turns >= MAX_TURNS) {
        over = true;
        return ctx.finish({ win: false, text: `${MAX_TURNS}번 안에 도착하지 못했어` });
      }
      await ctx.wait(free ? 500 : 250);
      if (!free) ctx.say(a === b ? `${a} 두 개! 그대로 ${a}칸 갔어` : '판을 눌러서 굴려!', `도착까지 ${LAST - at}칸 남았어`);
      rolling = false; ctx.busy(false);
    }

    drawAll();
    ctx.say('판을 눌러서 굴려!', '주사위 두 개 중 하나를 골라 가');
  },
};
