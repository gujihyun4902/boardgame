// 견본 게임(친구랑 하기): 삼목 대결. 친구랑 하는 게임을 만들 때 이 파일을 복사해서 시작해요.
// 목록에는 없어요. 열어 보려면 주소 끝에 ?game=./_sample-online.js 를 붙여요. 방에 들어오는 친구도 같은 주소로 열어야 해요.
// 자세한 설명: docs/게임-만들기.md 의 "친구랑 하는 게임"
//
// 규칙은 화면과 상관없는 순수 함수로만 써요. 모든 폰이 같은 수 목록을 같은 순서로 이 함수들에 넣어서
// 같은 판을 만들어요. 그래서 Math.random, Date, 화면 요소를 규칙 함수 안에서 쓰면 안 돼요.
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const lineOf = (b, who) => LINES.find((l) => l.every((i) => b[i] === who));

export default {
  id: 'sample-duel',
  name: '삼목 대결 (견본)',
  desc: '친구랑 번갈아 놓아서 한 줄을 먼저 만들면 이겨요.',
  author: '견본',
  minutes: '1분',
  players: { min: 2, max: 2 },      // 이게 있으면 "친구랑 하는 게임"이에요 (방 만들기·들어가기가 생겨요)
  rules: [
    '두 사람이 번갈아 빈칸에 돌을 놓아요. 먼저 놓는 사람은 방장이에요.',
    '가로, 세로, 대각선 중 한 줄을 먼저 채우면 이겨요.',
    '칸이 다 찼는데 줄이 없으면 비겨요.',
  ],
  score: { label: '이긴 판', order: 'high', format: (v) => v + '승' },

  // 첫 판 상태. n은 사람 수(데구리 포함), rng는 모든 폰에서 똑같이 나오는 무작위 수예요(카드 섞기 등)
  setup(n, rng) {
    return { b: Array(9).fill(-1), turn: 0, over: false, win: -1 };
  },
  // 지금 차례인 사람 번호(0부터). 끝났으면 -1
  current(s) { return s.over ? -1 : s.turn; },
  // p번 사람이 action을 뒀을 때 새 상태. 규칙에 안 맞으면 null. 원래 s는 바꾸지 말고 새로 만들어요
  play(s, p, a) {
    if (s.over || p !== s.turn || !a || !Number.isInteger(a.i) || s.b[a.i] !== -1) return null;
    const b = s.b.slice();
    b[a.i] = p;
    const won = !!lineOf(b, p), full = b.every((v) => v !== -1);
    return { b, turn: 1 - p, over: won || full, win: won ? p : -1 };
  },
  // 끝났으면 { winners: [번호…], scores: [점수…] }, 아니면 null. 이긴 사람의 점수가 순위표에 올라가요
  result(s) {
    if (!s.over) return null;
    return { winners: s.win >= 0 ? [s.win] : [], scores: [s.win === 0 ? 1 : 0, s.win === 1 ? 1 : 0] };
  },
  // 위쪽 사람 칸에 보일 짧은 글
  points(s, i) { return s.b.filter((v) => v === i).length + '개'; },
  // 데구리(컴퓨터)의 수: 이길 수 있으면 이기고, 막아야 하면 막고, 아니면 무작위
  bot(s, p, rng) {
    const empty = s.b.map((v, i) => (v === -1 ? i : -1)).filter((i) => i >= 0);
    for (const who of [p, 1 - p]) for (const i of empty) { const b = s.b.slice(); b[i] = who; if (lineOf(b, who)) return { i }; }
    return { i: empty[Math.floor(rng() * empty.length)] };
  },

  // 화면: ctx.board에 그리고, 사람이 누르면 ctx.send(action). 판이 바뀔 때마다 draw(state)가 불려요
  //   ctx.me: 이 폰의 사람 번호, ctx.names: 이름들, ctx.isBot(i), ctx.kit, ctx.sound, ctx.toast, ctx.choose
  view(ctx) {
    const { kit } = ctx;
    const PIECE = ['white', 'blue'];
    ctx.board.innerHTML = `<div class="pb" style="flex:none;aspect-ratio:1;background:var(--felt);padding:8px;margin:6px 3px"></div>
      <div class="pb" style="margin:14px 3px 3px;padding:12px;text-align:center" data-msg></div>`;
    const g = kit.grid(ctx.board.firstElementChild, 3, 3, (r, c) => ctx.send({ i: r * 3 + c }), { checker: true });
    const msg = ctx.board.querySelector('[data-msg]');
    return {
      draw(s) {
        s.b.forEach((v, i) => g.set(Math.floor(i / 3), i % 3, v >= 0 ? kit.stone(PIECE[v]) : ''));
        const cur = this.current = s.over ? -1 : s.turn;
        msg.textContent = s.over ? (s.win < 0 ? '비겼어!' : `${ctx.names[s.win]} 승리!`)
          : cur === ctx.me ? '네 차례야! 빈칸을 눌러' : `${ctx.names[cur]} 차례를 기다리는 중…`;
      },
    };
  },
};
