// 빵야! 룰렛 (bang-roulette): 벅샷 룰렛 × 라이어스 바를 벤치마킹한 2~6명 실시간 서바이벌 심리전 게임이에요.
// 와이드 시네마틱 누아르 테이블에서 실사 리볼버 조준·격발, CRT 탄창 모니터, 실린더 장전 모션,
// 실시간 퀵채팅·도발 말풍선으로 극한의 심리전을 즐겨요!
// 규칙 함수는 화면과 상관없는 순수 함수로 작성해요 (docs/게임-만들기.md 6번).

const MAX_HP = 3;
const MAX_ITEMS = 4;
const SEAT_AVATARS = [
  { img: './assets/bang/av_0.jpg', col: '#ef4444' },
  { img: './assets/bang/av_1.jpg', col: '#3b82f6' },
  { img: './assets/bang/av_2.jpg', col: '#10b981' },
  { img: './assets/bang/av_3.jpg', col: '#a855f7' },
  { img: './assets/bang/av_4.jpg', col: '#f59e0b' },
  { img: './assets/bang/av_5.jpg', col: '#ec4899' },
];
const ITEMS = [
  { id: 'peek',   name: '돋보기',   short: '약실 확인', desc: '지금 약실의 탄을 나만 몰래 확인해요' },
  { id: 'double', name: '과충전 ×2', short: '데미지 2배', desc: '이번 발사 실탄 데미지가 2배가 돼요' },
  { id: 'eject',  name: '탄 빼기',  short: '1발 배출',  desc: '지금 탄 1발을 버리고 색깔을 공개해요' },
  { id: 'heal',   name: '회복약',   short: '체력 +1',   desc: '내 목숨을 1칸 회복해요 (최대 3)' },
];
const QUICK_CHATS = [
  { text: '야 한번만 살려줘', mood: 'plead' },
  { text: '아 제발 나 말고!!', mood: 'plead' },
  { text: '쫄지 말고 쏴라', mood: 'hype' },
  { text: 'ㅈㄹ하네 ㅋㅋ', mood: 'taunt' },
  { text: '아 개빡치네', mood: 'hype' },
  { text: '뒤져라 걍 ㅗ', mood: 'taunt' },
];
const BOT_QUIPS = {
  aimed: ['야 나 쏘면 가만 안 둔다', '아 제발 한 번만 살려줘;;', '나 말고 옆에 놈 쏴!!', '쫄았냐? 쏴봐라 ㅋㅋ'],
  blank: ['ㅋ 살았지롱 ㅗ', '개꿀 공포탄 ㅋㅋ', '휴 심장 멎는 줄;;', '헛방 ㅈㄹ ㅋㅋㅋ'],
  hit: ['뒤져라 걍 ㅗ', '빵야!! 한 발 먹어라!', '아프지? ㅋㅋㅋ', '잘 가라 ㅂㅂ~'],
};

