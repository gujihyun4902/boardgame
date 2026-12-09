// 견본 게임: 삼목(3×3 판에서 한 줄 먼저 만들기). 새 게임을 만들 때 이 파일을 복사해서 시작해요.
// 목록에는 없어요. 열어 보려면 주소 끝에 ?game=./_sample.js 를 붙여요.
// 자세한 설명: docs/게임-만들기.md
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = (b) => { for (const [a, x, y] of LINES) if (b[a] && b[a] === b[x] && b[a] === b[y]) return b[a]; return 0; };

export default {
  id: 'sample-tictactoe',           // 영어 소문자·숫자·- 로 2~30자. 한 번 올린 뒤에는 바꾸지 않아요
  name: '삼목 (견본)',
  desc: '가로·세로·대각선으로 먼저 세 개를 놓으면 이겨요.',
  author: '견본',
  mode: '컴퓨터 대전',              // 목록 카드에 보이는 작은 꼬리표
  minutes: '1분',
  rules: [                          // '규칙 보기' 창에 번호 목록으로 나와요
    '나는 분홍 돌, 데구리는 민트 돌이에요. 내가 먼저 둬요.',
    '가로, 세로, 대각선 중 한 줄을 먼저 채우면 이겨요.',
    '빨리 이길수록 순위표에서 위예요.',
  ],
  // 순위표: 이겼을 때 ctx.finish의 score로 올라가요. order가 'low'면 작을수록 좋아요.
  score: { label: '이길 때까지 둔 수', order: 'low', format: (v) => v + '수' },
  thumb(kit) { return `<div style="width:52px;height:52px">${kit.stone('mint')}</div>`; },

  start(ctx) {
    const { kit } = ctx;
    const b = Array(9).fill(0);   // 0 빈칸, 1 나, 2 데구리
    let myTurn = true, moves = 0;
    const sb = ctx.scoreboard([
      { icon: kit.stone('pink'), name: '나', value: 0 },
      { icon: kit.stone('mint'), name: '데구리', value: 0 },
    ]);
    const g = kit.grid(ctx.board, 3, 3, async (r, c) => {
      const i = r * 3 + c;
      if (!myTurn || b[i]) return;
      b[i] = 1; moves++;
      g.set(r, c, kit.stone('pink'), true); ctx.sound('tap'); sb.set(0, moves);
      if (check()) return;
      // 데구리 차례: ctx.wait로 기다리면 게임을 나갔을 때 여기서 멈춰요
      myTurn = false; sb.turn(1); ctx.busy(true);
      ctx.say('음…', '데구리가 생각하는 중', 'wink');
      await ctx.wait(500);
      const j = pick();
      b[j] = 2; g.set(Math.floor(j / 3), j % 3, kit.stone('mint'), true); ctx.sound('tap'); sb.set(1, b.filter((v) => v === 2).length);
      ctx.busy(false);
      if (check()) return;
      myTurn = true; sb.turn(0); ctx.say('네 차례야!');
    }, { checker: true });

    // 데구리: 이길 수 있으면 이기고, 막아야 하면 막고, 아니면 아무 데나
    function pick() {
      const empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      for (const who of [2, 1]) for (const i of empty) { b[i] = who; const w = winner(b); b[i] = 0; if (w) return i; }
      return empty[Math.floor(ctx.random() * empty.length)];
    }
    function check() {
      const w = winner(b);
      if (w === 1) { ctx.finish({ win: true, score: moves, text: `${moves}수 만에 이겼어` }); return true; }
      if (w === 2) { ctx.finish({ win: false, text: '데구리가 한 줄을 먼저 만들었어' }); return true; }
      if (b.every(Boolean)) { ctx.finish({ win: false, text: '비겼어' }); return true; }
      return false;
    }

    sb.turn(0);
    ctx.say('네 차례야!', '아무 칸이나 눌러서 놓아');
  },
};
