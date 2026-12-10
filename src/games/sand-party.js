// 두근두근 미니파티: 방장이 난이도와 라운드 수를 정하고 13종의 데구리 미니게임으로 경쟁하는 2~4인 실시간 게임
const ROUND_LIMIT_MS = 18000;
const GUIDE_DURATION_MS = 15000;
const PC_BREAKPOINT_PX = 820;
const RANK_POINTS = [100, 70, 45, 25];
const ALLOWED_LVS = [1, 3, 5, 7];
const ALLOWED_ROUNDS = [3, 5, 7, 10, 13];

const DIFFICULTY_OPTIONS = [
  { lv: 1, label: '쉬움', sub: 'Lv.1 시작' },
  { lv: 3, label: '보통', sub: 'Lv.3 시작' },
  { lv: 5, label: '어려움', sub: 'Lv.5 시작' },
  { lv: 7, label: '매운맛', sub: '최고 Lv.7' },
];

const RIVAL_COLORS = ['#ffd84d', '#ff9ebb', '#72efdd', '#90dbf4'];

const GAME_META = [
  {
    type: 'feed',
    title: '간식 먹이통 찾기',
    hint: '3번의 시식 반응을 보고 데구리가 좋아하는 통을 찾아!',
    detail: '6개 먹이통 중 3개씩 3번 시식합니다.\n😍 좋아한 조합과 😖 시큼해한 조합을 비교해 정답 통 1개를 누르세요!',
  },
  {
    type: 'apt-rescue',
    title: '불타는 아파트 옥상 구조',
    hint: '층 중앙을 망치로 때려 옥상 데구리를 구출해!',
    detail: '위아래로 움직이는 망치의 조준선이 층 정중앙에 올 때 클릭(또는 Space)하세요.\n층 사이 경계나 허공을 때리면 0.5초 동안 스턴에 걸립니다!',
  },
  {
    type: 'hat',
    title: '모자 속 데구리 찾기',
    hint: 'Lv.7+ 초고난도! 데구리가 숨은 모자를 끝까지 추적해!',
    detail: '처음에 데구리가 들어간 모자의 위치를 기억하세요.\n빠르게 교차하는 5개 모자를 끝까지 눈으로 쫓아 데구리를 찾으세요!',
  },
  {
    type: 'fish',
    title: '어항 속 앞줄 데구리 찾기',
    hint: '겹쳐 헤엄치는 데구리 중 가장 앞쪽부터 차례로 터치!',
    detail: '헤엄치며 겹치는 데구리들의 앞뒤 순서를 파악하세요.\n가장 앞쪽에 있는 데구리부터 순서대로 모두 터치하면 클리어!',
  },
  {
    type: 'spatial',
    title: '공간지각 입체 모양 맞추기',
    hint: '위·앞·옆 나무 블록 투영도와 일치하는 입체 데구리 블록은?',
    detail: '위·앞(↗)·옆(↖)에서 본 투영도를 모두 만족하는 블록을 찾으세요.\n보기 4개의 입체 데구리 블록 중 일치하는 1개를 선택하세요!',
  },
  {
    type: 'lid',
    title: '열어! 뚜껑 열기',
    hint: '게이지가 최대가 되어 "열어!"가 뜰 때 정확히 클릭!',
    detail: '가운데 원형 게이지가 커졌다 작아집니다.\n게이지가 최대가 되어 "열어!" 글자가 떴을 때 클릭(또는 Space)하세요!',
  },
  {
    type: 'ladder',
    title: '데구리 왕관 사다리',
    hint: '불꽃을 피해 5줄 사다리를 올라 꼭대기 왕관을 차지해!',
    detail: '버튼 또는 방향키(←/↑/→, A/W/D)로 한 칸씩 위로 올라가세요.\n불꽃(🔥)에 닿으면 아래로 미끄러지며 시간이 차감됩니다!',
  },
  {
    type: 'warm',
    title: '양손 비벼 따뜻하게',
    hint: '좌·우 버튼(또는 A/D, ←/→)을 번갈아 연타해 100°C 달성!',
    detail: '추위에 떠는 데구리를 위해 왼손(A/←)과 오른손(D/→)을 번갈아 연타하세요.\n한쪽만 연속으로 누르면 올라가지 않으며, 멈추면 체온이 식습니다!',
  },
  {
    type: 'flag',
    title: '데구리 청기백기',
    hint: '데구리의 반전 지시문대로 주황·파랑 깃발을 조작해!',
    detail: '상단 지시문을 끝까지 읽고 주황·파랑 깃발을 올리거나 내리세요.\n양쪽 깃발 상태를 맞춘 뒤 아래 "결정 완료!" 버튼을 누르세요!',
  },
  {
    type: 'order',
    title: '숫자 순서 터치',
    hint: '1번부터 마지막 숫자까지 오름차순으로 빠르게 눌러!',
    detail: '화면에 흩어진 숫자 타일을 1번부터 마지막 번호까지 순서대로 누르세요.\n잘못된 숫자를 누르면 제한 시간이 차감됩니다!',
  },
  {
    type: 'arrows',
    title: '화살표 패턴 입력',
    hint: '제시된 긴 화살표 패턴을 순서대로 빠르게 입력!',
    detail: '맨 왼쪽 노란 칸에 표시된 화살표 방향부터 차례대로 입력하세요.\n화면 버튼이나 키보드 방향키(↑/↓/←/→)를 사용할 수 있습니다!',
  },
  {
    type: 'memory',
    title: '짝 맞추기 기억력',
    hint: '잠깐 공개될 때 카드 위치를 외워 모든 짝을 맞춰!',
    detail: '1.5초 동안 모든 카드 그림이 공개된 뒤 뒤집힙니다.\n같은 그림 카드 2장씩 짝을 맞춰 모든 카드를 열어주세요!',
  },
  {
    type: 'math',
    title: '더 큰 수 고르기',
    hint: '양쪽 식 중 합이 더 큰 쪽을 연속으로 선택해!',
    detail: '왼쪽과 오른쪽 덧셈 식을 암산으로 빠르게 비교하세요.\n합이 더 큰 쪽 카드를 연속으로 선택하면 클리어!',
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 3D 아이소메트릭 입체 데구리 블록 SVG
function renderIsoDeguriBlocksSvg(grid) {
  const ox = 65;
  const oy = 42;
  const tw = 17;
  const th = 9.5;
  const bh = 12;
  const palettes = [
    { top: '#fff9eb', left: '#f5e6c4', right: '#e2cfa3', cheek: '#ff9ebb' },
    { top: '#ffe680', left: '#ffd23f', right: '#ebb417', cheek: '#ff85a1' },
    { top: '#ffb3c6', left: '#ff8fab', right: '#e66c8a', cheek: '#ffe066' },
  ];

  const parts = [];
  const bTop = `${ox},${oy + th * 0.2}`;
  const bRight = `${ox + 3 * tw},${oy + 3 * th + th * 0.2}`;
  const bBot = `${ox},${oy + 6 * th + th * 0.2}`;
  const bLeft = `${ox - 3 * tw},${oy + 3 * th + th * 0.2}`;
  parts.push(`<polygon points="${bTop} ${bRight} ${bBot} ${bLeft}" fill="#e9ecef" stroke="#8d99ae" stroke-width="1"/>`);

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const h = grid[r][c];
      for (let z = 0; z < h; z++) {
        const pal = palettes[z % palettes.length];
        const cx = ox + (c - r) * tw;
        const cy = oy + (c + r) * th - z * bh;
        const pTop = `${cx},${cy - th} ${cx + tw},${cy} ${cx},${cy + th} ${cx - tw},${cy}`;
        const pLeft = `${cx - tw},${cy} ${cx},${cy + th} ${cx},${cy + th + bh} ${cx - tw},${cy + bh}`;
        const pRight = `${cx},${cy + th} ${cx + tw},${cy} ${cx + tw},${cy + bh} ${cx},${cy + th + bh}`;

        parts.push(`<polygon points="${pLeft}" fill="${pal.left}" stroke="#2b2d42" stroke-width="1.2" stroke-linejoin="round"/>`);
        parts.push(`<polygon points="${pRight}" fill="${pal.right}" stroke="#2b2d42" stroke-width="1.2" stroke-linejoin="round"/>`);
        parts.push(`<polygon points="${pTop}" fill="${pal.top}" stroke="#2b2d42" stroke-width="1.2" stroke-linejoin="round"/>`);

        if (z === 0) {
          parts.push(`<circle cx="${cx}" cy="${cy}" r="1.7" fill="#ff595e"/>`);
        } else if (z === 1) {
          parts.push(`<circle cx="${cx - 4.2}" cy="${cy - 1.5}" r="1.4" fill="#2b2d42"/>`);
          parts.push(`<circle cx="${cx + 4.2}" cy="${cy + 1.5}" r="1.4" fill="#2b2d42"/>`);
        } else {
          parts.push(`<circle cx="${cx - 5}" cy="${cy - 2}" r="1.3" fill="#2b2d42"/>`);
          parts.push(`<circle cx="${cx}" cy="${cy}" r="1.3" fill="#ff595e"/>`);
          parts.push(`<circle cx="${cx + 5}" cy="${cy + 2}" r="1.3" fill="#2b2d42"/>`);
        }

        const fx = cx - tw * 0.5;
        const fy = cy + th * 0.5 + bh * 0.54;
        parts.push(`<circle cx="${fx - 3.6}" cy="${fy - 1.2}" r="1.25" fill="#2b2d42"/>`);
        parts.push(`<circle cx="${fx + 3.6}" cy="${fy + 1.8}" r="1.25" fill="#2b2d42"/>`);
        parts.push(`<ellipse cx="${fx - 5.2}" cy="${fy + 0.5}" rx="1.6" ry="0.9" fill="${pal.cheek}" opacity="0.85"/>`);
        parts.push(`<ellipse cx="${fx + 5.2}" cy="${fy + 3.5}" rx="1.6" ry="0.9" fill="${pal.cheek}" opacity="0.85"/>`);
        parts.push(`<path d="M ${fx - 1.6} ${fy + 1.4} Q ${fx} ${fy + 3.4} ${fx + 1.6} ${fy + 2.6}" fill="none" stroke="#2b2d42" stroke-width="1.1" stroke-linecap="round"/>`);
      }
    }
  }

  parts.push(`<text x="18" y="102" font-size="10" font-weight="900" fill="#e0623a">앞 ↗</text>`);
  parts.push(`<text x="90" y="102" font-size="10" font-weight="900" fill="#3a86ff">↖ 옆</text>`);

  return `<svg viewBox="0 0 130 110" width="114" height="94" style="display:block;">${parts.join('')}</svg>`;
}

