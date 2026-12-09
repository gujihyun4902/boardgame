// 게임 파일이 같이 쓰는 그림·판 도구예요. 게임 안에서는 ctx.kit으로 써요.
// (공용 파일이에요. 저장소 주인이 요청할 때만 고쳐요.)

// 픽셀 그림: rows의 글자 한 칸이 점 하나예요. colors에 없는 글자('.')는 비워요.
// size가 숫자면 점 하나의 크기(px), 0이면 칸에 꽉 차게 그려요.
export function px(rows, size, colors) {
  const W = rows[0].length, H = rows.length;
  let h = '';
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    const f = colors[c];
    if (f) h += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${f}"/>`;
  }));
  const wh = size ? `width="${W * size}" height="${H * size}"` : 'width="100%" height="100%"';
  return `<svg class="px" viewBox="0 0 ${W} ${H}" ${wh} aria-hidden="true">${h}</svg>`;
}

// 데구리: 이 앱의 마스코트, 주사위 친구예요. mood: smile | wow | sad | wink
const FACE = {
  smile: ['kwwwkwwkwwwk', 'kcwwwkkwwwck'],
  wow:   ['kwwwwkkwwwwk', 'kcwwwkkwwwck'],
  sad:   ['kwwwwkkwwwwk', 'kcwwkwwkwwck'],
  wink:  ['kwwwkwwkwwwk', 'kcwwwkkwwwck'],
};
export function mascot(size = 5, mood = 'smile') {
  const f = FACE[mood] || FACE.smile;
  const eyes = mood === 'wink' ? ['kwkkwwwwwwwk', 'kwkkwwwwkkwk'] : ['kwkkwwwwkkwk', 'kwkkwwwwkkwk'];
  const rows = [
    '.kkkkkkkkkk.',
    'kwwwwwwwwwwk',
    eyes[0], eyes[1],
    'kwwwwwwwwwwk',
    f[0], f[1],
    'kwwwwwwwwwwk',
    'kwwwwwwwwwwk',
    '.kkkkkkkkkk.',
    '..kpk..kpk..',
    '..kkk..kkk..',
  ];
  return px(rows, size, { k: 'var(--ink)', w: '#fff', p: 'var(--accent)', c: '#ffb3c7' });
}

// 돌(말): 동그란 픽셀 돌이에요. 색 이름이나 [밝은색, 그림자색]을 넣어요.
export const COLORS = {
  pink:   ['#ff8fb1', '#d9577f'],
  white:  ['#fffdf8', '#c9b6bd'],
  mint:   ['#7fd8b8', '#3fa385'],
  yellow: ['#ffd84d', '#d9a521'],
  blue:   ['#7fb2ff', '#4a78d1'],
  purple: ['#c49cff', '#8d62d6'],
  brown:  ['#c9926b', '#8f5f3e'],
};
const STONE = ['...kkkk...', '..kxxxxk..', '.kxhxxxxk.', 'kxhxxxxxxk', 'kxxxxxxxxk', 'kxxxxxxxxk', 'kxxxxxxyyk', '.kxxxxyyk.', '..kyyyyk..', '...kkkk...'];
export function stone(color = 'pink', size = 0) {
  const [x, y] = Array.isArray(color) ? color : (COLORS[color] || COLORS.pink);
  return px(STONE, size, { k: 'var(--ink)', x, y, h: '#ffffffaa' });
}

// 말(사람 모양 말판 말): 머리 + 몸통
const PAWN = ['...kkkk...', '..kxxxxk..', '..kxhxxk..', '..kxxxxk..', '...kxxk...', '..kxxxxk..', '.kxhxxxxk.', '.kxxxxxyk.', 'kxxxxxxyyk', 'kkkkkkkkkk'];
export function pawn(color = 'pink', size = 0) {
  const [x, y] = Array.isArray(color) ? color : (COLORS[color] || COLORS.pink);
  return px(PAWN, size, { k: 'var(--ink)', x, y, h: '#ffffffaa' });
}