const itemOf = (id) => ITEMS.find((x) => x.id === id) || ITEMS[0];
const copy = (x) => JSON.parse(JSON.stringify(x));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 커스텀 메탈릭 SVG 아이콘 (이모지 대신 사용)
function itemSvg(id) {
  if (id === 'peek') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><line x1="21" y1="21" x2="15.2" y2="15.2"/><circle cx="10.5" cy="10.5" r="2.2" fill="currentColor" stroke="none"/></svg>`;
  }
  if (id === 'double') {
    return `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z"/></svg>`;
  }
  if (id === 'eject') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L5 12h14L12 4z" fill="currentColor"/><rect x="5" y="16" width="14" height="3.5" rx="1" fill="currentColor" stroke="none"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 7h4v3h3v4h-3v3h-4v-3H7v-4h3V7z"/></svg>`;
}

function crosshairSvg() {
  return `<svg class="br-xhair" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="24" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-dasharray="10 6"/>
    <circle cx="32" cy="32" r="10" fill="none" stroke="#fef08a" stroke-width="1.6"/>
    <line x1="32" y1="2" x2="32" y2="16" stroke="#ef4444" stroke-width="2.4"/>
    <line x1="32" y1="48" x2="32" y2="62" stroke="#ef4444" stroke-width="2.4"/>
    <line x1="2" y1="32" x2="16" y2="32" stroke="#ef4444" stroke-width="2.4"/>
    <line x1="48" y1="32" x2="62" y2="32" stroke="#ef4444" stroke-width="2.4"/>
  </svg>`;
}

function nextRand(s) {
  s.seed = (Math.imul(s.seed | 0, 1664525) + 1013904223) >>> 0;
  return (s.seed >>> 8) / 16777216;
}

function reloadChamber(s) {
  s.magRound += 1;
  const live = 2 + Math.floor(nextRand(s) * 3);   // 2~4
  const blank = 2 + Math.floor(nextRand(s) * 2);  // 2~3
  const arr = [...Array(live).fill(1), ...Array(blank).fill(0)];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(s) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  s.chamber = arr;
  s.idx = 0;
  s.dmgMult = 1;
  s.peek = null;
  for (let i = 0; i < s.n; i++) {
    if (s.hp[i] <= 0) continue;
    for (let k = 0; k < 2; k++) {
      if (s.items[i].length < MAX_ITEMS) {
        s.items[i].push(ITEMS[Math.floor(nextRand(s) * ITEMS.length)].id);
      }
    }
  }
  s.reloadNote = `ROUND ${s.magRound} 장전 완료 · 실탄 ${live}발 / 공포탄 ${blank}발 · 아이템 +2`;
}

function nextAlive(s, from) {
  for (let k = 1; k <= s.n; k++) {
    const idx = (from + k) % s.n;
    if (s.hp[idx] > 0) return idx;
  }
  return from;
}

function checkOver(s) {
  const alive = [];
  for (let i = 0; i < s.n; i++) if (s.hp[i] > 0) alive.push(i);
  if (alive.length <= 1) {
    s.over = true;
    s.winner = alive[0] ?? 0;
    return true;
  }
  return false;
}

export default {
  id: 'bang-roulette',
  name: '빵야! 룰렛',
  wide: true,
  desc: '시네마틱 누아르 테이블에서 실사 리볼버로 조준·발사! 실탄·공포탄 확률과 4종 아이템으로 펼치는 2~6명 서바이벌 심리전이에요.',
  author: '탐험대',
  minutes: '3분',
  players: { min: 2, max: 6 },
  rules: [
    '매 탄창마다 들어 있는 실탄과 공포탄 개수가 모두에게 공개돼요. 최후의 1인이 살아남으면 승리해요!',
    '내 차례에 아이템을 원하는 만큼 쓴 뒤, 테이블 위의 라이벌을 클릭해 저격하거나 [나에게 쏘기]를 선택해요.',
    '나에게 쐈을 때 공포탄이 나오면 한 번 더 내 차례! 실탄이 나오면 내 체력이 깎여요.',
    '상대에게 쐈을 때 실탄이 나오면 직격 데미지! 공포탄이면 헛방으로 차례가 넘어가요.',
    '아이템 4종: 돋보기(현재 탄 확인) · 과충전×2(데미지 2배) · 탄 빼기(현재 탄 배출) · 회복약(체력 +1).',
  ],
  score: { label: '생존 점수', order: 'high', format: (v) => v + '점' },
  thumb() {
    return `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#18181b" stroke="#f59e0b" stroke-width="3.5"/>
      <circle cx="32" cy="32" r="7" fill="#09090b" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="32" cy="14" r="5.5" fill="#ef4444" stroke="#fecaca" stroke-width="1.5"/>
      <circle cx="47.5" cy="23" r="5.5" fill="#3b82f6" stroke="#bfdbfe" stroke-width="1.5"/>
      <circle cx="47.5" cy="41" r="5.5" fill="#ef4444" stroke="#fecaca" stroke-width="1.5"/>
      <circle cx="32" cy="50" r="5.5" fill="#3b82f6" stroke="#bfdbfe" stroke-width="1.5"/>
      <circle cx="16.5" cy="41" r="5.5" fill="#ef4444" stroke="#fecaca" stroke-width="1.5"/>
      <circle cx="16.5" cy="23" r="5.5" fill="#3b82f6" stroke="#bfdbfe" stroke-width="1.5"/>
    </svg>`;
  },

  setup(n, rng) {
    const s = {
      n,
      seed: Math.floor(rng() * 0x7fffffff) || 20261229,
      turn: 0,
      magRound: 0,
      hp: Array(n).fill(MAX_HP),
      dmgDealt: Array(n).fill(0),
      items: Array.from({ length: n }, () => []),
      chamber: [],
      idx: 0,
      dmgMult: 1,
      peek: null,
      over: false,
      winner: -1,
      ev: 0,
      lastFx: null,
      reloadNote: '',
    };
    reloadChamber(s);
    return s;
  },

  current(s) {
    return s.over ? -1 : s.turn;
  },

  botDelay(s) {
    return s.idx === 0 ? 2700 : 1750;
  },

  play(s, p, a) {
    if (s.over || p !== s.turn || !a || typeof a.t !== 'string') return null;
    if (s.hp[p] <= 0) return null;

    const ns = copy(s);
    ns.ev += 1;
    ns.reloadNote = '';

    if (a.t === 'item') {
      const iPos = ns.items[p].indexOf(a.id);
      if (iPos < 0) return null;

      if (a.id === 'heal') {
        if (ns.hp[p] >= MAX_HP) return null;
        ns.items[p].splice(iPos, 1);
        ns.hp[p] += 1;
        ns.lastFx = { type: 'heal', actor: p, target: p, text: '회복약 투여 — 체력 +1 회복!' };
        return ns;
      }
      if (a.id === 'double') {
        if (ns.dmgMult >= 2) return null;
        ns.items[p].splice(iPos, 1);
        ns.dmgMult = 2;
        ns.lastFx = { type: 'double', actor: p, target: p, text: '과충전 ×2 장착 — 다음 실탄 데미지 2배!' };
        return ns;
      }
      if (a.id === 'peek') {
        if (ns.idx >= ns.chamber.length) return null;
        ns.items[p].splice(iPos, 1);
        ns.peek = { p, idx: ns.idx, val: ns.chamber[ns.idx] };
        ns.lastFx = { type: 'peek', actor: p, target: p, text: '돋보기로 현재 약실을 몰래 확인했어요!' };
        return ns;
      }
      if (a.id === 'eject') {
        if (ns.idx >= ns.chamber.length) return null;
        ns.items[p].splice(iPos, 1);
        const val = ns.chamber[ns.idx];
        ns.idx += 1;
        ns.peek = null;
        ns.lastFx = {
          type: 'eject',
          actor: p,
          target: p,
          val,
          text: `탄 빼기 완료 — 배출된 탄은 [${val === 1 ? '실탄' : '공포탄'}]`,
        };
        if (ns.idx >= ns.chamber.length) reloadChamber(ns);
        return ns;
      }
      return null;
    }

    if (a.t === 'shoot') {
      const target = a.target;
      if (!Number.isInteger(target) || target < 0 || target >= ns.n || ns.hp[target] <= 0) return null;
      if (ns.idx >= ns.chamber.length) reloadChamber(ns);

      const val = ns.chamber[ns.idx];
      ns.idx += 1;
      const mult = ns.dmgMult;
      ns.dmgMult = 1;
      ns.peek = null;

      const isSelf = target === p;
      if (val === 1) {
        const dealt = Math.min(ns.hp[target], mult);
        ns.hp[target] -= dealt;
        if (!isSelf) ns.dmgDealt[p] += dealt;
        const killed = ns.hp[target] <= 0;
        ns.lastFx = {
          type: isSelf ? 'self_hit' : 'hit',
          actor: p,
          target,
          val: 1,
          dmg: mult,
          killed,
          text: isSelf
            ? `자폭! 실탄 격발 (-${mult})${killed ? ' · 탈락' : ''}`
            : `빵야! 실탄 직격 (-${mult})${killed ? ' · 처치!' : ''}`,
        };
        if (checkOver(ns)) return ns;
        ns.turn = nextAlive(ns, p);
      } else {
        ns.lastFx = {
          type: isSelf ? 'self_blank' : 'blank',
          actor: p,
          target,
          val: 0,
          dmg: 0,
          killed: false,
          text: isSelf
            ? '틱… 공포탄! 용기 성공 → 추가 턴 획득!'
            : '틱… 공포탄 헛방! 차례가 넘어가요.',
        };
        if (!isSelf) ns.turn = nextAlive(ns, p);
      }

      if (!ns.over && ns.idx >= ns.chamber.length) reloadChamber(ns);
      return ns;
    }

    return null;
  },

  result(s) {
    if (!s.over) return null;
    const scores = s.hp.map((h, i) => Math.max(0, h * 100 + s.dmgDealt[i] * 25));
    return { winners: s.winner >= 0 ? [s.winner] : [], scores };
  },

  points(s, i) {
    return s.hp[i] <= 0 ? '탈락' : `HP ${s.hp[i]}/${MAX_HP}`;
  },

  bot(s, p, rng) {
    if (s.over || s.turn !== p) return null;
    const inv = s.items[p];
    const rem = s.chamber.slice(s.idx);
    const liveCnt = rem.filter((x) => x === 1).length;
    const blankCnt = rem.length - liveCnt;
    const known = s.peek && s.peek.p === p && s.peek.idx === s.idx ? s.peek.val : (liveCnt === 0 ? 0 : blankCnt === 0 ? 1 : -1);

    if (s.hp[p] < MAX_HP && inv.includes('heal')) return { t: 'item', id: 'heal' };
    if (known === -1 && inv.includes('peek') && rem.length > 1) return { t: 'item', id: 'peek' };
    const liveProb = rem.length ? liveCnt / rem.length : 0.5;
    if (s.dmgMult === 1 && inv.includes('double') && (known === 1 || liveProb >= 0.65)) return { t: 'item', id: 'double' };
    if (known === 0 && inv.includes('eject') && liveCnt > 0 && rng() < 0.35) return { t: 'item', id: 'eject' };

    if (known === 0 || (known === -1 && liveProb <= 0.38)) {
      return { t: 'shoot', target: p };
    }

    const foes = [];
    for (let i = 0; i < s.n; i++) if (i !== p && s.hp[i] > 0) foes.push(i);
    foes.sort((a, b) => s.hp[b] - s.hp[a]);
    const target = foes.length ? foes[rng() < 0.7 ? 0 : Math.floor(rng() * foes.length)] : p;
    return { t: 'shoot', target };
  },

  view(ctx) {
    ctx.theme({
      '--bg': '#07080a',
      '--check': 'rgba(255,255,255,0.015)',
      '--card': '#12141a',
      '--ink': '#f4f4f5',
      '--soft': '#9ca3af',
      '--shade': '#000000',
      '--chip': '#f59e0b',
      '--line': '#27272a',
      '--accent': '#dc2626',
      '--on': '#d97706',
    });

    // 사실적 WebAudio 사운드 엔진 (총성 노이즈 버스트 + 공포탄 드라이파이어 + 해머 코킹)
    let ac = null;
    function getAc() {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch {}
      return ac;
    }
    function synth(freqs, dur = 0.12, type = 'triangle', vol = 0.12, gap = 0.045) {
      const a = getAc(); if (!a) return;
      try {
        const t0 = a.currentTime;
        freqs.forEach((f, idx) => {
          const o = a.createOscillator(), g = a.createGain();
          o.type = type; o.frequency.value = f;
          g.gain.setValueAtTime(vol, t0 + idx * gap);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + idx * gap + dur);
          o.connect(g); g.connect(a.destination);
          o.start(t0 + idx * gap); o.stop(t0 + idx * gap + dur + 0.02);
        });
      } catch {}
    }
    function playGunshot(heavy = false) {
      const a = getAc(); if (!a) return;
      try {
        const t0 = a.currentTime;
        // 1) 화약 폭발 화이트 노이즈 버스트
        const len = Math.floor(a.sampleRate * (heavy ? 0.55 : 0.42));
        const buf = a.createBuffer(1, len, a.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, heavy ? 2.1 : 2.8);
        }
        const src = a.createBufferSource();
        src.buffer = buf;
        const flt = a.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(heavy ? 1800 : 2400, t0);
        flt.frequency.exponentialRampToValueAtTime(160, t0 + (heavy ? 0.48 : 0.35));
        const g = a.createGain();
        g.gain.setValueAtTime(heavy ? 0.48 : 0.36, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + (heavy ? 0.52 : 0.4));
        src.connect(flt); flt.connect(g); g.connect(a.destination);
        src.start(t0);
        // 2) 저음 서브베이스 충격파
        const sub = a.createOscillator(), sg = a.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(heavy ? 120 : 145, t0);
        sub.frequency.exponentialRampToValueAtTime(34, t0 + 0.28);
        sg.gain.setValueAtTime(heavy ? 0.42 : 0.3, t0);
        sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
        sub.connect(sg); sg.connect(a.destination);
        sub.start(t0); sub.stop(t0 + 0.34);
      } catch {}
    }
    function playDryClick() {
      const a = getAc(); if (!a) return;
      try {
        const t0 = a.currentTime;
        const len = Math.floor(a.sampleRate * 0.045);
        const buf = a.createBuffer(1, len, a.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
        const src = a.createBufferSource(); src.buffer = buf;
        const flt = a.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 3400; flt.Q.value = 2.5;
        const g = a.createGain(); g.gain.setValueAtTime(0.28, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.045);
        src.connect(flt); flt.connect(g); g.connect(a.destination);
        src.start(t0);
      } catch {}
    }
    function playCock() {
      synth([240, 580, 920], 0.045, 'square', 0.075, 0.055);
    }

    ctx.board.innerHTML = `<style>${CSS}</style>
      <div class="br-shell" data-root>
        <div class="br-tension" data-tension></div>
        <div class="br-flash" data-flash></div>
        <div class="br-stamp" data-stamp hidden></div>

        <!-- 좌측 메인 무대: 시네마틱 누아르 원형 쇼다운 아레나 -->
        <div class="br-stage">
          <div class="br-arena" data-arena>
            <div class="br-grain"></div>
            <div class="br-spotlight"></div>
            <div class="br-suspense" data-suspense></div>
            <div class="br-reload-ov" data-reload hidden></div>

            <!-- 상단 아레나 배지: 현재 차례 & 과충전 경고 -->
            <div class="br-arena-top">
              <div class="br-turn-badge" data-turn>READY</div>
              <div class="br-over-badge" data-overbadge hidden>OVERCHARGE ×2</div>
            </div>

            <!-- 중앙 브라스 턴테이블 링 -->
            <div class="br-turntable"></div>

            <!-- 사실적 회전 리볼버 본체 -->
            <div class="br-gun-pivot" data-gunpivot>
              <div class="br-laser" data-laser></div>
              <div class="br-gun-recoil" data-gunrecoil>
                <img class="br-gun-img" src="./assets/bang/revolver.png" alt="리볼버" draggable="false">
                <div class="br-muzzle" data-muzzle></div>
                <div class="br-smoke" data-smoke></div>
                <div class="br-casing" data-casing></div>
                <div class="br-tracer" data-tracer></div>
              </div>
            </div>

            <!-- 방사형 플레이어 좌석 -->
            <div class="br-seats" data-seats></div>

            <!-- 하단 시네마틱 자막 바 -->
            <div class="br-subtitle" data-log>탄창 장전을 준비하는 중…</div>
          </div>
        </div>

        <!-- 우측 전술 콘솔: 벅샷 스타일 CRT 현황판 + 아이템 덱 + 트리거 + 퀵채팅 -->
        <aside class="br-console">
          <!-- 1) CRT 탄창 모니터 -->
          <section class="br-crt">
            <div class="br-crt-head">
              <span class="br-crt-title" data-round>CHAMBER · R1</span>
              <span class="br-crt-prob" data-prob>LIVE 50%</span>
            </div>

            <div class="br-ammo-counts" data-mag></div>

            <div class="br-prob-bar">
              <div class="br-prob-fill" data-probfill style="width:50%"></div>
            </div>

            <div class="br-rack-label">약실 시퀀스</div>
            <div class="br-rack" data-shells></div>

            <div class="br-peek" data-peek hidden></div>
          </section>

          <!-- 2) 전술 아이템 덱 -->
          <section class="br-panel">
            <div class="br-panel-hd">
              <span>보유 아이템</span>
              <small data-itemcnt>0 / 4</small>
            </div>
            <div class="br-items" data-items></div>
          </section>

          <!-- 3) 나에게 쏘기 스위치 -->
          <button type="button" class="br-self-btn" data-self>
            <span class="br-self-main">SELF SHOT · 나에게 쏘기</span>
            <span class="br-self-sub">공포탄 적중 시 +1턴 연속 행동</span>
          </button>

          <!-- 4) 실시간 퀵채팅 · 도발 바 -->
          <section class="br-panel br-chat-panel">
            <div class="br-panel-hd"><span>도발 · 퀵채팅</span><small>언제든 전송</small></div>
            <div class="br-chat-bar" data-chatbar>
              ${QUICK_CHATS.map((c, idx) => `<button type="button" class="br-cbtn ${c.mood}" data-qchat="${idx}">${c.text}</button>`).join('')}
            </div>
          </section>
        </aside>
      </div>`;

    const elRoot = ctx.board.querySelector('[data-root]');
    const elTension = ctx.board.querySelector('[data-tension]');
    const elFlash = ctx.board.querySelector('[data-flash]');
    const elStamp = ctx.board.querySelector('[data-stamp]');
    const elRound = ctx.board.querySelector('[data-round]');
    const elMag = ctx.board.querySelector('[data-mag]');
    const elProb = ctx.board.querySelector('[data-prob]');
    const elProbFill = ctx.board.querySelector('[data-probfill]');
    const elShells = ctx.board.querySelector('[data-shells]');
    const elPeek = ctx.board.querySelector('[data-peek]');
    const elLog = ctx.board.querySelector('[data-log]');
    const elArena = ctx.board.querySelector('[data-arena]');
    const elSuspense = ctx.board.querySelector('[data-suspense]');
    const elReload = ctx.board.querySelector('[data-reload]');
    const elTurn = ctx.board.querySelector('[data-turn]');
    const elOverBadge = ctx.board.querySelector('[data-overbadge]');
    const elGunPivot = ctx.board.querySelector('[data-gunpivot]');
    const elGunRecoil = ctx.board.querySelector('[data-gunrecoil]');
    const elLaser = ctx.board.querySelector('[data-laser]');
    const elMuzzle = ctx.board.querySelector('[data-muzzle]');
    const elSmoke = ctx.board.querySelector('[data-smoke]');
    const elCasing = ctx.board.querySelector('[data-casing]');
    const elTracer = ctx.board.querySelector('[data-tracer]');
    const elSeats = ctx.board.querySelector('[data-seats]');
    const elItems = ctx.board.querySelector('[data-items]');
    const elItemCnt = ctx.board.querySelector('[data-itemcnt]');
    const btnSelf = ctx.board.querySelector('[data-self]');
    const elChatBar = ctx.board.querySelector('[data-chatbar]');

    let lastEv = -1;
    let lastMag = 0;
    let lastState = null;
    let gunAngle = -90;
    let animBusy = false;
    let lastAimQuipAt = 0;

    function seatAngleDeg(i, n) {
      const me = ctx.me >= 0 ? ctx.me : 0;
      const rel = (i - me + n) % n;
      return 90 + (360 / n) * rel;
    }

    function aimGunAt(deg, extraSpin = 0, showLaser = false) {
      const curMod = ((gunAngle % 360) + 360) % 360;
      const dstMod = ((deg % 360) + 360) % 360;
      let diff = dstMod - curMod;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      gunAngle += diff + extraSpin;
      elGunPivot.style.transform = `translate(-50%,-50%) rotate(${gunAngle}deg)`;
      elLaser.classList.toggle('on', showLaser);
    }

    function showBubble(seatIdx, text, mood = 'plead') {
      const seat = elSeats.querySelector(`[data-seat="${seatIdx}"]`);
      if (!seat) return;
      seat.querySelectorAll('.br-bubble').forEach((old) => old.remove());
      const b = document.createElement('div');
      b.className = `br-bubble ${mood}`;
      b.textContent = text;
      seat.appendChild(b);
      ctx.later(2300, () => b.remove());
    }

    function flashScreen(theme) {
      elFlash.className = `br-flash ${theme}`;
      void elFlash.offsetWidth;
      elFlash.classList.add('on');
      ctx.later(460, () => elFlash.classList.remove('on'));
    }

    function popStamp(title, sub, theme) {
      elStamp.className = `br-stamp ${theme}`;
      elStamp.innerHTML = `<strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}`;
      elStamp.hidden = false;
      ctx.later(1250, () => { elStamp.hidden = true; });
    }

    function popSeatFloat(seatIdx, text, cls) {
      const seat = elSeats.querySelector(`[data-seat="${seatIdx}"]`);
      if (!seat) return;
      const fl = document.createElement('span');
      fl.className = `br-sfloat ${cls}`;
      fl.textContent = text;
      seat.appendChild(fl);
      ctx.later(1000, () => fl.remove());
    }

    function shakeArena() {
      elArena.classList.remove('shake');
      void elArena.offsetWidth;
      elArena.classList.add('shake');
      ctx.later(450, () => elArena.classList.remove('shake'));
    }

    // 벅샷 룰렛 스타일 실탄·공포탄 장전 트레이 + 실린더 고속 셔플 모션
    function playReloadSequence(magRound, liveCnt, blankCnt, turnSeat, totalPlayers) {
      const shells = [...Array(liveCnt).fill(1), ...Array(blankCnt).fill(0)];
      const total = shells.length;
      const radius = 37;
      animBusy = true;

      elReload.innerHTML = `
        <div class="br-rl-card">
          <div class="br-rl-eyebrow">CHAMBER RELOAD · ROUND ${magRound}</div>
          <div class="br-rl-tray">
            ${shells.map((v, k) => `<div class="br-tray-sh ${v === 1 ? 'live' : 'blank'}" data-tsh="${k}"><i></i></div>`).join('')}
          </div>
          <div class="br-rl-counts">
            <span class="live">실탄 ${liveCnt}발</span>
            <span class="sep">/</span>
            <span class="blank">공포탄 ${blankCnt}발</span>
          </div>
          <div class="br-cyl" data-cyl>
            <div class="br-cyl-core"></div>
            ${shells.map((_, k) => {
              const ang = (-90 + (360 / total) * k) * (Math.PI / 180);
              const x = 50 + Math.cos(ang) * radius;
              const y = 50 + Math.sin(ang) * radius;
              return `<div class="br-cyl-slot" data-cslot="${k}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%"></div>`;
            }).join('')}
          </div>
          <div class="br-rl-status" data-rlst>탄환을 실린더에 장전 중…</div>
        </div>`;
      elReload.hidden = false;
      elReload.classList.remove('out');

      const cyl = elReload.querySelector('[data-cyl]');
      const stEl = elReload.querySelector('[data-rlst]');

      shells.forEach((v, k) => {
        ctx.later(160 + k * 140, () => {
          const tsh = elReload.querySelector(`[data-tsh="${k}"]`);
          if (tsh) tsh.classList.add('used');
          const slot = elReload.querySelector(`[data-cslot="${k}"]`);
          if (!slot) return;
          slot.classList.add('loaded', v === 1 ? 'live' : 'blank');
          slot.innerHTML = `<span class="br-bullet-cap"></span>`;
          synth(v === 1 ? [640 + k * 35, 940] : [480 + k * 25, 720], 0.055, 'triangle', 0.1, 0.024);
        });
      });

      const spinAt = 260 + total * 140;
      ctx.later(spinAt, () => {
        if (stEl) stEl.textContent = '실린더 고속 회전 셔플 중…';
        elReload.querySelectorAll('.br-cyl-slot').forEach((sl) => sl.classList.add('hidden-order'));
        if (cyl) cyl.classList.add('spinning');
        synth([260, 320, 390, 460, 540, 620, 210], 0.045, 'square', 0.085, 0.062);
      });

      ctx.later(spinAt + 640, () => {
        if (stEl) stEl.textContent = '장전 완료 — 방아쇠를 당기세요';
        playCock();
        aimGunAt(seatAngleDeg(turnSeat, totalPlayers), 360, false);
      });

      ctx.later(spinAt + 980, () => {
        elReload.classList.add('out');
        ctx.later(220, () => {
          elReload.hidden = true;
          animBusy = false;
        });
      });
    }

    function playShotSequence(s, fx) {
      const dstAngle = seatAngleDeg(fx.target, s.n);
      const isLive = fx.val === 1;
      animBusy = true;

      // 1단계: 360도 스핀 + 해머 코킹 + 스포트라이트 암전 + 타겟 락온
      aimGunAt(dstAngle, 360, true);
      elSuspense.classList.add('on');
      playCock();
      const tSeat = elSeats.querySelector(`[data-seat="${fx.target}"]`);
      if (tSeat) tSeat.classList.add('locked');

      // 2단계: 정적 후 격발!
      ctx.later(520, () => {
        elLaser.classList.remove('on');
        elSuspense.classList.remove('on');
        if (tSeat) tSeat.classList.remove('locked');
        elGunRecoil.classList.remove('kick');
        void elGunRecoil.offsetWidth;
        elGunRecoil.classList.add('kick');

        if (isLive) {
          elMuzzle.className = 'br-muzzle live on';
          elSmoke.className = 'br-smoke live on';
          elCasing.className = 'br-casing on';
          elTracer.className = 'br-tracer live on';
          shakeArena();
          flashScreen('red');
          if (tSeat) { tSeat.classList.add('hit-shake'); ctx.later(450, () => tSeat.classList.remove('hit-shake')); }
          popSeatFloat(fx.target, `-${fx.dmg} HP`, 'dmg');
          popStamp(`BANG!! -${fx.dmg}`, `${ctx.names[fx.target]}${fx.killed ? ' ELIMINATED' : ' 직격!'}`, 'red');
          playGunshot(fx.dmg >= 2);
          if (ctx.isBot(fx.actor) && fx.actor !== fx.target) {
            const q = BOT_QUIPS.hit[s.ev % BOT_QUIPS.hit.length];
            ctx.later(250, () => showBubble(fx.actor, q, 'hype'));
          }
        } else {
          elMuzzle.className = 'br-muzzle blank on';
          elSmoke.className = 'br-smoke blank on';
          popSeatFloat(fx.target, fx.type === 'self_blank' ? '+1 TURN' : 'BLANK', 'safe');
          playDryClick();
          if (fx.type === 'self_blank') {
            flashScreen('blue');
            popStamp('CLICK · 공포탄', `${ctx.names[fx.actor]} 한 번 더!!`, 'blue');
            ctx.sound('good');
          }
          if (ctx.isBot(fx.target)) {
            const q = BOT_QUIPS.blank[s.ev % BOT_QUIPS.blank.length];
            ctx.later(220, () => showBubble(fx.target, q, 'taunt'));
          }
        }
        ctx.later(480, () => {
          elMuzzle.className = 'br-muzzle';
          elSmoke.className = 'br-smoke';
          elCasing.className = 'br-casing';
          elTracer.className = 'br-tracer';
          elGunRecoil.classList.remove('kick');
          animBusy = false;
        });
      });
    }

    elChatBar.querySelectorAll('[data-qchat]').forEach((b) => {
      b.onclick = () => {
        const c = QUICK_CHATS[+b.dataset.qchat];
        if (!c || ctx.me < 0) return;
        showBubble(ctx.me, c.text, c.mood);
        synth(c.mood === 'taunt' ? [480, 620] : c.mood === 'plead' ? [360, 290] : [540, 720], 0.07, 'triangle', 0.09, 0.035);
        ctx.peek({ type: 'chat', text: c.text, mood: c.mood }, 100);
        elLog.textContent = `${ctx.names[ctx.me]}: "${c.text}"`;
      };
    });

    btnSelf.onmouseenter = () => {
      if (!btnSelf.disabled && !animBusy) {
        aimGunAt(90, 0, true);
        ctx.peek({ type: 'aim', target: ctx.me }, 120);
      }
    };
    btnSelf.onmouseleave = () => { if (!animBusy) elLaser.classList.remove('on'); };
    btnSelf.onclick = () => {
      if (ctx.me < 0) return;
      ctx.sound('tap');
      ctx.send({ t: 'shoot', target: ctx.me });
    };

    return {
      peek(p, data) {
        if (!data || !lastState) return;
        if (data.type === 'chat' && data.text) {
          showBubble(p, String(data.text).slice(0, 24), data.mood || 'plead');
          elLog.textContent = `${ctx.names[p]}: "${String(data.text).slice(0, 24)}"`;
        } else if (data.type === 'aim' && !animBusy && Number.isInteger(data.target) && p === lastState.turn) {
          aimGunAt(seatAngleDeg(data.target, lastState.n), 0, true);
        }
      },
      draw(s) {
        lastState = s;
        const myTurn = !s.over && s.turn === ctx.me;
        const rem = s.chamber.slice(s.idx);
        const liveCnt = rem.filter((x) => x === 1).length;
        const blankCnt = rem.length - liveCnt;
        const livePct = rem.length ? Math.round((liveCnt / rem.length) * 100) : 0;
        const myLowHp = ctx.me >= 0 && s.hp[ctx.me] === 1;
        const highTension = !s.over && (livePct >= 60 || s.dmgMult >= 2 || myLowHp);

        elRoot.classList.toggle('overcharged', s.dmgMult >= 2);
        elTension.classList.toggle('on', highTension);
        elOverBadge.hidden = s.dmgMult < 2;

        elRound.textContent = `CHAMBER · R${s.magRound}`;
        elProb.className = `br-crt-prob ${livePct >= 60 ? 'hot' : livePct <= 35 ? 'cool' : ''}`;
        elProb.textContent = `실탄 ${livePct}%`;
        elProbFill.style.width = `${livePct}%`;
        elProbFill.className = `br-prob-fill ${livePct >= 60 ? 'hot' : livePct <= 35 ? 'cool' : ''}`;

        // 3D 브라스 탄환 카운터
        elMag.innerHTML = `
          <div class="br-ammo-box live">
            <span class="br-mini-sh live"><i></i></span>
            <div><small>LIVE 실탄</small><b>${liveCnt}</b></div>
          </div>
          <div class="br-ammo-box blank">
            <span class="br-mini-sh blank"><i></i></span>
            <div><small>BLANK 공포탄</small><b>${blankCnt}</b></div>
          </div>`;

        elTurn.className = `br-turn-badge ${myTurn ? 'mine' : ''}`;
        elTurn.textContent = s.over
          ? `WINNER · ${ctx.names[s.winner]}`
          : myTurn ? 'YOUR TURN · 대상을 조준하세요' : `TURN · ${ctx.names[s.turn]}`;

        // 약실 시퀀스 랙
        elShells.innerHTML = s.chamber.map((v, idx) => {
          if (idx < s.idx) {
            return `<div class="br-rack-slot spent ${v === 1 ? 'live' : 'blank'}" title="${v === 1 ? '실탄(사용됨)' : '공포탄(사용됨)'}"><span class="br-rack-sh"><i></i></span></div>`;
          }
          const isCur = idx === s.idx;
          const showPeek = isCur && s.peek && s.peek.p === ctx.me && s.peek.idx === s.idx;
          const cls = showPeek ? (v === 1 ? 'live' : 'blank') : 'unk';
          return `<div class="br-rack-slot ${isCur ? 'cur' : ''} ${cls}"><span class="br-rack-sh"><i></i></span></div>`;
        }).join('');

        if (s.peek && s.peek.p === ctx.me && s.peek.idx === s.idx) {
          elPeek.hidden = false;
          elPeek.className = `br-peek ${s.peek.val === 1 ? 'live' : 'blank'}`;
          elPeek.textContent = s.peek.val === 1
            ? '[돋보기 확인] 현재 탄: LIVE 실탄 — 라이벌을 저격하세요!'
            : '[돋보기 확인] 현재 탄: BLANK 공포탄 — 나에게 쏘면 +1턴!';
        } else {
          elPeek.hidden = true;
        }

        // 원형 쇼다운 테이블 좌석 배치
        elSeats.innerHTML = s.hp.map((h, i) => {
          const isMe = i === ctx.me;
          const dead = h <= 0;
          const isTurn = !s.over && i === s.turn;
          const canShootFoe = myTurn && !isMe && !dead;
          const av = SEAT_AVATARS[i % SEAT_AVATARS.length];
          const deg = seatAngleDeg(i, s.n);
          const rad = (deg * Math.PI) / 180;
          const rx = s.n <= 3 ? 35 : 37;
          const ry = 35;
          const left = 50 + Math.cos(rad) * rx;
          const top = 50 + Math.sin(rad) * ry;
          const hpCells = Array.from({ length: MAX_HP }, (_, k) => `<i class="br-cell ${k < h ? (h === 1 ? 'low' : 'on') : ''}"></i>`).join('');
          const invTags = s.items[i].map((id) => `<span class="br-minv" title="${itemOf(id).name}">${itemSvg(id)}</span>`).join('');
          return `<button type="button" class="br-seat ${isMe ? 'me' : ''} ${isTurn ? 'on' : ''} ${dead ? 'dead' : ''} ${canShootFoe ? 'aim' : ''}"
            style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;--sc:${av.col}" data-seat="${i}" data-deg="${deg}" ${!canShootFoe ? 'disabled' : ''}>
            <div class="br-av">
              <img src="${av.img}" alt="" draggable="false">
              ${dead ? '<span class="br-dead-stamp">OUT</span>' : ''}
              ${canShootFoe ? crosshairSvg() : ''}
            </div>
            <div class="br-sinfo">
              <div class="br-sname"><b>${esc(ctx.names[i])}</b>${isMe ? '<span class="br-me-tag">ME</span>' : ''}</div>
              <div class="br-hp-bar">${hpCells}</div>
              <div class="br-sinv">${invTags || '<span class="br-sinv-empty">NO ITEM</span>'}</div>
            </div>
          </button>`;
        }).join('');

        elSeats.querySelectorAll('[data-seat]').forEach((b) => {
          if (b.disabled) return;
          const idx = +b.dataset.seat;
          b.onmouseenter = () => {
            if (!animBusy) {
              aimGunAt(+b.dataset.deg, 0, true);
              ctx.peek({ type: 'aim', target: idx }, 120);
              const now = Date.now();
              if (ctx.isBot(idx) && now - lastAimQuipAt > 2600) {
                lastAimQuipAt = now;
                showBubble(idx, BOT_QUIPS.aimed[(idx + s.ev) % BOT_QUIPS.aimed.length], 'plead');
              }
            }
          };
          b.onmouseleave = () => { if (!animBusy) elLaser.classList.remove('on'); };
          b.onclick = () => {
            ctx.sound('tap');
            ctx.send({ t: 'shoot', target: idx });
          };
        });

        // 이벤트 애니메이션 재생
        if (s.ev !== lastEv) {
          lastEv = s.ev;
          const fx = s.lastFx;
          if (fx && ['hit', 'self_hit', 'blank', 'self_blank'].includes(fx.type)) {
            playShotSequence(s, fx);
          } else if (fx) {
            if (fx.type === 'double') {
              flashScreen('gold');
              popStamp('OVERCHARGE ×2', '이번 실탄 데미지 2배!', 'gold');
              popSeatFloat(fx.actor, '×2 DMG', 'safe');
              ctx.sound('good'); synth([440, 660, 880], 0.14, 'triangle', 0.14);
            } else if (fx.type === 'heal') {
              popSeatFloat(fx.actor, '+1 HP', 'safe');
              ctx.sound('good'); synth([523, 784], 0.12, 'sine', 0.13);
            } else if (fx.type === 'eject') {
              aimGunAt(gunAngle, 360, false);
              elCasing.className = 'br-casing on';
              ctx.later(460, () => { elCasing.className = 'br-casing'; });
              popSeatFloat(fx.actor, fx.val === 1 ? '실탄 배출' : '공포탄 배출', 'safe');
              playCock();
            } else if (fx.type === 'peek') {
              popSeatFloat(fx.actor, '약실 확인', 'safe');
              synth([720, 960], 0.08, 'sine', 0.09, 0.04);
            }
          }
          if (s.magRound !== lastMag && !s.over) {
            lastMag = s.magRound;
            const fullLive = s.chamber.filter((x) => x === 1).length;
            const fullBlank = s.chamber.length - fullLive;
            const hadShot = !!(fx && ['hit', 'self_hit', 'blank', 'self_blank'].includes(fx.type));
            ctx.later(hadShot ? 1020 : 60, () => {
              playReloadSequence(s.magRound, fullLive, fullBlank, s.turn, s.n);
            });
          }
        }

        const fxTxt = s.lastFx ? `${ctx.names[s.lastFx.actor]} — ${s.lastFx.text}` : '';
        elLog.textContent = s.reloadNote ? `${fxTxt ? fxTxt + '  |  ' : ''}${s.reloadNote}` : (fxTxt || '테이블 위 상대를 클릭해 조준·격발하세요.');

        // 내 전술 아이템 덱
        const myItems = ctx.me >= 0 ? s.items[ctx.me] : [];
        elItemCnt.textContent = `${myItems.length} / ${MAX_ITEMS}`;
        if (!myItems.length) {
          elItems.innerHTML = '<div class="br-noitem">보유 아이템 없음 · 다음 탄창 장전 시 +2 지급</div>';
        } else {
          elItems.innerHTML = myItems.map((id) => {
            const it = itemOf(id);
            const unusable = !myTurn || (id === 'heal' && s.hp[ctx.me] >= MAX_HP) || (id === 'double' && s.dmgMult >= 2);
            return `<button type="button" class="br-ibtn ${id}" data-use="${id}" title="${it.desc}" ${unusable ? 'disabled' : ''}>
              <span class="br-iic">${itemSvg(id)}</span>
              <span class="br-itxt"><b>${it.name}</b><small>${it.short}</small></span>
            </button>`;
          }).join('');
          elItems.querySelectorAll('[data-use]').forEach((b) => {
            b.onclick = () => {
              ctx.sound('tap');
              ctx.send({ t: 'item', id: b.dataset.use });
            };
          });
        }

        btnSelf.disabled = !myTurn;
      },
    };
  },
};

const CSS = `
.br-shell{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:12px;padding:10px;border-radius:16px;
  background:radial-gradient(circle at 35% 45%,#151821 0%,#07080a 85%);
  border:1.5px solid #27272a;color:#f4f4f5;overflow:hidden;position:relative;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;transition:border-color .2s,box-shadow .2s}
.br-shell.overcharged{border-color:#f59e0b;box-shadow:inset 0 0 42px rgba(245,158,11,.35)}

.br-tension{position:absolute;inset:0;pointer-events:none;z-index:20;opacity:0;transition:opacity .35s;
  box-shadow:inset 0 0 85px 24px rgba(185,28,28,.75)}
.br-tension.on{opacity:1;animation:brPulse 1.15s ease-in-out infinite}
@keyframes brPulse{0%,100%{opacity:.28}18%{opacity:.92}34%{opacity:.42}50%{opacity:.82}}

.br-flash{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:24;transition:opacity .42s ease-out}
.br-flash.red{background:radial-gradient(circle,rgba(239,68,68,.75),rgba(127,29,29,.35))}
.br-flash.blue{background:radial-gradient(circle,rgba(59,130,246,.58),rgba(30,58,138,.25))}
.br-flash.gold{background:radial-gradient(circle,rgba(250,204,21,.58),rgba(180,83,9,.22))}
.br-flash.on{opacity:1;transition:none}

.br-stamp{position:absolute;top:44%;left:38%;transform:translate(-50%,-50%);z-index:28;pointer-events:none;
  padding:12px 26px;border-radius:10px;text-align:center;border:2px solid rgba(255,255,255,.85);
  box-shadow:0 18px 44px rgba(0,0,0,.88);letter-spacing:1px;animation:brStamp .24s cubic-bezier(.2,1.5,.4,1)}
.br-stamp.red{background:linear-gradient(135deg,#7f1d1d,#dc2626);color:#fff}
.br-stamp.blue{background:linear-gradient(135deg,#1e3a8a,#2563eb);color:#fff}
.br-stamp.gold{background:linear-gradient(135deg,#b45309,#f59e0b);color:#09090b}
.br-stamp strong{display:block;font-size:24px;font-weight:900}
.br-stamp span{display:block;font-size:12px;font-weight:800;margin-top:2px;opacity:.95}
@keyframes brStamp{from{opacity:0;transform:translate(-50%,-50%) scale(.45)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}

/* 좌측 시네마틱 테이블 무대 */
.br-stage{min-width:0;min-height:0;display:flex}
.br-arena{position:relative;flex:1;min-height:360px;border-radius:14px;overflow:hidden;
  background:radial-gradient(circle at 50% 50%,rgba(0,0,0,.05) 0%,rgba(0,0,0,.62) 100%),
             url('./assets/bang/table_bg.jpg') center/cover no-repeat,
             radial-gradient(circle at 50% 50%,#14532d 0%,#064e3b 50%,#09090b 100%);
  border:3px solid #451a03;box-shadow:inset 0 0 0 1px rgba(245,158,11,.35),inset 0 0 70px rgba(0,0,0,.8)}
.br-arena.shake{animation:brShake .4s ease-out}
@keyframes brShake{0%,100%{transform:translate(0,0)}20%{transform:translate(-10px,-3px)}40%{transform:translate(10px,3px)}60%{transform:translate(-6px,2px)}80%{transform:translate(6px,-2px)}}

.br-grain{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:.08;
  background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.15) 0 1px,transparent 1px 3px)}
.br-spotlight{position:absolute;inset:0;pointer-events:none;z-index:3;
  background:radial-gradient(circle at 50% 48%,rgba(254,240,138,.09) 0%,transparent 48%,rgba(0,0,0,.55) 100%)}
.br-suspense{position:absolute;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .25s;
  background:radial-gradient(circle at 50% 50%,transparent 20%,rgba(0,0,0,.78) 82%)}
.br-suspense.on{opacity:1}

.br-arena-top{position:absolute;top:12px;left:14px;right:14px;z-index:12;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
.br-turn-badge{padding:5px 14px;border-radius:6px;background:rgba(9,9,11,.85);border:1px solid #3f3f46;
  color:#d4d4d8;font-size:12px;font-weight:800;letter-spacing:.6px;backdrop-filter:blur(4px)}
.br-turn-badge.mine{background:linear-gradient(90deg,rgba(180,83,9,.92),rgba(220,38,38,.92));border-color:#fde047;color:#fff;
  box-shadow:0 0 18px rgba(220,38,38,.65)}
.br-over-badge{padding:5px 12px;border-radius:6px;background:#f59e0b;color:#09090b;font-size:11.5px;font-weight:900;letter-spacing:.8px;
  box-shadow:0 0 16px rgba(245,158,11,.8);animation:brBlink .7s ease-in-out infinite alternate}
@keyframes brBlink{from{opacity:.75}to{opacity:1}}

/* 중앙 브라스 턴테이블 */
.br-turntable{position:absolute;left:50%;top:50%;width:min(44%,250px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  border:2px solid rgba(245,158,11,.32);box-shadow:inset 0 0 32px rgba(0,0,0,.65),0 0 0 12px rgba(0,0,0,.18);
  background:radial-gradient(circle,rgba(245,158,11,.08) 0%,rgba(0,0,0,.38) 72%);pointer-events:none;z-index:4}

/* 대형 실사 회전 리볼버 */
.br-gun-pivot{position:absolute;left:50%;top:50%;width:214px;height:110px;transform:translate(-50%,-50%) rotate(-90deg);
  transition:transform .38s cubic-bezier(.22,1.15,.36,1);pointer-events:none;z-index:9}
.br-gun-recoil{position:relative;width:100%;height:100%}
.br-gun-recoil.kick{animation:brKick .28s ease-out}
@keyframes brKick{0%{transform:translateX(0)}26%{transform:translateX(-28px) rotate(-14deg)}100%{transform:translateX(0)}}
.br-gun-img{width:100%;height:100%;display:block;object-fit:contain;filter:drop-shadow(0 16px 14px rgba(0,0,0,.92)) contrast(1.1)}

.br-laser{position:absolute;left:206px;top:13.5px;width:0;height:2.5px;border-radius:99px;opacity:0;
  background:linear-gradient(90deg,#ff2222,rgba(239,68,68,.12));box-shadow:0 0 12px #ef4444,0 0 4px #fff;transition:width .16s,opacity .16s}
.br-laser.on{width:210px;opacity:.96}

.br-muzzle{position:absolute;left:188px;top:-14px;width:54px;height:54px;border-radius:50%;opacity:0;pointer-events:none}
.br-muzzle.live.on{opacity:1;background:radial-gradient(circle,#fff 0%,#fef08a 32%,#f97316 64%,transparent 100%);animation:brMuz .28s ease-out}
.br-muzzle.blank.on{opacity:1;background:radial-gradient(circle,#e0f2fe 0%,#60a5fa 55%,transparent 100%);animation:brMuz .26s ease-out}
@keyframes brMuz{0%{transform:scale(.35)}45%{transform:scale(1.65)}100%{transform:scale(.2);opacity:0}}

.br-smoke{position:absolute;left:204px;top:-8px;width:44px;height:44px;border-radius:50%;opacity:0;pointer-events:none}
.br-smoke.on{opacity:1;background:radial-gradient(circle,rgba(226,232,240,.82),rgba(148,163,184,.28) 55%,transparent 100%);animation:brSmoke .5s ease-out forwards}
@keyframes brSmoke{0%{transform:translate(0,0) scale(.5);opacity:.9}100%{transform:translate(48px,-22px) scale(2.3);opacity:0}}

.br-casing{position:absolute;left:88px;top:18px;width:16px;height:7px;border-radius:2px;opacity:0;pointer-events:none;
  background:linear-gradient(90deg,#fef08a,#d97706);border:1px solid #78350f}
.br-casing.on{opacity:1;animation:brCase .48s ease-out forwards}
@keyframes brCase{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(-34px,-54px) rotate(440deg);opacity:0}}

.br-tracer{position:absolute;left:208px;top:11px;width:0;height:6px;border-radius:99px;opacity:0}
.br-tracer.live.on{opacity:1;background:linear-gradient(90deg,#fff,#fde047,#ef4444);box-shadow:0 0 14px #fde047;animation:brTrace .22s ease-out}
@keyframes brTrace{0%{width:14px;transform:translateX(0)}100%{width:185px;transform:translateX(44px);opacity:0}}

/* 누아르 플레이어 도시에 카드 */
.br-seats{position:absolute;inset:0;z-index:10}
.br-seat{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:9px;padding:7px 11px 7px 7px;border-radius:10px;
  background:linear-gradient(160deg,rgba(20,23,31,.94),rgba(9,10,14,.96));border:1.5px solid #3f3f46;color:#f4f4f5;cursor:default;
  min-width:144px;max-width:176px;box-shadow:0 8px 22px rgba(0,0,0,.72);transition:transform .16s,box-shadow .16s,border-color .16s}
.br-seat.me{border-color:#60a5fa;background:linear-gradient(160deg,rgba(15,32,58,.95),rgba(9,12,20,.96))}
.br-seat.on{border-color:#f59e0b;box-shadow:0 0 22px 2px rgba(245,158,11,.55),0 8px 22px rgba(0,0,0,.75)}
.br-seat.dead{opacity:.42;filter:grayscale(1)}
.br-seat.aim{cursor:pointer;border-color:#dc2626}
.br-seat.aim:hover{transform:translate(-50%,-50%) scale(1.08);border-color:#fde047;box-shadow:0 0 28px rgba(220,38,38,.85);z-index:14}
.br-seat.locked{transform:translate(-50%,-50%) scale(1.12);border-color:#fff;box-shadow:0 0 32px 6px rgba(220,38,38,.95);z-index:15}
.br-seat.hit-shake{animation:brSeatHit .42s ease-out}
@keyframes brSeatHit{0%,100%{transform:translate(-50%,-50%)}25%{transform:translate(calc(-50% - 10px),calc(-50% - 4px))}55%{transform:translate(calc(-50% + 10px),calc(-50% + 4px))}}

.br-av{position:relative;width:50px;height:50px;border-radius:8px;background:#09090b;flex:none;border:2px solid var(--sc);overflow:hidden;box-shadow:inset 0 0 8px rgba(0,0,0,.8)}
.br-av img{width:100%;height:100%;object-fit:cover;display:block}
.br-dead-stamp{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.62);
  color:#ef4444;font-size:13px;font-weight:900;letter-spacing:1.5px;transform:rotate(-16deg);text-shadow:0 0 6px #000}
.br-xhair{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);opacity:0;transition:opacity .15s;pointer-events:none}
.br-seat.aim:hover .br-xhair,.br-seat.locked .br-xhair{opacity:1;animation:brSpinSlow 3s linear infinite}
@keyframes brSpinSlow{to{transform:rotate(360deg)}}

.br-sinfo{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;text-align:left}
.br-sname{display:flex;align-items:center;gap:4px}
.br-sname b{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.br-me-tag{font-size:9px;font-weight:900;padding:1px 4px;border-radius:3px;background:#2563eb;color:#fff;flex:none}
.br-hp-bar{display:flex;gap:4px}
.br-cell{flex:1;height:7px;border-radius:2px;background:#1f2937;border:1px solid #374151}
.br-cell.on{background:linear-gradient(180deg,#4ade80,#16a34a);border-color:#86efac;box-shadow:0 0 8px rgba(34,197,94,.65)}
.br-cell.low{background:linear-gradient(180deg,#f87171,#dc2626);border-color:#fecaca;box-shadow:0 0 8px rgba(239,68,68,.85)}
.br-sinv{display:flex;gap:3px;align-items:center;min-height:15px}
.br-minv{width:15px;height:15px;border-radius:3px;background:#27272a;border:1px solid #52525b;color:#fbbf24;display:grid;place-items:center;padding:2px}
.br-minv svg{width:100%;height:100%}
.br-sinv-empty{font-size:9.5px;color:#52525b;letter-spacing:.4px}

.br-subtitle{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:12;max-width:88%;
  padding:5px 14px;border-radius:6px;background:rgba(7,8,10,.84);border:1px solid rgba(255,255,255,.12);
  color:#e4e4e7;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;backdrop-filter:blur(4px)}

.br-bubble{position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%);white-space:nowrap;
  padding:5px 11px;border-radius:8px;font-size:12px;font-weight:900;z-index:26;pointer-events:none;
  box-shadow:0 8px 20px rgba(0,0,0,.78);border:1.5px solid #fff;animation:brBub .2s cubic-bezier(.2,1.5,.4,1)}
.br-bubble::after{content:'';position:absolute;top:100%;left:50%;margin-left:-5px;border:5px solid transparent;border-top-color:#fff}
.br-bubble.plead{background:#1d4ed8;color:#fff}
.br-bubble.hype{background:#dc2626;color:#fef08a}
.br-bubble.taunt{background:#f59e0b;color:#09090b}
@keyframes brBub{from{opacity:0;transform:translate(-50%,6px) scale(.65)}to{opacity:1;transform:translate(-50%,0) scale(1)}}

.br-sfloat{position:absolute;top:-18px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:2px 9px;border-radius:4px;
  font-size:12px;font-weight:900;border:1.5px solid #fff;pointer-events:none;z-index:22;animation:brFl .95s ease-out forwards}
.br-sfloat.dmg{background:#dc2626;color:#fef08a}
.br-sfloat.safe{background:#2563eb;color:#fff}
@keyframes brFl{0%{opacity:0;transform:translate(-50%,6px) scale(.7)}20%{opacity:1;transform:translate(-50%,-4px) scale(1.1)}100%{opacity:0;transform:translate(-50%,-32px)}}

/* 벅샷 스타일 탄창 장전 트레이 + 실린더 오버레이 */
.br-reload-ov{position:absolute;inset:0;z-index:25;display:grid;place-items:center;
  background:rgba(5,7,11,.86);backdrop-filter:blur(4px);transition:opacity .22s}
.br-reload-ov.out{opacity:0;pointer-events:none}
.br-rl-card{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 28px;border-radius:14px;
  background:linear-gradient(160deg,#16181f,#090a0d);border:1.5px solid #f59e0b;box-shadow:0 20px 50px rgba(0,0,0,.9);
  animation:brRlIn .22s cubic-bezier(.2,1.4,.4,1)}
@keyframes brRlIn{from{opacity:0;transform:scale(.84)}to{opacity:1;transform:scale(1)}}
.br-rl-eyebrow{font-size:12px;font-weight:900;color:#fbbf24;letter-spacing:1.6px}
.br-rl-tray{display:flex;gap:8px;padding:8px 14px;border-radius:8px;background:#09090b;border:1px solid #27272a}
.br-tray-sh{width:16px;height:38px;border-radius:3px 3px 2px 2px;position:relative;transition:transform .18s,opacity .18s;
  box-shadow:inset 2px 0 4px rgba(255,255,255,.35),inset -2px 0 4px rgba(0,0,0,.5)}
.br-tray-sh.live{background:linear-gradient(180deg,#ef4444 0%,#991b1b 70%,#d97706 70%,#92400e 100%)}
.br-tray-sh.blank{background:linear-gradient(180deg,#3b82f6 0%,#1e3a8a 70%,#cbd5e1 70%,#64748b 100%)}
.br-tray-sh.used{opacity:.18;transform:translateY(8px) scale(.85)}
.br-rl-counts{display:flex;gap:8px;font-size:13px;font-weight:900}
.br-rl-counts .live{color:#f87171}
.br-rl-counts .blank{color:#60a5fa}
.br-rl-counts .sep{color:#52525b}
.br-cyl{position:relative;width:132px;height:132px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#64748b 0%,#334155 45%,#0f172a 100%);
  border:4px solid #94a3b8;box-shadow:inset 0 0 18px rgba(0,0,0,.92),0 10px 24px rgba(0,0,0,.8)}
.br-cyl.spinning{animation:brCylSpin .62s cubic-bezier(.2,.85,.3,1) forwards}
@keyframes brCylSpin{from{transform:rotate(0deg)}to{transform:rotate(720deg)}}
.br-cyl-core{position:absolute;left:50%;top:50%;width:24px;height:24px;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(circle,#cbd5e1,#1e293b);border:2px solid #09090b}
.br-cyl-slot{position:absolute;width:28px;height:28px;transform:translate(-50%,-50%);border-radius:50%;
  background:#09090b;border:2px solid #475569;box-shadow:inset 0 3px 6px #000;display:grid;place-items:center}
.br-cyl-slot.loaded{animation:brShellDrop .2s cubic-bezier(.2,1.5,.4,1)}
@keyframes brShellDrop{0%{transform:translate(-50%,-50%) scale(1.9);opacity:.2}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
.br-cyl-slot.live .br-bullet-cap{width:20px;height:20px;border-radius:50%;
  background:radial-gradient(circle at 35% 35%,#fecaca,#dc2626 55%,#7f1d1d 100%);border:2.5px solid #f59e0b;box-shadow:0 0 8px rgba(239,68,68,.85)}
.br-cyl-slot.blank .br-bullet-cap{width:20px;height:20px;border-radius:50%;
  background:radial-gradient(circle at 35% 35%,#dbeafe,#2563eb 55%,#1e3a8a 100%);border:2.5px solid #93c5fd;box-shadow:0 0 8px rgba(59,130,246,.85)}
.br-cyl-slot.hidden-order .br-bullet-cap{background:radial-gradient(circle at 35% 35%,#fde68a,#b45309 65%,#451a03 100%);border-color:#fef08a;box-shadow:none}
.br-rl-status{font-size:12px;font-weight:800;color:#d4d4d8}

/* 우측 전술 콘솔 */
.br-console{display:flex;flex-direction:column;gap:9px;min-height:0;overflow-y:auto}

/* CRT 탄창 모니터 */
.br-crt{padding:11px 12px;border-radius:12px;position:relative;overflow:hidden;
  background:linear-gradient(180deg,#0c1210,#070b09);border:1.5px solid #26352e;
  box-shadow:inset 0 0 24px rgba(16,185,129,.08)}
.br-crt::after{content:'';position:absolute;inset:0;pointer-events:none;opacity:.14;
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 1px,transparent 1px 3px)}
.br-crt-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.br-crt-title{font-size:11px;font-weight:900;letter-spacing:1.2px;color:#86efac;font-family:ui-monospace,Consolas,monospace}
.br-crt-prob{font-size:11px;font-weight:900;padding:2px 8px;border-radius:4px;background:#1f2937;color:#e4e4e7;font-family:ui-monospace,Consolas,monospace}
.br-crt-prob.hot{background:#7f1d1d;color:#fecaca}
.br-crt-prob.cool{background:#1e3a8a;color:#bfdbfe}

.br-ammo-counts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
.br-ammo-box{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid #27272a}
.br-ammo-box.live{border-color:rgba(239,68,68,.35)}
.br-ammo-box.blank{border-color:rgba(59,130,246,.35)}
.br-ammo-box small{display:block;font-size:9.5px;color:#9ca3af;font-weight:700}
.br-ammo-box b{display:block;font-size:20px;line-height:1.1;font-weight:900}
.br-ammo-box.live b{color:#f87171}
.br-ammo-box.blank b{color:#60a5fa}
.br-mini-sh{width:13px;height:28px;border-radius:3px 3px 2px 2px;flex:none;box-shadow:inset 2px 0 3px rgba(255,255,255,.35)}
.br-mini-sh.live{background:linear-gradient(180deg,#ef4444 0%,#991b1b 70%,#d97706 70%,#92400e 100%)}
.br-mini-sh.blank{background:linear-gradient(180deg,#3b82f6 0%,#1e3a8a 70%,#cbd5e1 70%,#64748b 100%)}

.br-prob-bar{height:6px;border-radius:99px;background:#18181b;overflow:hidden;margin-bottom:9px;border:1px solid #27272a}
.br-prob-fill{height:100%;background:#f59e0b;transition:width .3s}
.br-prob-fill.hot{background:linear-gradient(90deg,#f97316,#ef4444);box-shadow:0 0 10px #ef4444}
.br-prob-fill.cool{background:linear-gradient(90deg,#38bdf8,#2563eb)}

.br-rack-label{font-size:10px;color:#71717a;font-weight:800;letter-spacing:.6px;margin-bottom:5px}
.br-rack{display:flex;gap:5px;flex-wrap:wrap}
.br-rack-slot{width:26px;height:34px;border-radius:5px;background:#09090b;border:1.5px solid #27272a;display:grid;place-items:center}
.br-rack-slot.cur{border-color:#fde047;box-shadow:0 0 10px rgba(253,224,71,.5);transform:translateY(-2px)}
.br-rack-slot.spent{opacity:.35}
.br-rack-sh{width:11px;height:22px;border-radius:2px}
.br-rack-slot.unk .br-rack-sh{background:linear-gradient(180deg,#52525b 0%,#27272a 70%,#71717a 70%,#3f3f46 100%)}
.br-rack-slot.live .br-rack-sh{background:linear-gradient(180deg,#ef4444 0%,#991b1b 70%,#d97706 70%,#92400e 100%)}
.br-rack-slot.blank .br-rack-sh{background:linear-gradient(180deg,#3b82f6 0%,#1e3a8a 70%,#cbd5e1 70%,#64748b 100%)}

.br-peek{margin-top:8px;padding:6px 9px;border-radius:6px;font-size:11px;font-weight:900;text-align:center;border:1px solid rgba(255,255,255,.5)}
.br-peek.live{background:#7f1d1d;color:#fef08a}
.br-peek.blank{background:#1e3a8a;color:#e0f2fe}

/* 전술 패널 (아이템 / 채팅) */
.br-panel{padding:9px 10px;border-radius:12px;background:#111318;border:1px solid #27272a;display:flex;flex-direction:column;gap:7px}
.br-panel-hd{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:900;color:#a1a1aa;letter-spacing:.4px}
.br-panel-hd small{font-size:10px;color:#71717a;font-weight:700}

.br-items{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.br-noitem{grid-column:1/-1;font-size:11px;color:#52525b;text-align:center;padding:8px 4px}
.br-ibtn{display:flex;align-items:center;gap:7px;padding:7px 8px;border-radius:8px;background:linear-gradient(180deg,#1f232d,#151821);
  border:1px solid #f59e0b;color:#fef08a;cursor:pointer;text-align:left;transition:transform .1s,box-shadow .1s}
.br-ibtn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 4px 12px rgba(245,158,11,.28);border-color:#fde047}
.br-ibtn:disabled{opacity:.32;cursor:default;border-color:#27272a;color:#a1a1aa}
.br-iic{width:22px;height:22px;flex:none;display:grid;place-items:center;color:#fbbf24}
.br-iic svg{width:100%;height:100%}
.br-itxt b{display:block;font-size:11.5px;line-height:1.15}
.br-itxt small{display:block;font-size:9.5px;color:#9ca3af;margin-top:1px}

/* 브러시드 스틸 나에게 쏘기 스위치 */
.br-self-btn{width:100%;padding:11px 12px;border-radius:10px;cursor:pointer;text-align:center;
  background:linear-gradient(180deg,#1d4ed8 0%,#1e3a8a 100%);
  border:1.5px solid #60a5fa;box-shadow:0 4px 0 #09090b,0 6px 18px rgba(37,99,235,.32);color:#fff;transition:transform .1s,filter .12s}
.br-self-btn:hover:not(:disabled){filter:brightness(1.12)}
.br-self-btn:active:not(:disabled){transform:translateY(2px);box-shadow:0 2px 0 #09090b}
.br-self-btn:disabled{opacity:.35;cursor:default;filter:grayscale(.6)}
.br-self-main{display:block;font-size:13.5px;font-weight:900;letter-spacing:.4px}
.br-self-sub{display:block;font-size:10.5px;color:#bfdbfe;margin-top:2px;font-weight:700}

/* 도발 · 퀵채팅 바 */
.br-chat-bar{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.br-cbtn{padding:6px 6px;border-radius:7px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #2e323c;
  background:#181b22;color:#e4e4e7;transition:transform .1s,border-color .1s,background .1s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.br-cbtn.plead:hover{border-color:#60a5fa;background:#1e3a8a;color:#fff}
.br-cbtn.hype:hover{border-color:#f87171;background:#7f1d1d;color:#fef08a}
.br-cbtn.taunt:hover{border-color:#fbbf24;background:#78350f;color:#fef08a}
.br-cbtn:active{transform:scale(.95)}

/* 모바일 / 좁은 화면 자동 세로 배치 */
@media (max-width: 820px) {
  .br-shell{grid-template-columns:1fr;grid-template-rows:minmax(290px,1fr) auto;padding:7px;gap:7px}
  .br-stamp{left:50%}
  .br-gun-pivot{width:154px;height:79px}
  .br-laser{left:148px;top:9.5px}
  .br-muzzle{left:134px;top:-12px;width:44px;height:44px}
  .br-smoke{left:146px;top:-6px;width:34px;height:34px}
  .br-casing{left:64px;top:14px;width:13px;height:6px}
  .br-tracer{left:150px;top:8px}
  .br-seat{min-width:112px;max-width:142px;padding:5px 7px}
  .br-av{width:38px;height:38px}
  .br-console{overflow:visible}
  .br-chat-bar{grid-template-columns:repeat(3,1fr)}
}
`;