// 수중 데구리 캐릭터 SVG
function renderSwimDeguriSvg(accIdx) {
  const bodyColors = ['#fff9eb', '#ffe680', '#ffd6e0', '#d8f3dc', '#e0fbfc', '#f3d5ff'];
  const body = bodyColors[accIdx % bodyColors.length];
  let accSvg = '';
  if (accIdx === 0) {
    accSvg = `<polygon points="28,12 18,6 20,16" fill="#ff595e" stroke="#2b2d42" stroke-width="1.6"/>
              <polygon points="36,12 46,6 44,16" fill="#ff595e" stroke="#2b2d42" stroke-width="1.6"/>
              <circle cx="32" cy="12" r="3.5" fill="#ffca3a" stroke="#2b2d42" stroke-width="1.5"/>`;
  } else if (accIdx === 1) {
    accSvg = `<path d="M32,14 Q32,6 26,4" fill="none" stroke="#2b2d42" stroke-width="2" stroke-linecap="round"/>
              <ellipse cx="23" cy="6" rx="5.5" ry="3" transform="rotate(-22 23 6)" fill="#52b788" stroke="#2b2d42" stroke-width="1.5"/>
              <ellipse cx="38" cy="7" rx="5.5" ry="3" transform="rotate(22 38 7)" fill="#74c69d" stroke="#2b2d42" stroke-width="1.5"/>`;
  } else if (accIdx === 2) {
    accSvg = `<polygon points="20,14 22,5 28,10 32,4 36,10 42,5 44,14" fill="#ffd166" stroke="#2b2d42" stroke-width="1.6" stroke-linejoin="round"/>`;
  } else if (accIdx === 3) {
    accSvg = `<polygon points="43,7 45,11 49,11 46,14 47,18 43,15 39,18 40,14 37,11 41,11" fill="#ffca3a" stroke="#2b2d42" stroke-width="1.4"/>`;
  } else if (accIdx === 4) {
    accSvg = `<path d="M32,14 C27,8 20,10 23,15 C26,18 32,20 32,20 C32,20 38,18 41,15 C44,10 37,8 32,14 Z" transform="translate(0,-6)" fill="#ff7096" stroke="#2b2d42" stroke-width="1.5"/>`;
  } else {
    accSvg = `<path d="M13,30 C13,13 51,13 51,30" fill="none" stroke="#3a86ff" stroke-width="3.5" stroke-linecap="round"/>
              <rect x="9" y="25" width="6" height="12" rx="3" fill="#4cc9f0" stroke="#2b2d42" stroke-width="1.6"/>
              <rect x="49" y="25" width="6" height="12" rx="3" fill="#4cc9f0" stroke="#2b2d42" stroke-width="1.6"/>`;
  }

  return `<svg viewBox="0 0 64 64" width="56" height="56" style="display:block;overflow:visible;">
    <ellipse cx="24" cy="54" rx="6" ry="3.5" fill="#ff924c" stroke="#2b2d42" stroke-width="1.8"/>
    <ellipse cx="40" cy="54" rx="6" ry="3.5" fill="#ff924c" stroke="#2b2d42" stroke-width="1.8"/>
    <rect x="14" y="13" width="36" height="39" rx="11" fill="${body}" stroke="#2b2d42" stroke-width="2.2"/>
    <line x1="14" y1="30" x2="50" y2="30" stroke="#3a86ff" stroke-width="3"/>
    <rect x="17" y="23" width="13" height="12" rx="4" fill="#caf0f8" fill-opacity="0.75" stroke="#2b2d42" stroke-width="1.8"/>
    <rect x="34" y="23" width="13" height="12" rx="4" fill="#caf0f8" fill-opacity="0.75" stroke="#2b2d42" stroke-width="1.8"/>
    <line x1="30" y1="29" x2="34" y2="29" stroke="#2b2d42" stroke-width="2"/>
    <circle cx="23.5" cy="29" r="2.2" fill="#2b2d42"/>
    <circle cx="40.5" cy="29" r="2.2" fill="#2b2d42"/>
    <ellipse cx="19" cy="39" rx="3.2" ry="1.8" fill="#ff8fab" opacity="0.85"/>
    <ellipse cx="45" cy="39" rx="3.2" ry="1.8" fill="#ff8fab" opacity="0.85"/>
    <path d="M28,40 Q32,44 36,40" fill="none" stroke="#2b2d42" stroke-width="2" stroke-linecap="round"/>
    ${accSvg}
  </svg>`;
}

// 마술사 모자 SVG
function renderMagicHatSvg() {
  return `<svg viewBox="0 0 64 58" width="54" height="50" style="display:block;">
    <path d="M16,42 L19,12 C19,8 45,8 45,12 L48,42 Z" fill="#3d405b" stroke="#2b2d42" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="17.5,33 46.5,33 47.5,41 16.5,41" fill="#ff7a59" stroke="#2b2d42" stroke-width="1.8"/>
    <polygon points="32,16 33.8,20.5 38.5,20.8 34.8,23.8 36,28.4 32,25.8 28,28.4 29.2,23.8 25.5,20.8 30.2,20.5" fill="#ffd166" stroke="#2b2d42" stroke-width="1.2"/>
    <ellipse cx="32" cy="43" rx="27" ry="6.5" fill="#2b2d42" stroke="#1d1e2c" stroke-width="2"/>
    <ellipse cx="32" cy="42" rx="25" ry="4.5" fill="#4a4e69"/>
  </svg>`;
}

// 간식 먹이통 SVG
function renderFoodBowlSvg(num, color) {
  return `<svg viewBox="0 0 64 52" width="54" height="45" style="display:block;">
    <ellipse cx="32" cy="18" rx="18" ry="5" fill="#d4a373" stroke="#2b2d42" stroke-width="1.8"/>
    <circle cx="26" cy="17" r="3" fill="#bc6c25"/><circle cx="32" cy="16" r="3.2" fill="#dda15e"/><circle cx="38" cy="17" r="3" fill="#bc6c25"/>
    <path d="M11,18 L53,18 L58,42 C58,46 6,46 6,42 Z" fill="${color}" stroke="#2b2d42" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="32" cy="31" r="10" fill="#ffffff" stroke="#2b2d42" stroke-width="1.6"/>
    <text x="32" y="35.5" text-anchor="middle" font-size="13" font-weight="900" fill="#2b2d42">${num}</text>
  </svg>`;
}