// 주사위 눈 1~6
const PIPS = { 1: [[5, 5]], 2: [[2, 2], [8, 8]], 3: [[2, 2], [5, 5], [8, 8]], 4: [[2, 2], [8, 2], [2, 8], [8, 8]], 5: [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]], 6: [[2, 2], [8, 2], [2, 5], [8, 5], [2, 8], [8, 8]] };
export function die(n = 1, size = 0) {
  const g = Array.from({ length: 12 }, (_, y) => [...(y === 0 || y === 11 ? '.kkkkkkkkkk.' : 'kwwwwwwwwwwk')]);
  for (const [x, y] of PIPS[n] || PIPS[1]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g[y + dy][x + dx] = 'p';
  return px(g.map((r) => r.join('')), size, { k: 'var(--ink)', w: '#fff', p: n === 1 ? 'var(--accent)' : 'var(--ink)' });
}

// 작은 그림들 (카드 썸네일, 칸 표시용)
export const ICONS = {
  star:  ['...k...', '..kyk..', 'kkyyykk', 'kyyyyyk', '.kyyyk.', 'kyykyyk', 'kk...kk'],
  heart: ['.kk.kk.', 'kppkppk', 'kpppppk', 'kpppppk', '.kpppk.', '..kpk..', '...k...'],
  flag:  ['kkkkk..', 'kpppkk.', 'kppppk.', 'kpppkk.', 'kkkk...', 'k......', 'k......'],
  arrow: ['...k...', '..kyk..', '.kyyyk.', 'kkyyykk', '..kyk..', '..kyk..', '..kkk..'],
  skull: ['.kkkkk.', 'kwwwwwk', 'kwkwkwk', 'kwkwkwk', 'kwwwwwk', '.kwkwk.', '.kkkkk.'],
};
export function icon(name, size = 0) {
  return px(ICONS[name] || ICONS.star, size, { k: 'var(--ink)', y: '#ffd84d', p: 'var(--accent)', w: '#fff' });
}

// 판(격자) 만들기. el 안에 rows×cols 칸을 깔아요.
//   onTap(r, c): 칸을 누르면 불려요.  opts.checker: 체크무늬로 칸 색을 번갈아 칠해요.
// 돌려주는 것: set(r,c,html) 칸 내용 바꾸기, mark(r,c,on) 놓을 수 있는 칸 깜빡이,
//   hot(r,c,on) 테두리 강조, clearMarks(), cell(r,c) 칸 요소
export function grid(el, rows, cols, onTap, opts = {}) {
  el.innerHTML = '';
  const g = document.createElement('div');
  g.className = 'grid';
  g.style.gridTemplateColumns = `repeat(${cols},1fr)`;
  g.style.gridTemplateRows = `repeat(${rows},1fr)`;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    cells.push([]);
    for (let c = 0; c < cols; c++) {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'cell' + (opts.checker && (r + c) % 2 ? ' alt' : '');
      d.setAttribute('aria-label', `${r + 1}행 ${c + 1}열`);
      d.addEventListener('click', () => onTap && onTap(r, c));
      g.appendChild(d);
      cells[r].push(d);
    }
  }
  el.appendChild(g);
  const cell = (r, c) => cells[r] && cells[r][c];
  return {
    cell,
    set(r, c, html, pop = false) {
      const d = cell(r, c); if (!d) return;
      d.innerHTML = html || '';
      d.classList.toggle('pop', !!pop);
      if (pop) setTimeout(() => d.classList.remove('pop'), 300);
    },
    mark(r, c, on = true) { const d = cell(r, c); if (d) d.classList.toggle('can', on); },
    hot(r, c, on = true) { const d = cell(r, c); if (d) d.classList.toggle('hot', on); },
    clearMarks() { cells.flat().forEach((d) => d.classList.remove('can', 'hot')); },
  };
}
