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

// ---- 게임 말·주사위·칸 그림: 픽셀이 아닌 매끈한 그림이에요 ----
// 색 이름이나 [밝은색, 그림자색]을 넣어요.
export const COLORS = {
  white:  ['#ffffff', '#c7d3e3'],
  blue:   ['#6f9bff', '#3d63d1'],
  pink:   ['#ff8fb1', '#d9577f'],
  mint:   ['#6fd6b3', '#2f9e7c'],
  yellow: ['#ffd84d', '#e0a417'],
  orange: ['#ff9a6b', '#e0623a'],
  purple: ['#b892ff', '#7d58d6'],
  brown:  ['#c9926b', '#8f5f3e'],
};
const pick = (color) => (Array.isArray(color) ? color : (COLORS[color] || COLORS.blue));
// 그라데이션 이름은 그림마다 달라야 해요. 같으면 숨겨진 화면(display:none)의 것을 가리켜서 색이 안 나와요
let gidN = 0;
const gid = (s) => 'g' + s.replace(/[^a-z0-9]/gi, '') + '_' + (++gidN).toString(36);
const wrap = (vb, size, body) => `<svg viewBox="${vb}" ${size ? `width="${size}" height="${size}"` : 'width="100%" height="100%"'} aria-hidden="true">${body}</svg>`;

// 동그란 돌: 위쪽 빛 + 아래 그림자로 볼록하게
export function stone(color = 'blue', size = 0) {
  const [x, y] = pick(color), id = gid('s' + x + y);
  return wrap('0 0 40 40', size, `<defs><radialGradient id="${id}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="${x}"/><stop offset="1" stop-color="${y}"/></radialGradient></defs>
    <ellipse cx="20" cy="35" rx="14" ry="3.5" fill="#00000022"/><circle cx="20" cy="19" r="16" fill="url(#${id})" stroke="${y}" stroke-width="1"/>`);
}

// 말: 동그란 머리 + 종 모양 몸통
export function pawn(color = 'pink', size = 0) {
  const [x, y] = pick(color), id = gid('p' + x + y);
  return wrap('0 0 40 40', size, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient></defs>
    <ellipse cx="20" cy="36" rx="13" ry="3" fill="#00000022"/>
    <path d="M12 35 C12 26 15 21 20 21 C25 21 28 26 28 35 Z" fill="url(#${id})"/><circle cx="20" cy="13" r="8" fill="url(#${id})"/>
    <circle cx="17.5" cy="10.5" r="2.3" fill="#fff" opacity=".7"/>`);
}

// 주사위 1~6: 둥근 네모에 동그란 눈
const PIPS = { 1: [[20, 20]], 2: [[12, 12], [28, 28]], 3: [[12, 12], [20, 20], [28, 28]], 4: [[12, 12], [28, 12], [12, 28], [28, 28]], 5: [[12, 12], [28, 12], [20, 20], [12, 28], [28, 28]], 6: [[12, 11], [28, 11], [12, 20], [28, 20], [12, 29], [28, 29]] };
export function die(n = 1, size = 0) {
  const pips = (PIPS[n] || PIPS[1]).map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="${n === 1 ? 5 : 3.6}" fill="${n === 1 ? 'var(--accent)' : 'var(--ink)'}"/>`).join('');
  return wrap('0 0 40 40', size, `<rect x="3" y="5" width="34" height="34" rx="9" fill="#00000018"/><rect x="3" y="2" width="34" height="34" rx="9" fill="#fff" stroke="var(--line)" stroke-width="1.5"/>${pips}`);
}

// 칸 표시용 작은 그림
export const ICONS = {
  star:  '<path d="M20 4l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.5L20 28.1l-9.4 5 1.8-10.5-7.7-7.5 10.6-1.5z" fill="#ffd84d" stroke="#e0a417" stroke-width="2" stroke-linejoin="round"/>',
  heart: '<path d="M20 34S5 25 5 14.5C5 9 9 6 13 6c3 0 5.5 2 7 4.5C21.5 8 24 6 27 6c4 0 8 3 8 8.5C35 25 20 34 20 34z" fill="#ff8fb1" stroke="#d9577f" stroke-width="2"/>',
  flag:  '<path d="M10 36V5" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><path d="M11 6h19l-5 7 5 7H11z" fill="var(--accent)" stroke-linejoin="round"/>',
  arrow: '<circle cx="20" cy="20" r="16" fill="#6fd6b3"/><path d="M20 30V11M12 18l8-8 8 8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  skull: '<path d="M20 5C11 5 6 11 6 18c0 5 2.5 8 5 9.5V33h18v-5.5c2.5-1.5 5-4.5 5-9.5C34 11 29 5 20 5z" fill="#fff" stroke="var(--ink)" stroke-width="2"/><circle cx="14.5" cy="18" r="3.5" fill="var(--ink)"/><circle cx="25.5" cy="18" r="3.5" fill="var(--ink)"/><path d="M16 33v-4M20 33v-4M24 33v-4" stroke="var(--ink)" stroke-width="1.6"/>',
};
export function icon(name, size = 0) { return wrap('0 0 40 40', size, ICONS[name] || ICONS.star); }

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