// PC 양옆 경쟁자 실시간 화면 SVG 렌더러 (viewBox 160 x 140)
function renderRivalSideViewport(data, pct, snap, doneInfo, isGuide) {
  if (isGuide) {
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#fef9c3;">
      <rect x="26" y="24" width="108" height="66" rx="12" fill="#ffffff" stroke="#2b2d42" stroke-width="2"/>
      <text x="80" y="54" text-anchor="middle" font-size="22">📖</text>
      <text x="80" y="76" text-anchor="middle" font-size="11" font-weight="900" fill="#2b2d42">게임 규칙 확인 중</text>
      <text x="80" y="114" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">SKIP 대기 중…</text>
    </svg>`;
  }

  if (doneInfo) {
    if (doneInfo.ok) {
      return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#d1fae5;">
        <circle cx="80" cy="54" r="24" fill="#ffd166" stroke="#2b2d42" stroke-width="2.4"/>
        <text x="80" y="63" text-anchor="middle" font-size="24" font-weight="900" fill="#2b2d42">★</text>
        <text x="80" y="98" text-anchor="middle" font-size="15" font-weight="900" fill="#065f46">${doneInfo.rank}등 클리어!</text>
        <text x="80" y="118" text-anchor="middle" font-size="12" font-weight="800" fill="#047857">${(doneInfo.ms / 1000).toFixed(2)}초 (+${doneInfo.pts}점)</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#ffe4e6;">
      <text x="80" y="62" text-anchor="middle" font-size="30">💀</text>
      <text x="80" y="96" text-anchor="middle" font-size="14" font-weight="900" fill="#9f1239">시간 초과!</text>
      <text x="80" y="116" text-anchor="middle" font-size="11" font-weight="700" fill="#be123c">0점</text>
    </svg>`;
  }

  const s = snap || {};
  const t = data.type;

  if (t === 'feed') {
    const mood = s.mood === 'happy' ? '😍' : s.mood === 'sad' ? '😖' : pct >= 50 ? '🤔' : '😋';
    const statusTxt = pct >= 50 ? '정답 먹이통 고민 중' : '간식 시식 관찰 중';
    const cols = ['#ff8fab', '#ffd166', '#6fd6b3', '#6f9bff', '#c77dff', '#ff9e6d'];
    const bowls = cols
      .map((c, i) => {
        const ang = (Math.PI * 2 * i) / 6 - Math.PI / 2;
        const cx = 80 + Math.cos(ang) * 44;
        const cy = 62 + Math.sin(ang) * 38;
        return `<circle cx="${cx}" cy="${cy}" r="9" fill="${c}" stroke="#2b2d42" stroke-width="1.6"/>
                <text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-size="9" font-weight="900" fill="#2b2d42">${i + 1}</text>`;
      })
      .join('');
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#fff3e0;">
      ${bowls}
      <text x="80" y="70" text-anchor="middle" font-size="24">${mood}</text>
      <text x="80" y="126" text-anchor="middle" font-size="10.5" font-weight="900" fill="#7c2d12">${statusTxt}</text>
    </svg>`;
  }

  if (t === 'apt-rescue') {
    const total = data.floors || 5;
    const left = s.left !== undefined ? s.left : Math.max(0, Math.ceil(total * (1 - pct / 100)));
    const hY = s.hY !== undefined ? s.hY : 20 + ((Math.sin(performance.now() * 0.008) + 1) / 2) * 76;
    const fH = Math.min(13, 76 / total);
    const floorsSvg = Array.from({ length: left }, (_, i) => {
      const y = 114 - (i + 1) * (fH + 2);
      return `<rect x="74" y="${y}" width="56" height="${fH}" rx="2" fill="#e0623a" stroke="#111" stroke-width="1.2"/>`;
    }).join('');
    const topY = 114 - left * (fH + 2) - 14;
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#1d3557;">
      <rect x="68" y="116" width="68" height="8" rx="3" fill="#ffca3a" stroke="#111" stroke-width="1.2"/>
      ${floorsSvg}
      <rect x="94" y="${Math.max(8, topY)}" width="16" height="13" rx="4" fill="#ffe680" stroke="#111" stroke-width="1.3"/>
      <rect x="24" y="${hY}" width="22" height="14" rx="3" fill="#ffd84d" stroke="#111" stroke-width="1.5"/>
      <line x1="46" y1="${hY + 7}" x2="70" y2="${hY + 7}" stroke="#ffd166" stroke-width="2" stroke-dasharray="3 2"/>
      ${s.stun ? `<text x="35" y="18" text-anchor="middle" font-size="14">💫</text>` : ''}
      <text x="80" y="135" text-anchor="middle" font-size="10" font-weight="900" fill="#f8fafc">남은 층수: ${left}층</text>
    </svg>`;
  }

  if (t === 'hat') {
    const hats = [0, 1, 2, 3, 4]
      .map((i) => {
        const x = 18 + i * 31;
        const lift = pct < 60 ? Math.sin(performance.now() * 0.015 + i) * 7 : 0;
        return `<rect x="${x - 9}" y="${50 + lift}" width="18" height="20" rx="4" fill="#3d405b" stroke="#111" stroke-width="1.5"/>
                <line x1="${x - 13}" y1="${70 + lift}" x2="${x + 13}" y2="${70 + lift}" stroke="#111" stroke-width="2.5"/>`;
      })
      .join('');
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
      ${hats}
      <text x="80" y="112" text-anchor="middle" font-size="11" font-weight="900" fill="#334155">${pct < 60 ? '셔플 눈으로 추적 중…' : '모자 고르는 중!'}</text>
    </svg>`;
  }

  if (t === 'fish') {
    const total = data.count || 4;
    const left = s.left !== undefined ? s.left : Math.max(0, Math.ceil(total * (1 - pct / 100)));
    const items = Array.from({ length: left }, (_, i) => {
      const cx = 36 + ((i * 37) % 88);
      const cy = 36 + ((i * 29) % 52);
      return `<rect x="${cx - 11}" y="${cy - 11}" width="22" height="22" rx="6" fill="#ffe680" stroke="#2b2d42" stroke-width="1.6"/>
              <circle cx="${cx - 3.5}" cy="${cy - 2}" r="1.6" fill="#2b2d42"/>
              <circle cx="${cx + 3.5}" cy="${cy - 2}" r="1.6" fill="#2b2d42"/>`;
    }).join('');
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#caf0f8;">
      <rect x="0" y="114" width="160" height="26" fill="#f4d58d"/>
      ${items}
      <text x="80" y="131" text-anchor="middle" font-size="11" font-weight="900" fill="#1d3557">남은 데구리: ${left}마리</text>
    </svg>`;
  }

  if (t === 'spatial') {
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#fff9eb;">
      <polygon points="80,26 112,44 80,62 48,44" fill="#ffe680" stroke="#2b2d42" stroke-width="1.8"/>
      <polygon points="48,44 80,62 80,92 48,74" fill="#ffd23f" stroke="#2b2d42" stroke-width="1.8"/>
      <polygon points="112,44 80,62 80,92 112,74" fill="#ebb417" stroke="#2b2d42" stroke-width="1.8"/>
      <text x="80" y="118" text-anchor="middle" font-size="11" font-weight="900" fill="#2b2d42">입체 블록 비교 중</text>
    </svg>`;
  }

  if (t === 'lid') {
    const ratio = s.ratio !== undefined ? s.ratio : (Math.sin(performance.now() * 0.007) + 1) / 2;
    const r = 12 + ratio * 30;
    const hot = ratio >= 0.85;
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
      <circle cx="80" cy="64" r="44" fill="none" stroke="#2b2d42" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="80" cy="64" r="${r}" fill="${hot ? '#ff7a59' : '#ffd84d'}" stroke="#2b2d42" stroke-width="2"/>
      ${hot ? `<text x="80" y="69" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">열어!</text>` : ''}
      <text x="80" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#475569">타이밍 노리는 중</text>
    </svg>`;
  }

  if (t === 'ladder') {
    const col = s.col !== undefined ? s.col : 2;
    const prog = Math.min(1, Math.max(0, pct / 100));
    const py = 108 - prog * 76;
    const px = 28 + col * 26;
    const rails = [0, 1, 2, 3, 4]
      .map((c) => `<line x1="${28 + c * 26}" y1="22" x2="${28 + c * 26}" y2="116" stroke="#bc6c25" stroke-width="2.5"/>`)
      .join('');
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#fefae0;">
      ${rails}
      <text x="80" y="20" text-anchor="middle" font-size="15">👑</text>
      <rect x="${px - 9}" y="${py - 8}" width="18" height="16" rx="5" fill="#ffd84d" stroke="#2b2d42" stroke-width="1.8"/>
      <text x="80" y="133" text-anchor="middle" font-size="10.5" font-weight="900" fill="#78350f">등반 진행률 ${pct}%</text>
    </svg>`;
  }

  if (t === 'warm') {
    const bg = pct >= 70 ? '#fed7aa' : pct >= 35 ? '#fef08a' : '#dbeafe';
    const face = pct >= 70 ? '🥵' : pct >= 35 ? '😊' : '🥶';
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:${bg};">
      <text x="80" y="64" text-anchor="middle" font-size="34">${face}</text>
      <rect x="26" y="84" width="108" height="12" rx="6" fill="#ffffff" stroke="#2b2d42" stroke-width="1.6"/>
      <rect x="28" y="86" width="${Math.round(104 * (pct / 100))}" height="8" rx="4" fill="#f97316"/>
      <text x="80" y="118" text-anchor="middle" font-size="13" font-weight="900" fill="#1e293b">${pct}°C / 100°C</text>
    </svg>`;
  }

  if (t === 'flag') {
    const oY = s.oUp ? 22 : 66;
    const bY = s.bUp ? 22 : 66;
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#fff3b0;">
      <line x1="42" y1="${oY}" x2="42" y2="${oY + 34}" stroke="#2b2d42" stroke-width="2.5"/>
      <polygon points="42,${oY} 16,${oY + 8} 42,${oY + 17}" fill="#ff7a59" stroke="#2b2d42" stroke-width="1.5"/>
      <line x1="118" y1="${bY}" x2="118" y2="${bY + 34}" stroke="#2b2d42" stroke-width="2.5"/>
      <polygon points="118,${bY} 144,${bY + 8} 118,${bY + 17}" fill="#3a86ff" stroke="#2b2d42" stroke-width="1.5"/>
      <rect x="58" y="38" width="44" height="44" rx="12" fill="#ffe680" stroke="#2b2d42" stroke-width="2"/>
      <circle cx="73" cy="56" r="2.5" fill="#2b2d42"/>
      <circle cx="87" cy="56" r="2.5" fill="#2b2d42"/>
      <text x="80" y="122" text-anchor="middle" font-size="11" font-weight="900" fill="#2b2d42">청기백기 진행 ${pct}%</text>
    </svg>`;
  }

  if (t === 'order') {
    const sz = data.size || 3;
    const doneCnt = s.done !== undefined ? s.done : Math.round(((data.maxNum || 9) * pct) / 100);
    const cellW = sz === 4 ? 19 : 25;
    const startX = 80 - (sz * (cellW + 4)) / 2;
    const startY = 58 - (sz * (cellW + 4)) / 2;
    const cells = [];
    for (let i = 0; i < sz * sz; i++) {
      const r = Math.floor(i / sz);
      const c = i % sz;
      const lit = i < doneCnt;
      cells.push(
        `<rect x="${startX + c * (cellW + 4)}" y="${startY + r * (cellW + 4)}" width="${cellW}" height="${cellW}" rx="4" fill="${
          lit ? '#6fd6b3' : '#fff'
        }" stroke="#2b2d42" stroke-width="1.4"/>`
      );
    }
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
      ${cells.join('')}
      <text x="80" y="128" text-anchor="middle" font-size="11" font-weight="900" fill="#334155">${doneCnt} / ${data.maxNum || 9} 터치</text>
    </svg>`;
  }

  if (t === 'arrows') {
    const SYM = ['⬆', '⬇', '⬅', '➡'];
    const curDir = s.dir !== undefined ? SYM[s.dir] : SYM[Math.floor((pct / 12) % 4)];
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
      <rect x="52" y="26" width="56" height="54" rx="12" fill="#ffd84d" stroke="#2b2d42" stroke-width="2.2"/>
      <text x="80" y="62" text-anchor="middle" font-size="28">${curDir}</text>
      <text x="80" y="112" text-anchor="middle" font-size="11.5" font-weight="900" fill="#334155">화살표 입력 ${pct}%</text>
    </svg>`;
  }

  if (t === 'memory') {
    const rows = data.pairs === 8 ? 4 : 3;
    const totalCards = rows * 4;
    const litCards = Math.round((totalCards * pct) / 100);
    const cw = 22;
    const ch = 18;
    const sx = 80 - (4 * (cw + 4)) / 2;
    const sy = 56 - (rows * (ch + 4)) / 2;
    const cards = [];
    for (let i = 0; i < totalCards; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const lit = i < litCards;
      cards.push(
        `<rect x="${sx + c * (cw + 4)}" y="${sy + r * (ch + 4)}" width="${cw}" height="${ch}" rx="3" fill="${
          lit ? '#6fd6b3' : '#5b7cff'
        }" stroke="#2b2d42" stroke-width="1.3"/>`
      );
    }
    return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
      ${cards.join('')}
      <text x="80" y="126" text-anchor="middle" font-size="11" font-weight="900" fill="#334155">짝 맞추기 ${pct}%</text>
    </svg>`;
  }

  return `<svg viewBox="0 0 160 140" style="width:100%;height:100%;display:block;background:#f8f9fa;">
    <rect x="20" y="30" width="52" height="56" rx="9" fill="#fff" stroke="#2b2d42" stroke-width="2"/>
    <rect x="88" y="30" width="52" height="56" rx="9" fill="#ffd84d" stroke="#2b2d42" stroke-width="2"/>
    <text x="46" y="64" text-anchor="middle" font-size="15" font-weight="900" fill="#2b2d42">A</text>
    <text x="114" y="64" text-anchor="middle" font-size="15" font-weight="900" fill="#2b2d42">B</text>
    <text x="80" y="116" text-anchor="middle" font-size="11" font-weight="900" fill="#334155">암산 대결 ${pct}%</text>
  </svg>`;
}

function makeRoundData(type, roundIdx, rng, startLv = 1) {
  const lv = Math.min(7, startLv + roundIdx);

  if (type === 'feed') {
    const answerBowl = Math.floor(rng() * 6);
    const others = shuffle([0, 1, 2, 3, 4, 5].filter((i) => i !== answerBowl), rng);
    const [d1, d2, d3, d4, d5] = others;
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
    const floors = Math.min(9, 4 + Math.ceil(lv * 0.6));
    const speed = 1.05 + lv * 0.14;
    return { type, lv, floors, speed };
  }

  if (type === 'hat') {
    const hatLv = Math.max(7, lv + 3);
    const hatCount = 5;
    const targetSlot = Math.floor(rng() * hatCount);
    const swaps = 26 + lv * 3;
    const ops = [];
    for (let s = 0; s < swaps; s++) {
      const modeRoll = rng();
      const order = shuffle([0, 1, 2, 3, 4], rng);
      if (modeRoll < 0.34) {
        ops.push({ kind: 'double', pairs: [[order[0], order[1]], [order[2], order[3]]] });
      } else if (modeRoll < 0.62) {
        ops.push({ kind: 'triple', cycle: [order[0], order[1], order[2]] });
      } else {
        ops.push({ kind: 'single', pairs: [[order[0], order[1]]] });
      }
    }
    return { type, lv: hatLv, hatCount, targetSlot, ops };
  }

  if (type === 'fish') {
    const count = Math.min(7, 3 + Math.ceil(lv * 0.5));
    const order = shuffle(Array.from({ length: count }, (_, i) => i), rng);
    const fishes = Array.from({ length: count }, (_, id) => ({
      id,
      z: order.indexOf(id) + 1,
      acc: id % 6,
      x: 22 + rng() * 56,
      y: 24 + rng() * 52,
      vx: (rng() < 0.5 ? -1 : 1) * (20 + lv * 3.8 + rng() * 12),
      vy: (rng() < 0.5 ? -1 : 1) * (14 + lv * 2.6 + rng() * 10),
    }));
    return { type, lv, count, fishes };
  }

  if (type === 'spatial') {
    const base = Array.from({ length: 3 }, () => Array(3).fill(0));
    const totalCells = 3 + Math.min(5, Math.ceil(lv * 0.7));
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
    const speed = 1.3 + lv * 0.17;
    return { type, lv, speed };
  }

  if (type === 'ladder') {
    const cols = 5;
    const height = 28 + lv * 3;
    const rows = [];
    let safeCol = 2;
    for (let r = 0; r < height; r++) {
      if (r === 0 || r === height - 1) {
        rows.push(Array(cols).fill(0));
        continue;
      }
      const nextSafe = Math.max(0, Math.min(cols - 1, safeCol + (Math.floor(rng() * 3) - 1)));
      const row = Array(cols).fill(0);
      const fireCount = r % 2 === 1 ? Math.min(3, 1 + Math.floor(lv / 3)) : 1;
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
    const targetTaps = 45 + lv * 7;
    return { type, lv, targetTaps };
  }

  if (type === 'flag') {
    const steps = 3 + Math.min(4, Math.ceil(lv * 0.5));
    const prompts = [];
    let curO = false;
    let curB = false;
    for (let i = 0; i < steps; i++) {
      let nextO = rng() < 0.5;
      let nextB = rng() < 0.5;
      if (nextO === curO && nextB === curB) nextO = !nextO;
      const text =
        nextO && !nextB
          ? '파랑 올리지 말고 주황 올려!'
          : !nextO && nextB
          ? '주황 올리지 말고 파랑 올려!'
          : nextO && nextB
          ? '주황·파랑 둘 다 올려!'
          : '둘 다 올리지 말고 내려!';
      prompts.push({ text, wantO: nextO, wantB: nextB });
      curO = nextO;
      curB = nextB;
    }
    return { type, lv, prompts };
  }

  if (type === 'order') {
    const size = lv >= 4 ? 4 : 3;
    const maxNum = size * size;
    const nums = shuffle(Array.from({ length: maxNum }, (_, i) => i + 1), rng);
    return { type, lv, size, maxNum, nums };
  }

  if (type === 'arrows') {
    const len = 12 + lv * 2;
    const seq = Array.from({ length: len }, () => Math.floor(rng() * 4));
    return { type, lv, seq };
  }

  if (type === 'memory') {
    const pairs = lv >= 4 ? 8 : 6;
    const pool = ['star', 'heart', 'flag', 'arrow', 'skull', 'stone', 'die', 'pawn'];
    const chosen = pool.slice(0, pairs);
    const deck = shuffle([...chosen, ...chosen], rng);
    return { type, lv, pairs, deck };
  }

  const count = 3 + Math.min(4, Math.ceil(lv * 0.5));
  const pairs = [];
  for (let i = 0; i < count; i++) {
    const base = 6 + lv * 3;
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
  desc: 'PC에서는 양옆으로 경쟁자 화면을 보며, 모바일에서는 내 화면에 집중해 13종 미니게임을 즐겨요',
  author: '민욱',
  minutes: '4분',
  players: { min: 2, max: 4 },
  rules: [
    '방장(1번 플레이어)이 시작 난이도(Lv.1~Lv.7)와 총 라운드 수(3~13라운드)를 먼저 설정해요.',
    '매 라운드 시작 전 15초 동안 게임 설명이 표시되며, 참가자 전원이 SKIP을 누르면 즉시 시작해요.',
    'PC 환경에서는 양옆 화면에서 경쟁자들의 실시간 플레이와 이름을 확인하며 18초 안에 먼저 클리어하세요!',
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
    const seed = Math.floor(rng() * 2147483647) || 1234567;
    return {
      n,
      phase: 'lobby',
      subPhase: 'guide',
      seed,
      startLv: 1,
      totalRounds: 7,
      round: 0,
      rounds: [],
      scores: Array(n).fill(0),
      roundDone: Array(n).fill(null),
      guideSkips: Array(n).fill(false),
      lastSummary: null,
    };
  },

  actors(state) {
    if (state.phase === 'lobby') return [0];
    if (state.round >= state.totalRounds) return [];
    if (state.subPhase === 'guide') {
      const waiting = [];
      for (let i = 0; i < state.n; i++) {
        if (!state.guideSkips[i]) waiting.push(i);
      }
      return waiting;
    }
    const active = [];
    for (let i = 0; i < state.n; i++) {
      if (state.roundDone[i] === null) active.push(i);
    }
    return active;
  },

  current(state) {
    if (state.phase === 'lobby') return 0;
    if (state.round >= state.totalRounds) return -1;
    if (state.subPhase === 'guide') {
      return state.guideSkips.findIndex((x) => !x);
    }
    return state.roundDone.findIndex((x) => x === null);
  },

  points(state, i) {
    return `${state.scores[i] || 0}점`;
  },

  botKey(state, p) {
    if (state.phase === 'lobby') return `lobby-${p}`;
    if (state.subPhase === 'guide') return `guide-${state.round}-${state.guideSkips[p] ? 1 : 0}`;
    return `play-${state.round}-${state.roundDone[p] ? 1 : 0}`;
  },

  botDelay(state, p, rng) {
    if (state.phase === 'lobby') return 400;
    if (state.subPhase === 'guide') {
      const introOffset = state.round === 0 ? 750 : 2250;
      return introOffset + 1200 + Math.floor(rng() * 1400);
    }
    const countdownMs = 3100;
    const lv = state.rounds[state.round]?.lv || state.startLv || 1;
    const solveMs = Math.max(2800, 5400 - lv * 170 + Math.floor(rng() * 4400));
    return countdownMs + solveMs;
  },

  bot(state, p, rng) {
    if (state.phase === 'lobby') {
      if (p !== 0) return null;
      return { t: 'start', startLv: state.startLv, totalRounds: state.totalRounds };
    }
    if (state.round >= state.totalRounds) return null;
    if (state.subPhase === 'guide') {
      if (state.guideSkips[p]) return null;
      return { t: 'skip-guide', round: state.round };
    }
    if (state.roundDone[p] !== null) return null;
    const lv = state.rounds[state.round]?.lv || 1;
    if (rng() < 0.06 + lv * 0.015) return { t: 'timeout' };
    const ms = Math.max(2600, 3600 + lv * 250 + Math.floor(rng() * 4400));
    return { t: 'clear', ms };
  },

  play(state, p, action) {
    if (!Number.isInteger(p) || p < 0 || p >= state.n) return null;
    if (!action || typeof action !== 'object') return null;

    if (state.phase === 'lobby') {
      if (p !== 0) return null;
      const startLv = Number(action.startLv);
      const totalRounds = Number(action.totalRounds);
      if (!ALLOWED_LVS.includes(startLv) || !ALLOWED_ROUNDS.includes(totalRounds)) return null;

      if (action.t === 'config') {
        const s = structuredClone(state);
        s.startLv = startLv;
        s.totalRounds = totalRounds;
        return s;
      }

      if (action.t === 'start') {
        const s = structuredClone(state);
        s.startLv = startLv;
        s.totalRounds = totalRounds;
        const prng = mulberry32(s.seed);
        const order = shuffle(GAME_META.map((g) => g.type), prng);
        s.rounds = order.slice(0, totalRounds).map((t, idx) => makeRoundData(t, idx, prng, startLv));
        s.phase = 'play';
        s.subPhase = 'guide';
        s.round = 0;
        s.roundDone = Array(s.n).fill(null);
        s.guideSkips = Array(s.n).fill(false);
        return s;
      }
      return null;
    }

    if (state.round >= state.totalRounds) return null;

    if (state.subPhase === 'guide') {
      if (Number(action.round) !== state.round) return null;
      if (action.t === 'skip-guide') {
        if (state.guideSkips[p]) return null;
        const s = structuredClone(state);
        s.guideSkips[p] = true;
        if (s.guideSkips.every(Boolean)) {
          s.subPhase = 'play';
        }
        return s;
      }
      if (action.t === 'guide-timeout') {
        const s = structuredClone(state);
        s.subPhase = 'play';
        return s;
      }
      return null;
    }

    if (state.roundDone[p] !== null) return null;
    if (action.t !== 'clear' && action.t !== 'timeout') return null;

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
      s.subPhase = 'guide';
      s.guideSkips = Array(s.n).fill(false);
    }
    return s;
  },

  result(state) {
    if (state.phase === 'lobby' || state.round < state.totalRounds) return null;
    const best = Math.max(...state.scores);
    const winners = state.scores.map((sc, i) => (sc === best ? i : -1)).filter((i) => i >= 0);
    return { winners, scores: [...state.scores] };
  },

  view(ctx) {
    const css = (el, styles) => Object.assign(el.style, styles);

    // 이전 잔여 사이드 오버레이 제거
    const oldSideRoot = document.getElementById('sand-party-pc-sides');
    if (oldSideRoot) oldSideRoot.remove();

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

    const topBox = document.createElement('div');
    css(topBox, {
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '11px',
      padding: '6px 9px',
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      flexShrink: '0',
      boxSizing: 'border-box',
    });

    const headRow = document.createElement('div');
    css(headRow, {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
      fontWeight: '800',
      color: 'var(--ink)',
    });

    const titleEl = document.createElement('span');
    css(titleEl, {
      minWidth: '0',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    });
    titleEl.textContent = '방장 게임 설정';

    const badgeWrap = document.createElement('div');
    css(badgeWrap, { display: 'flex', gap: '4px', alignItems: 'center', flexShrink: '0' });

    const ownerBadgeEl = document.createElement('span');
    css(ownerBadgeEl, {
      background: '#fef08a',
      border: '1.5px solid var(--ink)',
      color: 'var(--ink)',
      padding: '1px 7px',
      borderRadius: '999px',
      fontSize: '10.5px',
      fontWeight: '900',
      maxWidth: '105px',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    });
    ownerBadgeEl.textContent = ctx.me >= 0 ? `🎮 내 화면 · ${ctx.names[ctx.me]}` : '👀 관전 화면';

    const timeTextEl = document.createElement('span');
    css(timeTextEl, { fontSize: '11px', fontWeight: '700', color: 'var(--soft)' });
    timeTextEl.textContent = '대기 중';

    const rnumEl = document.createElement('span');
    css(rnumEl, {
      background: 'var(--accent)',
      color: '#fff',
      padding: '2px 8px',
      borderRadius: '999px',
      fontSize: '11px',
    });
    rnumEl.textContent = '설정';

    badgeWrap.append(ownerBadgeEl, timeTextEl, rnumEl);
    headRow.append(titleEl, badgeWrap);

    const barBg = document.createElement('div');
    css(barBg, {
      width: '100%',
      height: '7px',
      background: 'var(--bg)',
      border: '1.5px solid var(--ink)',
      borderRadius: '999px',
      overflow: 'hidden',
      boxSizing: 'border-box',
    });
    const barEl = document.createElement('div');
    css(barEl, { height: '100%', width: '100%', background: 'var(--accent)' });
    barBg.appendChild(barEl);

    topBox.append(headRow, barBg);

    const stageEl = document.createElement('div');
    css(stageEl, {
      flex: '1',
      minHeight: '0',
      background: 'var(--card)',
      border: '2px solid var(--ink)',
      borderRadius: '14px',
      padding: '8px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
    });

    wrap.append(topBox, stageEl);
    ctx.board.appendChild(wrap);

    // PC 환경 전용 양옆 경쟁자 모니터 오버레이 루트 (모바일에서는 display: none)
    const sideOverlayRoot = document.createElement('div');
    sideOverlayRoot.id = 'sand-party-pc-sides';
    css(sideOverlayRoot, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '25',
      display: 'none',
    });

    const leftSideCol = document.createElement('div');
    css(leftSideCol, {
      position: 'fixed',
      display: 'none',
      flexDirection: 'column',
      gap: '8px',
      boxSizing: 'border-box',
    });

    const rightSideCol = document.createElement('div');
    css(rightSideCol, {
      position: 'fixed',
      display: 'none',
      flexDirection: 'column',
      gap: '8px',
      boxSizing: 'border-box',
    });

    sideOverlayRoot.append(leftSideCol, rightSideCol);
    document.body.appendChild(sideOverlayRoot);

    let latestState = null;
    let renderedPhase = '';
    let renderedSubPhase = '';
    let renderedRound = -1;
    let guideReadyRound = -1;
    let guideShownAt = 0;
    let guideTimeoutSentForRound = -1;
    let guideTimerRaf = 0;
    let roundActive = false;
    let roundStartAt = 0;
    let penaltyMs = 0;
    let submittedThisRound = false;
    let rafId = 0;
    let rivalRafId = 0;
    let livePeers = {};
    let cleanupGame = null;
    let seqToken = 0;
    let lastPeekSentAt = 0;

    function isDesktopPC() {
      return window.innerWidth >= PC_BREAKPOINT_PX;
    }

    function clearStage() {
      cancelAnimationFrame(guideTimerRaf);
      if (cleanupGame) {
        try { cleanupGame(); } catch {}
        cleanupGame = null;
      }
      stageEl.innerHTML = '';
    }

    function reportProgress(pct, snap = null, force = false, flash = '') {
      if (ctx.me < 0) return;
      const now = performance.now();
      if (!force && now - lastPeekSentAt < 220) return;
      lastPeekSentAt = now;
      livePeers[ctx.me] = { pct, snap, at: now, flash };
      ctx.peek({ r: renderedRound, pct, snap, flash });
    }

    function applyTimePenalty(ms, label) {
      if (!roundActive) return;
      penaltyMs += ms;
      ctx.sound('bad');
      ctx.toast(`${label} (-${(ms / 1000).toFixed(1)}초)`);
      const curPct = livePeers[ctx.me]?.pct || 0;
      const curSnap = livePeers[ctx.me]?.snap || null;
      reportProgress(curPct, curSnap, true, `-${(ms / 1000).toFixed(1)}s`);
    }

    function buildRivalMonitorCard(state, p) {
      const d = state.roundDone[p];
      const peer = livePeers[p];
      const now = performance.now();
      const roundData = state.rounds[state.round];
      const isGuide = state.subPhase === 'guide';
      let pct = 0;
      let snap = null;
      let flash = '';

      if (d) {
        pct = d.ok ? 100 : 0;
      } else if (peer && now - peer.at < 4500) {
        pct = peer.pct || 0;
        snap = peer.snap;
        if (peer.flash && now - peer.at < 900) flash = peer.flash;
      } else if (roundActive && !isGuide) {
        const elapsed = Math.max(0, now - roundStartAt);
        const botPace = 6200 + ((state.seed + p * 131 + state.round * 47) % 4200);
        pct = Math.min(95, Math.round((elapsed / botPace) * 100));
        snap = { col: (p + Math.floor(elapsed / 420)) % 5 };
      }

      const card = document.createElement('div');
      css(card, {
        flex: '1',
        minHeight: '0',
        background: 'var(--card)',
        border: d?.ok ? '2.5px solid #10b981' : '2.5px solid var(--ink)',
        borderRadius: '14px',
        padding: '7px',
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        boxSizing: 'border-box',
        boxShadow: '0 4px 0 var(--shade)',
      });

      // 상단: 누구의 화면인지 이름 + 상태 배지
      const hdr = document.createElement('div');
      css(hdr, {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 7px',
        borderRadius: '8px',
        background: 'var(--bg)',
        border: '1.5px solid var(--ink)',
      });

      const dotColor = RIVAL_COLORS[p % RIVAL_COLORS.length];
      const nameSpan = document.createElement('span');
      css(nameSpan, {
        minWidth: '0',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        fontSize: '12px',
        fontWeight: '900',
        color: 'var(--ink)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
      });
      nameSpan.innerHTML = `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${dotColor};border:1.5px solid #111;flex-shrink:0;"></i>${ctx.names[p]} 화면`;

      const statSpan = document.createElement('span');
      css(statSpan, {
        fontSize: '11px',
        fontWeight: '900',
        padding: '1px 6px',
        borderRadius: '999px',
        background: flash ? '#fee2e2' : d?.ok ? '#d1fae5' : '#ffffff',
        border: '1px solid var(--line)',
        color: flash ? '#dc2626' : d?.ok ? '#059669' : 'var(--ink)',
        flexShrink: '0',
      });
      statSpan.textContent =
        flash ||
        (isGuide
          ? state.guideSkips[p]
            ? 'SKIP✓'
            : '설명 중'
          : d
          ? d.ok
            ? `${d.rank}등`
            : '실패'
          : `${pct}%`);
      hdr.append(nameSpan, statSpan);

      // 중앙: 실시간 게임 미니 스크린
      const miniScreen = document.createElement('div');
      css(miniScreen, {
        flex: '1',
        minHeight: '0',
        border: '2px solid var(--ink)',
        borderRadius: '10px',
        overflow: 'hidden',
        background: '#f8f9fa',
      });
      miniScreen.innerHTML = renderRivalSideViewport(roundData, pct, snap, d, isGuide);

      // 하단: 진행률 게이지 + 누적 점수
      const footer = document.createElement('div');
      css(footer, {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
      });

      const pBarBg = document.createElement('div');
      css(pBarBg, {
        flex: '1',
        height: '7px',
        background: 'var(--bg)',
        borderRadius: '999px',
        overflow: 'hidden',
        border: '1.5px solid var(--ink)',
      });
      const pBarFill = document.createElement('div');
      css(pBarFill, {
        height: '100%',
        width: `${pct}%`,
        background: d?.ok ? '#10b981' : d && !d.ok ? '#ef4444' : 'var(--accent)',
        transition: 'width 0.18s ease',
      });
      pBarBg.appendChild(pBarFill);

      const scoreTxt = document.createElement('span');
      css(scoreTxt, { fontSize: '11px', fontWeight: '900', color: 'var(--soft)', flexShrink: '0' });
      scoreTxt.textContent = `${state.scores[p] || 0}점`;

      footer.append(pBarBg, scoreTxt);
      card.append(hdr, miniScreen, footer);
      return card;
    }

    function renderSideMonitors(state) {
      if (!wrap.isConnected) {
        sideOverlayRoot.remove();
        cancelAnimationFrame(rivalRafId);
        return;
      }

      // 모바일 환경에서는 본인 화면만 보이도록 사이드 모니터 비활성화
      if (!isDesktopPC() || !state || state.phase !== 'play' || state.round >= state.totalRounds) {
        sideOverlayRoot.style.display = 'none';
        leftSideCol.style.display = 'none';
        rightSideCol.style.display = 'none';
        return;
      }

      const rivalIndices = [];
      for (let i = 0; i < state.n; i++) {
        if (i !== ctx.me) rivalIndices.push(i);
      }
      if (rivalIndices.length === 0) {
        sideOverlayRoot.style.display = 'none';
        return;
      }

      const rect = wrap.getBoundingClientRect();
      const leftSpace = rect.left - 16;
      const rightSpace = window.innerWidth - rect.right - 16;

      // PC 양옆 여백이 충분할 때만 표시 (좁으면 숨김)
      if (leftSpace < 160 && rightSpace < 160) {
        sideOverlayRoot.style.display = 'none';
        return;
      }

      const sideW = Math.min(235, Math.max(165, Math.floor(Math.min(leftSpace, rightSpace) - 12)));
      const panelTop = Math.max(12, Math.round(rect.top));
      const panelH = Math.min(390, Math.max(220, Math.round(rect.height * 0.78)));

      sideOverlayRoot.style.display = 'block';

      // 경쟁자 배분:
      // - 1명(2인전): 우측 패널에 1개 표시
      // - 2명(3인전): 좌측 1개 · 우측 1개 (양옆 대칭)
      // - 3명(4인전): 좌측 1개 · 우측 2개 (양옆 배치)
      const leftList = rivalIndices.length >= 2 ? [rivalIndices[0]] : [];
      const rightList = rivalIndices.length >= 2 ? rivalIndices.slice(1) : [rivalIndices[0]];

      if (leftList.length > 0 && leftSpace >= 160) {
        css(leftSideCol, {
          display: 'flex',
          top: `${panelTop}px`,
          left: `${Math.max(8, Math.round(rect.left - sideW - 14))}px`,
          width: `${sideW}px`,
          height: `${panelH}px`,
        });
        leftSideCol.innerHTML = '';
        leftList.forEach((p) => leftSideCol.appendChild(buildRivalMonitorCard(state, p)));
      } else {
        leftSideCol.style.display = 'none';
      }

      if (rightList.length > 0 && rightSpace >= 160) {
        css(rightSideCol, {
          display: 'flex',
          top: `${panelTop}px`,
          left: `${Math.round(rect.right + 14)}px`,
          width: `${sideW}px`,
          height: `${rightList.length > 1 ? Math.min(480, Math.round(rect.height * 0.94)) : panelH}px`,
        });
        rightSideCol.innerHTML = '';
        rightList.forEach((p) => rightSideCol.appendChild(buildRivalMonitorCard(state, p)));
      } else {
        rightSideCol.style.display = 'none';
      }
    }

    const onWindowResize = () => {
      if (latestState) renderSideMonitors(latestState);
    };
    window.addEventListener('resize', onWindowResize);

    function startRivalLoop() {
      cancelAnimationFrame(rivalRafId);
      let lastDraw = 0;
      const loop = (now) => {
        if (!wrap.isConnected) {
          sideOverlayRoot.remove();
          return;
        }
        if (!latestState || latestState.phase !== 'play' || latestState.round >= latestState.totalRounds) return;
        if (now - lastDraw >= 180) {
          lastDraw = now;
          renderSideMonitors(latestState);
        }
        rivalRafId = requestAnimationFrame(loop);
      };
      rivalRafId = requestAnimationFrame(loop);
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
        boxSizing: 'border-box',
        maxWidth: '100%',
      });
      if (iconHtml) {
        const ic = document.createElement('div');
        css(ic, { width: '50px', height: '50px' });
        ic.innerHTML = iconHtml;
        box.appendChild(ic);
      }
      const h = document.createElement('h3');
      css(h, { margin: '0', fontSize: '18px', color: 'var(--ink)', wordBreak: 'keep-all' });
      h.textContent = heading;
      box.appendChild(h);
      if (sub) {
        const p = document.createElement('p');
        css(p, { margin: '0', fontSize: '12px', color: 'var(--soft)', wordBreak: 'keep-all' });
        p.textContent = sub;
        box.appendChild(p);
      }
      stageEl.appendChild(box);
      return box;
    }

    function renderLobby(state) {
      clearStage();
      sideOverlayRoot.style.display = 'none';
      titleEl.textContent = '두근두근 미니파티 · 대기실';
      timeTextEl.textContent = '시작 전';
      rnumEl.textContent = `${state.totalRounds}R`;
      barEl.style.width = '100%';

      const isHost = ctx.me === 0;
      const box = document.createElement('div');
      css(box, {
        width: '100%',
        maxWidth: '330px',
        maxHeight: '100%',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
        padding: '2px',
        boxSizing: 'border-box',
      });

      const header = document.createElement('div');
      css(header, {
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: 'var(--bg)',
        padding: '6px 9px',
        borderRadius: '10px',
        border: '1.5px solid var(--ink)',
      });
      const mascot = document.createElement('div');
      css(mascot, { width: '34px', height: '34px', flexShrink: '0' });
      mascot.innerHTML = ctx.kit.mascot(5, 'smile');
      const desc = document.createElement('div');
      css(desc, {
        minWidth: '0',
        fontSize: '11.5px',
        fontWeight: '700',
        lineHeight: '1.35',
        wordBreak: 'keep-all',
      });
      desc.textContent = isHost
        ? '방장님, 시작 난이도와 라운드 수를 정한 뒤 시작해 주세요!'
        : `방장(${ctx.names[0] || '1P'})이 난이도와 라운드 수를 정하고 있어요…`;
      header.append(mascot, desc);
      box.appendChild(header);

      const lvSection = document.createElement('div');
      css(lvSection, { width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '4px' });
      const lvLabel = document.createElement('div');
      css(lvLabel, { fontSize: '12px', fontWeight: '800', color: 'var(--ink)' });
      lvLabel.textContent = '1. 시작 난이도';

      const lvGrid = document.createElement('div');
      css(lvGrid, {
        width: '100%',
        boxSizing: 'border-box',
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '5px',
      });

      DIFFICULTY_OPTIONS.forEach((opt) => {
        const selected = state.startLv === opt.lv;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = !isHost;
        css(btn, {
          width: '100%',
          minWidth: '0',
          boxSizing: 'border-box',
          padding: '6px 4px',
          borderRadius: '9px',
          border: '2px solid var(--ink)',
          background: selected ? '#ffd84d' : 'var(--cell)',
          cursor: isHost ? 'pointer' : 'default',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1px',
          overflow: 'hidden',
          boxShadow: selected ? '0 2px 0 var(--ink)' : 'none',
          opacity: isHost || selected ? '1' : '0.65',
        });

        const mainLbl = document.createElement('span');
        css(mainLbl, {
          display: 'block',
          maxWidth: '100%',
          fontSize: '12.5px',
          fontWeight: '900',
          lineHeight: '1.2',
          color: 'var(--ink)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        });
        mainLbl.textContent = opt.label;

        const subLbl = document.createElement('span');
        css(subLbl, {
          display: 'block',
          maxWidth: '100%',
          fontSize: '10px',
          fontWeight: '700',
          lineHeight: '1.2',
          color: 'var(--soft)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        });
        subLbl.textContent = opt.sub;

        btn.append(mainLbl, subLbl);
        if (isHost) {
          btn.onclick = () => {
            ctx.sound('tap');
            ctx.send({ t: 'config', startLv: opt.lv, totalRounds: state.totalRounds }, { quiet: true });
          };
        }
        lvGrid.appendChild(btn);
      });
      lvSection.append(lvLabel, lvGrid);
      box.appendChild(lvSection);

      const rSection = document.createElement('div');
      css(rSection, { width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '4px' });
      const rLabel = document.createElement('div');
      css(rLabel, { fontSize: '12px', fontWeight: '800', color: 'var(--ink)' });
      rLabel.textContent = '2. 총 라운드 수';

      const rRow = document.createElement('div');
      css(rRow, {
        width: '100%',
        boxSizing: 'border-box',
        display: 'grid',
        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
        gap: '4px',
      });

      ALLOWED_ROUNDS.forEach((rc) => {
        const selected = state.totalRounds === rc;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = !isHost;
        css(btn, {
          width: '100%',
          minWidth: '0',
          boxSizing: 'border-box',
          padding: '6px 0',
          borderRadius: '8px',
          border: '2px solid var(--ink)',
          background: selected ? '#6fd6b3' : 'var(--cell)',
          fontSize: '11.5px',
          fontWeight: '900',
          color: 'var(--ink)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          cursor: isHost ? 'pointer' : 'default',
          boxShadow: selected ? '0 2px 0 var(--ink)' : 'none',
          opacity: isHost || selected ? '1' : '0.65',
        });
        btn.textContent = `${rc}R`;
        if (isHost) {
          btn.onclick = () => {
            ctx.sound('tap');
            ctx.send({ t: 'config', startLv: state.startLv, totalRounds: rc }, { quiet: true });
          };
        }
        rRow.appendChild(btn);
      });
      rSection.append(rLabel, rRow);
      box.appendChild(rSection);

      if (isHost) {
        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        css(startBtn, {
          width: '100%',
          minWidth: '0',
          boxSizing: 'border-box',
          marginTop: '2px',
          padding: '9px 8px',
          borderRadius: '10px',
          border: '2.5px solid var(--ink)',
          background: 'var(--accent)',
          color: '#fff',
          fontSize: '13px',
          fontWeight: '900',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          cursor: 'pointer',
          boxShadow: '0 3px 0 var(--ink)',
        });
        const diffObj = DIFFICULTY_OPTIONS.find((d) => d.lv === state.startLv) || DIFFICULTY_OPTIONS[0];
        startBtn.textContent = `${diffObj.label}(Lv.${state.startLv}) · ${state.totalRounds}라운드 시작!`;
        startBtn.onclick = () => {
          ctx.sound('good');
          ctx.send({ t: 'start', startLv: state.startLv, totalRounds: state.totalRounds }, { quiet: true });
        };
        box.appendChild(startBtn);
      }

      stageEl.appendChild(box);
    }

    function finishLocalRound(ok) {
      if (!roundActive || submittedThisRound || ctx.me < 0) return;
      roundActive = false;
      submittedThisRound = true;
      cancelAnimationFrame(rafId);
      const elapsed = Math.max(300, Math.round(performance.now() - roundStartAt + penaltyMs));
      const subMsg = isDesktopPC()
        ? '양옆 모니터에서 친구들의 경기를 지켜봐!'
        : '다른 친구들이 끝낼 때까지 잠깐 기다려 줘!';
      if (ok) {
        ctx.sound('good');
        showBanner(ctx.kit.icon('star'), `클리어! (${(elapsed / 1000).toFixed(2)}초)`, subMsg);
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
      reportProgress(0, null, true);

      // 1. 간식 먹이통 찾기
      if (data.type === 'feed') {
        const BOWL_COLORS = ['#ff8fab', '#ffd166', '#6fd6b3', '#6f9bff', '#c77dff', '#ff9e6d'];
        const arena = document.createElement('div');
        css(arena, {
          position: 'relative',
          width: '100%',
          maxWidth: '310px',
          height: '245px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#fff3e0',
          border: '2px solid var(--ink)',
          borderRadius: '18px',
        });

        const statusBadge = document.createElement('div');
        css(statusBadge, {
          fontSize: '12px',
          fontWeight: '800',
          color: 'var(--ink)',
          marginBottom: '6px',
          background: '#ffd166',
          padding: '4px 12px',
          borderRadius: '999px',
          border: '1.5px solid var(--ink)',
        });
        statusBadge.textContent = '데구리 시식 중… 반응을 잘 봐!';

        const centerMascot = document.createElement('div');
        css(centerMascot, {
          width: '74px',
          height: '74px',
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
            background: 'transparent',
            border: 'none',
            padding: '0',
            cursor: 'pointer',
            transition: 'transform 0.28s ease, left 0.28s ease, top 0.28s ease',
            zIndex: '3',
          });
          b.innerHTML = renderFoodBowlSvg(i + 1, BOWL_COLORS[i]);
          b.dataset.bx = `${bx}%`;
          b.dataset.by = `${by}%`;
          b.onclick = () => {
            if (!roundActive || !readyToPick) return;
            if (i === data.answerBowl) {
              reportProgress(100, { mood: 'happy' }, true);
              finishLocalRound(true);
            } else {
              b.style.opacity = '0.32';
              b.disabled = true;
              centerMascot.innerHTML = ctx.kit.mascot(5, 'sad');
              reportProgress(50, { mood: 'sad' }, true);
              applyTimePenalty(2500, '시큼한 먹이통이야!');
            }
          };
          arena.appendChild(b);
          bowlEls.push(b);
        }

        stageEl.append(statusBadge, arena);

        data.trials.forEach((tr, tIdx) => {
          const startAt = 250 + tIdx * 1350;
          ctx.later(startAt, () => {
            if (!roundActive) return;
            statusBadge.textContent = `${tIdx + 1}번째 시식 중…`;
            tr.bowls.forEach((bi, k) => {
              const el = bowlEls[bi];
              el.style.left = `${34 + k * 16}%`;
              el.style.top = '25%';
              el.style.transform = 'translate(-50%, -50%) scale(1.1)';
            });
          });
          ctx.later(startAt + 420, () => {
            if (!roundActive) return;
            if (tr.happy) {
              ctx.sound('good');
              centerMascot.innerHTML = ctx.kit.mascot(5, 'wow');
              centerMascot.style.transform = 'scale(1.18) translateY(-5px)';
              statusBadge.style.background = '#80ed99';
              statusBadge.textContent = `${tIdx + 1}번째 결과: 좋아한다! 😍`;
              reportProgress((tIdx + 1) * 15, { mood: 'happy' }, true);
            } else {
              ctx.sound('bad');
              centerMascot.innerHTML = ctx.kit.mascot(5, 'sad');
              centerMascot.style.transform = 'scale(0.92)';
              statusBadge.style.background = '#ffccd5';
              statusBadge.textContent = `${tIdx + 1}번째 결과: 시큼해한다! 😖`;
              reportProgress((tIdx + 1) * 15, { mood: 'sad' }, true);
            }
          });
          ctx.later(startAt + 1080, () => {
            if (!roundActive) return;
            centerMascot.innerHTML = ctx.kit.mascot(5, 'smile');
            centerMascot.style.transform = 'none';
            statusBadge.style.background = '#ffd166';
            tr.bowls.forEach((bi) => {
              const el = bowlEls[bi];
              el.style.left = el.dataset.bx;
              el.style.top = el.dataset.by;
              el.style.transform = 'translate(-50%, -50%)';
            });
            if (tIdx === data.trials.length - 1) {
              readyToPick = true;
              statusBadge.textContent = '좋아한 먹이통 1개를 눌러 줘!';
              reportProgress(50, { mood: 'think' }, true);
            }
          });
        });
        return;
      }

      // 2. 불타는 아파트 옥상 구조작전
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
          gap: '8px',
          cursor: 'pointer',
          position: 'relative',
          background: '#1d3557',
          border: '2px solid var(--ink)',
          borderRadius: '14px',
          padding: '8px',
          boxSizing: 'border-box',
        });

        const hammerTrack = document.createElement('div');
        css(hammerTrack, {
          width: '86px',
          height: '100%',
          maxHeight: '245px',
          position: 'relative',
          flexShrink: '0',
        });

        const hammerEl = document.createElement('div');
        css(hammerEl, {
          position: 'absolute',
          left: '0px',
          top: '0px',
          width: '86px',
          height: '46px',
          display: 'flex',
          alignItems: 'center',
          transformOrigin: 'left center',
          transition: 'transform 0.08s ease-out',
        });

        const hammerPx = document.createElement('div');
        css(hammerPx, { width: '62px', height: '46px', flexShrink: '0' });
        hammerPx.innerHTML = ctx.kit.px(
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
          { k: '#111827', d: '#e0623a', y: '#ffd84d', w: '#ffffff' }
        );

        const laserLine = document.createElement('div');
        css(laserLine, {
          flex: '1',
          height: '3px',
          borderTop: '2.5px dashed #ffd166',
        });

        hammerEl.append(hammerPx, laserLine);
        hammerTrack.appendChild(hammerEl);

        const bldgCol = document.createElement('div');
        css(bldgCol, {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          width: '154px',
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
          width: '164px',
          height: '16px',
          marginTop: '4px',
          background: 'repeating-linear-gradient(90deg, #ff595e 0 14px, #ffca3a 14px 28px)',
          border: '2px solid #111827',
          borderRadius: '6px',
          fontSize: '10px',
          fontWeight: '900',
          color: '#111827',
          textAlign: 'center',
          lineHeight: '13px',
        });
        matEl.textContent = '에어매트';

        bldgCol.append(roofEl, floorsBox, matEl);
        field.append(hammerTrack, bldgCol);
        stageEl.appendChild(field);

        function drawFloors() {
          floorsBox.innerHTML = '';
          const hPerFloor = Math.max(20, Math.min(35, Math.floor(175 / totalFloors)));
          floors.forEach((fNum) => {
            const row = document.createElement('div');
            css(row, {
              width: '100%',
              height: `${hPerFloor}px`,
              background: '#c8553d',
              border: '2px solid #111827',
              borderRadius: '5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 10px',
              boxSizing: 'border-box',
              fontSize: '12px',
              fontWeight: '900',
              color: '#fff',
            });
            row.innerHTML = `<span>${fNum}층</span><span style="background:#ffd166;color:#111;padding:1px 6px;border-radius:3px;border:1.5px solid #111;">🔥</span>`;
            floorsBox.appendChild(row);
          });
        }
        drawFloors();

        const moveHammer = () => {
          if (!roundActive) return;
          const now = performance.now();
          if (now >= stunnedUntil) {
            hammerPhase += 0.032 * data.speed;
          }
          const trackH = hammerTrack.clientHeight || 240;
          const ratio = (Math.sin(hammerPhase) + 1) / 2;
          const y = ratio * Math.max(20, trackH - 46);
          hammerEl.style.top = `${y}px`;
          const pct = Math.round(((totalFloors - floors.length) / totalFloors) * 100);
          reportProgress(pct, {
            left: floors.length,
            hY: Math.round(16 + ratio * 76),
            stun: now < stunnedUntil,
          });
          hammerRaf = requestAnimationFrame(moveHammer);
        };
        hammerRaf = requestAnimationFrame(moveHammer);

        const swingHammer = () => {
          if (!roundActive || performance.now() < stunnedUntil) return;
          hammerEl.style.transform = 'translateX(22px) rotate(10deg)';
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
            const pct = Math.round((cleared / totalFloors) * 100);
            reportProgress(pct, { left: floors.length, hY: 54, stun: false }, true);
            if (floors.length === 0) finishLocalRound(true);
          } else {
            ctx.sound('bad');
            stunnedUntil = performance.now() + 500;
            ctx.toast(`${seamMsg || '허공 헛스윙!'} 0.5초 스턴! 💫`);
            const pct = Math.round(((totalFloors - floors.length) / totalFloors) * 100);
            reportProgress(pct, { left: floors.length, hY: 54, stun: true }, true, '스턴💫');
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

      // 3. 모자 속 데구리 찾기
      if (data.type === 'hat') {
        const info = document.createElement('div');
        css(info, { fontSize: '12px', fontWeight: '800', color: 'var(--ink)', marginBottom: '12px' });
        info.textContent = `Lv.${data.lv} · 데구리 위치를 끝까지 추적해!`;

        const row = document.createElement('div');
        css(row, {
          position: 'relative',
          width: '100%',
          maxWidth: '320px',
          height: '135px',
        });

        const slots = [0, 1, 2, 3, 4];
        const hats = [];
        let canPick = false;

        for (let id = 0; id < 5; id++) {
          const holder = document.createElement('button');
          holder.type = 'button';
          css(holder, {
            position: 'absolute',
            left: `${id * 20}%`,
            top: '38px',
            width: '20%',
            height: '66px',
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
            width: '38px',
            height: '38px',
            display: 'none',
            visibility: 'hidden',
          });
          if (id === data.targetSlot) {
            deguriEl.innerHTML = ctx.kit.mascot(3, 'wink');
          }

          const capEl = document.createElement('div');
          css(capEl, {
            transition: 'transform 0.25s ease',
            zIndex: '2',
          });
          capEl.innerHTML = renderMagicHatSvg();

          holder.append(deguriEl, capEl);
          holder.onclick = () => {
            if (!roundActive || !canPick) return;
            if (id === data.targetSlot) {
              deguriEl.style.display = 'block';
              deguriEl.style.visibility = 'visible';
              capEl.style.transform = 'translateY(-34px)';
              reportProgress(100, null, true);
              finishLocalRound(true);
            } else {
              canPick = false;
              capEl.style.transform = 'translateY(-30px)';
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

        const targetHat = hats[data.targetSlot];
        targetHat.deguriEl.style.display = 'block';
        targetHat.deguriEl.style.visibility = 'visible';
        targetHat.capEl.style.transform = 'translateY(-34px)';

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
              hatA.holder.style.top = `${38 - arc}px`;
              hatB.holder.style.left = `${startX_B + (startX_A - startX_B) * ease}%`;
              hatB.holder.style.top = `${38 + arc}px`;
              if (t < 1) requestAnimationFrame(step);
              else {
                hatA.holder.style.top = '38px';
                hatB.holder.style.top = '38px';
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
            reportProgress(65, null, true);
            return;
          }
          info.textContent = `셔플 중… (${idx + 1} / ${data.ops.length}회)`;
          reportProgress(Math.round((idx / data.ops.length) * 60));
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
          background: 'linear-gradient(180deg, #e0fbfc 0%, #98f5e1 85%, #f4d58d 85%, #e6ccb2 100%)',
          border: '2.5px solid var(--ink)',
          borderRadius: '14px',
          overflow: 'hidden',
        });
        stageEl.appendChild(tank);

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
            background: 'transparent',
            border: 'none',
            zIndex: String(f.z * 10),
            cursor: 'pointer',
            padding: '0',
          });
          btn.innerHTML = renderSwimDeguriSvg(f.acc);
          btn.onclick = () => {
            if (!roundActive || f.cleared) return;
            const remaining = stateFishes.filter((x) => !x.cleared);
            const frontZ = Math.max(...remaining.map((x) => x.z));
            if (f.z === frontZ) {
              ctx.sound('step');
              f.cleared = true;
              btn.style.display = 'none';
              const done = stateFishes.filter((x) => x.cleared).length;
              reportProgress(Math.round((done / data.count) * 100), { left: data.count - done }, true);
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
            if (f.x < 14) { f.x = 14; f.vx = Math.abs(f.vx); }
            if (f.x > 86) { f.x = 86; f.vx = -Math.abs(f.vx); }
            if (f.y < 16) { f.y = 16; f.vy = Math.abs(f.vy); }
            if (f.y > 82) { f.y = 82; f.vy = -Math.abs(f.vy); }
            const el = els.get(f.id);
            el.style.left = `${f.x}%`;
            el.style.top = `${f.y}%`;
            el.style.transform = `translate(-50%, -50%) scaleX(${f.vx >= 0 ? 1 : -1})`;
          }
          swimRaf = requestAnimationFrame(swim);
        };
        swimRaf = requestAnimationFrame(swim);
        cleanupGame = () => cancelAnimationFrame(swimRaf);
        return;
      }

      // 5. 공간지각 입체 모양 맞추기
      if (data.type === 'spatial') {
        const topView = data.target.map((row) => row.map((v) => v));
        const frontView = [0, 1, 2].map((c) => Math.max(data.target[0][c], data.target[1][c], data.target[2][c]));
        const sideView = [2, 1, 0].map((r) => Math.max(data.target[r][0], data.target[r][1], data.target[r][2]));

        const viewsRow = document.createElement('div');
        css(viewsRow, { display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-end' });

        function woodBox(label, grid2d, showHeightNum) {
          const box = document.createElement('div');
          css(box, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' });
          const g = document.createElement('div');
          css(g, {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 18px)',
            gap: '2px',
            background: '#f8f9fa',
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
              border: '1px solid #8d6e63',
              background: val > 0 ? 'linear-gradient(135deg, #e0a96d 0%, #c68642 100%)' : '#ffffff',
              fontSize: '10px',
              fontWeight: '900',
              color: '#2b2d42',
              textAlign: 'center',
              lineHeight: '16px',
            });
            cell.textContent = showHeightNum && val > 0 ? String(val) : '';
            g.appendChild(cell);
          });
          const cap = document.createElement('span');
          css(cap, { fontSize: '11px', fontWeight: '800' });
          cap.textContent = label;
          box.append(g, cap);
          return box;
        }

        const front2d = [3, 2, 1].map((h) => frontView.map((v) => (v >= h ? 1 : 0)));
        const side2d = [3, 2, 1].map((h) => sideView.map((v) => (v >= h ? 1 : 0)));
        viewsRow.append(
          woodBox('위에서 본 모습', topView, true),
          woodBox('앞에서 본 모습', front2d, false),
          woodBox('옆에서 본 모습', side2d, false)
        );

        const optsGrid = document.createElement('div');
        css(optsGrid, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', width: '100%', maxWidth: '310px' });

        data.options.forEach((grid, idx) => {
          const btn = makeTileBtn('', { height: '112px', flexDirection: 'column', gap: '1px', padding: '2px' });
          const isoWrap = document.createElement('div');
          isoWrap.innerHTML = renderIsoDeguriBlocksSvg(grid);
          const lbl = document.createElement('span');
          css(lbl, { fontSize: '11px', fontWeight: '800' });
          lbl.textContent = `${idx + 1}번 데구리 블록`;
          btn.append(isoWrap, lbl);
          btn.onclick = () => {
            if (!roundActive) return;
            if (idx === data.answerIdx) {
              reportProgress(100, null, true);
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
          width: '136px',
          height: '136px',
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
        cheer.innerHTML = `${ctx.kit.mascot(3, 'wow')}<span>"열어!"가 뜰 때 눌러!</span>`;

        stageEl.append(ring, cheer);

        const updateGauge = () => {
          if (!roundActive) return;
          phase += 0.045 * data.speed;
          const ratio = (Math.sin(phase) + 1) / 2;
          const size = 28 + ratio * 102;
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
          reportProgress(Math.round(ratio * 90), { ratio });
          lidRaf = requestAnimationFrame(updateGauge);
        };
        lidRaf = requestAnimationFrame(updateGauge);

        const tryOpen = () => {
          if (!roundActive || performance.now() < cooldown) return;
          const ratio = (Math.sin(phase) + 1) / 2;
          if (ratio >= 0.84) {
            reportProgress(100, { ratio: 1 }, true);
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
          maxWidth: '295px',
          height: '175px',
          border: '2px solid var(--ink)',
          borderRadius: '10px',
          background: '#fefae0',
          padding: '6px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        });

        const ctrl = document.createElement('div');
        css(ctrl, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', width: '100%', maxWidth: '295px', marginTop: '8px' });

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
                border: '1.5px solid #bc6c25',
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
                cell.style.background = '#fff3b0';
                cell.textContent = '👑';
              } else if (data.rows[r][c] === 1) {
                cell.style.background = '#ffe4e6';
                cell.textContent = '🔥';
              } else {
                cell.innerHTML = `<div style="width:70%;height:4px;background:#d4a373;border-radius:2px;"></div>`;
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
            const pct = Math.round((curRow / (data.height - 1)) * 100);
            reportProgress(pct, { col: curCol }, true);
            applyTimePenalty(1500, '불꽃에 닿았어!');
            renderLadder();
            return;
          }
          ctx.sound('step');
          curCol = nextCol;
          curRow = nextRow;
          const pct = Math.round((curRow / (data.height - 1)) * 100);
          reportProgress(pct, { col: curCol }, true);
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

      // 8. 양손 비벼 따뜻하게
      if (data.type === 'warm') {
        let heat = 0;
        let lastSide = '';

        const status = document.createElement('div');
        css(status, { fontSize: '15px', fontWeight: '800', marginBottom: '6px' });

        const mascotBox = document.createElement('div');
        css(mascotBox, {
          width: '96px',
          height: '96px',
          borderRadius: '18px',
          border: '2.5px solid var(--ink)',
          background: '#dbeafe',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '12px',
          transition: 'background 0.2s',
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
          if (!roundActive || lastSide === side) return;
          lastSide = side;
          ctx.sound('step');
          heat += 1;
          const pct = Math.min(100, Math.round((heat / data.targetTaps) * 100));
          reportProgress(pct, null, heat >= data.targetTaps);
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
          padding: '7px 10px',
          background: '#fff3b0',
          border: '2px solid var(--ink)',
          borderRadius: '10px',
          marginBottom: '8px',
          width: '100%',
          maxWidth: '310px',
          boxSizing: 'border-box',
        });

        const flagStage = document.createElement('div');
        css(flagStage, { marginBottom: '8px' });

        const flagsRow = document.createElement('div');
        css(flagsRow, { display: 'flex', gap: '10px', width: '100%', maxWidth: '300px', marginBottom: '8px' });

        const oBtn = makeTileBtn('', { flex: '1', height: '48px', fontSize: '13px' });
        const bBtn = makeTileBtn('', { flex: '1', height: '48px', fontSize: '13px' });
        const okBtn = makeTileBtn('결정 완료!', { width: '100%', maxWidth: '300px', padding: '9px', background: 'var(--accent)', color: '#fff', fontSize: '15px' });

        function renderFlagMascot() {
          const oY = orangeUp ? 8 : 42;
          const bY = blueUp ? 8 : 42;
          flagStage.innerHTML = `<svg viewBox="0 0 140 76" width="130" height="70" style="display:block;">
            <line x1="28" y1="${oY}" x2="28" y2="${oY + 26}" stroke="#2b2d42" stroke-width="2.5"/>
            <polygon points="28,${oY} 6,${oY + 6} 28,${oY + 13}" fill="#ff7a59" stroke="#2b2d42" stroke-width="1.6"/>
            <line x1="112" y1="${bY}" x2="112" y2="${bY + 26}" stroke="#2b2d42" stroke-width="2.5"/>
            <polygon points="112,${bY} 134,${bY + 6} 112,${bY + 13}" fill="#3a86ff" stroke="#2b2d42" stroke-width="1.6"/>
            <rect x="46" y="14" width="48" height="48" rx="14" fill="#ffe680" stroke="#2b2d42" stroke-width="2.2"/>
            <circle cx="62" cy="34" r="2.8" fill="#2b2d42"/>
            <circle cx="78" cy="34" r="2.8" fill="#2b2d42"/>
            <path d="M65,45 Q70,50 75,45" fill="none" stroke="#2b2d42" stroke-width="2.2" stroke-linecap="round"/>
          </svg>`;
        }

        function syncFlags() {
          promptBox.textContent = `(${stepIdx + 1}/${data.prompts.length}) ${data.prompts[stepIdx].text}`;
          oBtn.style.background = orangeUp ? '#ff9a6b' : 'var(--cell)';
          oBtn.textContent = orangeUp ? '🚩 주황: 올림' : '🏳️ 주황: 내림';
          bBtn.style.background = blueUp ? '#6f9bff' : 'var(--cell)';
          bBtn.textContent = blueUp ? '🚩 파랑: 올림' : '🏳️ 파랑: 내림';
          renderFlagMascot();
          reportProgress(Math.round((stepIdx / data.prompts.length) * 100), { oUp: orangeUp, bUp: blueUp }, true);
        }

        oBtn.onclick = () => { ctx.sound('tap'); orangeUp = !orangeUp; syncFlags(); };
        bBtn.onclick = () => { ctx.sound('tap'); blueUp = !blueUp; syncFlags(); };
        okBtn.onclick = () => {
          if (!roundActive) return;
          const cur = data.prompts[stepIdx];
          if (orangeUp === cur.wantO && blueUp === cur.wantB) {
            ctx.sound('good');
            stepIdx++;
            reportProgress(Math.round((stepIdx / data.prompts.length) * 100), { oUp: orangeUp, bUp: blueUp }, true);
            if (stepIdx >= data.prompts.length) finishLocalRound(true);
            else syncFlags();
          } else {
            applyTimePenalty(2000, '깃발 방향이 틀렸어!');
          }
        };

        flagsRow.append(oBtn, bBtn);
        stageEl.append(promptBox, flagStage, flagsRow, okBtn);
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
              reportProgress(Math.round((nextNum / data.maxNum) * 100), { done: nextNum }, true);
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
            reportProgress(Math.round((cursor / data.seq.length) * 100), { dir }, true);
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
              reportProgress(Math.round((matched / data.pairs) * 100), null, true);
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
                reportProgress(Math.round((step / data.pairs.length) * 100), null, true);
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

    function renderGuideCard(state) {
      const rIdx = state.round;
      const data = state.rounds[rIdx];
      const meta = GAME_META.find((g) => g.type === data.type) || {};
      clearStage();

      const guideBox = document.createElement('div');
      css(guideBox, {
        width: '100%',
        maxWidth: '320px',
        maxHeight: '100%',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '6px',
        padding: '2px',
        boxSizing: 'border-box',
      });

      const badgeRow = document.createElement('div');
      css(badgeRow, { display: 'flex', alignItems: 'center', gap: '6px' });

      const badge = document.createElement('span');
      css(badge, {
        background: '#ffd84d',
        border: '2px solid var(--ink)',
        borderRadius: '999px',
        padding: '2px 10px',
        fontSize: '11px',
        fontWeight: '900',
        color: 'var(--ink)',
      });
      badge.textContent = `게임 설명 · Lv.${data.lv}`;

      const remainBadge = document.createElement('span');
      css(remainBadge, {
        background: 'var(--bg)',
        border: '1.5px solid var(--ink)',
        borderRadius: '999px',
        padding: '2px 8px',
        fontSize: '11px',
        fontWeight: '900',
        color: 'var(--accent)',
      });
      remainBadge.textContent = '15초';

      badgeRow.append(badge, remainBadge);

      const h = document.createElement('h3');
      css(h, { margin: '0', fontSize: '17px', fontWeight: '900', color: 'var(--ink)', wordBreak: 'keep-all' });
      h.textContent = meta.title || '';

      const detailCard = document.createElement('div');
      css(detailCard, {
        width: '100%',
        boxSizing: 'border-box',
        background: 'var(--bg)',
        border: '2px solid var(--ink)',
        borderRadius: '10px',
        padding: '8px 9px',
        fontSize: '11.5px',
        fontWeight: '700',
        lineHeight: '1.45',
        color: 'var(--ink)',
        whiteSpace: 'pre-line',
        wordBreak: 'keep-all',
      });
      detailCard.textContent = meta.detail || meta.hint || '';

      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.id = 'party-skip-btn';
      css(skipBtn, {
        width: '100%',
        boxSizing: 'border-box',
        padding: '8px 10px',
        borderRadius: '10px',
        border: '2px solid var(--ink)',
        fontSize: '13px',
        fontWeight: '900',
        cursor: 'pointer',
        boxShadow: '0 2px 0 var(--ink)',
      });

      const skipStatusRow = document.createElement('div');
      skipStatusRow.id = 'party-skip-peers';
      css(skipStatusRow, {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '4px',
        width: '100%',
      });

      guideBox.append(badgeRow, h, detailCard, skipBtn, skipStatusRow);
      stageEl.appendChild(guideBox);

      updateGuideSkipUI(state);

      const tickGuide = () => {
        if (!latestState || latestState.phase !== 'play' || latestState.subPhase !== 'guide' || latestState.round !== rIdx) {
          return;
        }
        const elapsed = performance.now() - guideShownAt;
        const leftMs = Math.max(0, GUIDE_DURATION_MS - elapsed);
        barEl.style.width = `${(leftMs / GUIDE_DURATION_MS) * 100}%`;
        const secStr = `${Math.ceil(leftMs / 1000)}초`;
        timeTextEl.textContent = `설명 ${secStr}`;
        remainBadge.textContent = secStr;

        if (leftMs <= 0 && guideTimeoutSentForRound !== rIdx) {
          const fallbackDelay = ctx.me === 0 ? 0 : 1200 + Math.max(0, ctx.me) * 400;
          if (elapsed >= GUIDE_DURATION_MS + fallbackDelay && ctx.me >= 0) {
            guideTimeoutSentForRound = rIdx;
            ctx.send({ t: 'guide-timeout', round: rIdx }, { quiet: true });
            return;
          }
        }
        guideTimerRaf = requestAnimationFrame(tickGuide);
      };
      guideTimerRaf = requestAnimationFrame(tickGuide);
    }

    function updateGuideSkipUI(state) {
      const skipBtn = stageEl.querySelector('#party-skip-btn');
      const skipPeersEl = stageEl.querySelector('#party-skip-peers');
      if (!skipBtn || !skipPeersEl) return;

      const skipCount = state.guideSkips.filter(Boolean).length;
      const total = state.n;
      const iSkipped = ctx.me >= 0 && Boolean(state.guideSkips[ctx.me]);

      if (ctx.me < 0) {
        skipBtn.disabled = true;
        skipBtn.style.background = 'var(--chip)';
        skipBtn.style.color = 'var(--soft)';
        skipBtn.textContent = `SKIP 대기 중 (${skipCount}/${total}명)`;
      } else if (iSkipped) {
        skipBtn.disabled = true;
        skipBtn.style.background = '#d1fae5';
        skipBtn.style.borderColor = '#10b981';
        skipBtn.style.color = '#065f46';
        skipBtn.style.cursor = 'default';
        skipBtn.textContent = `✓ SKIP 완료! 전원 동의 시 즉시 시작 (${skipCount}/${total})`;
      } else {
        skipBtn.disabled = false;
        skipBtn.style.background = '#6fd6b3';
        skipBtn.style.borderColor = 'var(--ink)';
        skipBtn.style.color = 'var(--ink)';
        skipBtn.style.cursor = 'pointer';
        skipBtn.textContent = `SKIP (${skipCount}/${total}명)`;
        skipBtn.onclick = () => {
          if (!latestState || latestState.subPhase !== 'guide' || latestState.guideSkips[ctx.me]) return;
          ctx.sound('tap');
          ctx.send({ t: 'skip-guide', round: latestState.round }, { quiet: true });
        };
      }

      skipPeersEl.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const done = Boolean(state.guideSkips[i]);
        const chip = document.createElement('span');
        css(chip, {
          fontSize: '10px',
          padding: '1px 6px',
          borderRadius: '999px',
          border: '1px solid var(--line)',
          background: done ? '#d1fae5' : 'var(--chip)',
          color: done ? '#065f46' : 'var(--soft)',
          fontWeight: done ? '800' : '600',
        });
        chip.textContent = `${done ? '✓' : '·'} ${ctx.names[i]}`;
        skipPeersEl.appendChild(chip);
      }
    }

    function beginGuideIntro(state) {
      const token = ++seqToken;
      const rIdx = state.round;
      const data = state.rounds[rIdx];
      const meta = GAME_META.find((g) => g.type === data.type) || {};
      livePeers = {};
      roundActive = false;
      submittedThisRound = false;
      guideReadyRound = -1;
      cancelAnimationFrame(rafId);

      rnumEl.textContent = `${rIdx + 1} / ${state.totalRounds}`;
      titleEl.textContent = '종목 추첨 중…';
      barEl.style.width = '100%';
      timeTextEl.textContent = '설명 15초';
      renderSideMonitors(state);
      startRivalLoop();

      const startRoulette = () => {
        if (token !== seqToken) return;
        ctx.sound('roll');
        let spin = 0;
        const spinStep = () => {
          if (token !== seqToken) return;
          if (spin < 6) {
            const sample = GAME_META[spin % GAME_META.length];
            showBanner(null, `🎰 ${sample.title}`, `라운드 ${rIdx + 1}`);
            spin++;
            ctx.later(95, spinStep);
          } else {
            titleEl.textContent = `${meta.title} (Lv.${data.lv})`;
            guideReadyRound = rIdx;
            guideShownAt = performance.now();
            renderGuideCard(latestState || state);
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
        ctx.later(1400, startRoulette);
      } else {
        startRoulette();
      }
    }

    function beginCountdownAndPlay(state) {
      const token = ++seqToken;
      const rIdx = state.round;
      const data = state.rounds[rIdx];
      const meta = GAME_META.find((g) => g.type === data.type) || {};

      rnumEl.textContent = `${rIdx + 1} / ${state.totalRounds}`;
      titleEl.textContent = `${meta.title} (Lv.${data.lv})`;
      barEl.style.width = '100%';
      timeTextEl.textContent = '18.0초';
      renderSideMonitors(state);
      startRivalLoop();

      const steps = [
        { label: '3', delay: 850, snd: 'tap' },
        { label: '2', delay: 850, snd: 'tap' },
        { label: '1', delay: 850, snd: 'tap' },
        { label: '시작!', delay: 450, snd: 'good' },
      ];

      const runCountdown = (idx) => {
        if (token !== seqToken) return;
        if (idx >= steps.length) {
          mountMiniGame(data);
          return;
        }
        const st = steps[idx];
        ctx.sound(st.snd);
        clearStage();
        const numEl = document.createElement('div');
        css(numEl, {
          fontSize: st.label === '시작!' ? '40px' : '54px',
          fontWeight: '900',
          color: st.label === '시작!' ? 'var(--accent)' : 'var(--ink)',
          textShadow: '0 3px 0 rgba(0,0,0,0.12)',
        });
        numEl.textContent = st.label;
        stageEl.appendChild(numEl);
        ctx.later(st.delay, () => runCountdown(idx + 1));
      };

      runCountdown(0);
    }

    return {
      draw(state) {
        latestState = state;
        if (state.phase === 'lobby') {
          renderedPhase = 'lobby';
          renderedSubPhase = '';
          renderedRound = -1;
          cancelAnimationFrame(rivalRafId);
          renderLobby(state);
          return;
        }
        if (state.round >= state.totalRounds) {
          seqToken++;
          renderedPhase = 'end';
          renderedSubPhase = '';
          renderedRound = state.round;
          roundActive = false;
          cancelAnimationFrame(rafId);
          cancelAnimationFrame(rivalRafId);
          sideOverlayRoot.style.display = 'none';
          titleEl.textContent = '최종 집계 완료!';
          rnumEl.textContent = `${state.totalRounds} / ${state.totalRounds}`;
          showBanner(ctx.kit.mascot(5, 'wow'), '모든 라운드 종료!', '최종 순위표를 확인해 봐!');
          return;
        }

        const isNewRound = renderedPhase !== 'play' || state.round !== renderedRound;
        renderedPhase = 'play';
        renderedRound = state.round;

        if (state.subPhase === 'guide') {
          if (isNewRound || renderedSubPhase !== 'guide') {
            renderedSubPhase = 'guide';
            beginGuideIntro(state);
          } else {
            if (guideReadyRound === state.round) {
              updateGuideSkipUI(state);
            }
            renderSideMonitors(state);
          }
          return;
        }

        if (isNewRound || renderedSubPhase !== 'play') {
          renderedSubPhase = 'play';
          beginCountdownAndPlay(state);
        } else {
          renderSideMonitors(state);
        }
      },
      peek(p, data) {
        if (!data || data.r !== renderedRound) return;
        livePeers[p] = {
          pct: data.pct || 0,
          snap: data.snap || null,
          at: performance.now(),
          flash: data.flash || '',
        };
        if (latestState) renderSideMonitors(latestState);
      },
      dispose() {
        seqToken++;
        roundActive = false;
        cancelAnimationFrame(rafId);
        cancelAnimationFrame(rivalRafId);
        cancelAnimationFrame(guideTimerRaf);
        window.removeEventListener('resize', onWindowResize);
        sideOverlayRoot.remove();
        if (cleanupGame) {
          try { cleanupGame(); } catch {}
        }
      },
    };
  },
};