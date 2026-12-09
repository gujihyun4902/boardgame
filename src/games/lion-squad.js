export default {
  id: 'lion-squad',
  name: '사자 용병단 (글룸헤이븐식 RPG)',
  desc: '카드 2장 선택·주도권·상/하단 조합·공격 보정 덱으로 5층 보스까지 돌파하는 턴제 RPG',
  author: '용병단장', // 본인 이름으로 변경하세요
  mode: '1~4인 RPG',
  minutes: '30분',
  solo: true,
  rules: [
    '매 라운드 손패에서 카드 2장을 골라. 첫 번째 카드의 주도권 숫자(낮을수록 빠름)로 행동 순서가 정해져.',
    '내 차례에 [1번 상단 + 2번 하단] 또는 [2번 상단 + 1번 하단] 조합 중 하나를 골라 실행해.',
    '손패가 2장 미만이면 [짧은 휴식]으로 버린 카드를 되찾지만, 무작위 카드 1장이 영구 소실돼.',
    '모든 공격은 공격 보정 덱(-1, 0, +1, +2, ×2, 빗나감)을 뽑아 최종 피해가 결정돼.',
    '층을 깰 때마다 소실된 카드가 복구되고 상점에서 성장할 수 있어. 5층 사자왕을 쓰러뜨리면 승리!',
  ],
  score: {
    label: '원정대 점수',
    order: 'high',
    format: (v) => v + '점',
  },
  thumb(kit) {
    return kit.pawn('orange');
  },

  async start(ctx) {
    const { kit } = ctx;
    const ROWS = 8;
    const COLS = 8;

    // 영웅별 6장 능력 카드 (주도권 + 상단 행동 + 하단 행동)
    const makeHeroes = () => [
      {
        id: 'guard', name: '적위병', role: '탱커', color: 'orange',
        hp: 12, maxHp: 12, atkBonus: 0, shield: 0, r: 7, c: 2, isAI: false,
        baseCards: [
          { name: '방패 돌진', init: 16, top: { label: '근접공격3+방어막2', range: 1, dmg: 3, shield: 2 }, bot: { label: '이동3', move: 3 } },
          { name: '화염 사슬', init: 32, top: { label: '사거리2 공격2+당김', range: 2, dmg: 2, pull: true }, bot: { label: '이동2+방어막1', move: 2, shield: 1 } },
          { name: '회전 낫', init: 48, top: { label: '주변 모든적 공격2', range: 1, dmg: 2, aoe: true }, bot: { label: '이동2', move: 2 } },
          { name: '철벽 수호', init: 12, top: { label: '방어막4+자가회복2', shield: 4, healSelf: 2 }, bot: { label: '이동1+방어막2', move: 1, shield: 2 } },
          { name: '응징의 일격', init: 25, top: { label: '근접공격4', range: 1, dmg: 4 }, bot: { label: '이동2+자가회복1', move: 2, healSelf: 1 } },
          { name: '사자의 함성', init: 60, top: { label: '사거리2 약화+공격2', range: 2, dmg: 2, weaken: true }, bot: { label: '이동3', move: 3 } },
        ],
      },
      {
        id: 'hatchet', name: '도끼투척수', role: '원딜', color: 'blue',
        hp: 9, maxHp: 9, atkBonus: 0, shield: 0, r: 7, c: 3, isAI: false,
        baseCards: [
          { name: '애착 도끼', init: 18, top: { label: '사거리3 강타5', range: 3, dmg: 5 }, bot: { label: '이동2', move: 2 } },
          { name: '속사 투척', init: 24, top: { label: '사거리3 공격3', range: 3, dmg: 3 }, bot: { label: '이동3', move: 3 } },
          { name: '이중 투척', init: 40, top: { label: '사거리2 광역2', range: 2, dmg: 2, aoe: true }, bot: { label: '이동2', move: 2 } },
          { name: '장거리 저격', init: 55, top: { label: '사거리4 공격4', range: 4, dmg: 4 }, bot: { label: '이동1+자가회복2', move: 1, healSelf: 2 } },
          { name: '도끼 회수', init: 30, top: { label: '사거리2 공격3', range: 2, dmg: 3 }, bot: { label: '이동3', move: 3 } },
          { name: '정밀 조준', init: 68, top: { label: '사거리3 공격3+약화', range: 3, dmg: 3, weaken: true }, bot: { label: '이동2+방어막1', move: 2, shield: 1 } },
        ],
      },
      {
        id: 'void', name: '공허감시자', role: '서폿', color: 'purple',
        hp: 8, maxHp: 8, atkBonus: 0, shield: 0, r: 7, c: 4, isAI: false,
        baseCards: [
          { name: '치유의 속삭임', init: 20, top: { label: '사거리3 아군 HP+4', range: 3, healAlly: 4 }, bot: { label: '이동2', move: 2 } },
          { name: '저주의 손길', init: 35, top: { label: '사거리3 공격2+약화', range: 3, dmg: 2, weaken: true }, bot: { label: '이동2+방어막1', move: 2, shield: 1 } },
          { name: '공허의 축복', init: 14, top: { label: '전원 HP+2·방어막1', buffAll: true }, bot: { label: '이동2', move: 2 } },
          { name: '어둠의 화살', init: 44, top: { label: '사거리3 공격3', range: 3, dmg: 3 }, bot: { label: '이동3', move: 3 } },
          { name: '생명력 전달', init: 28, top: { label: '사거리3 아군 HP+3', range: 3, healAlly: 3 }, bot: { label: '이동2+자가회복2', move: 2, healSelf: 2 } },
          { name: '심연의 파동', init: 62, top: { label: '사거리2 광역2+약화', range: 2, dmg: 2, aoe: true, weaken: true }, bot: { label: '이동2', move: 2 } },
        ],
      },
      {
        id: 'demo', name: '철거전문가', role: '근접폭딜', color: 'pink',
        hp: 10, maxHp: 10, atkBonus: 0, shield: 0, r: 7, c: 5, isAI: false,
        baseCards: [
          { name: '폭발 펀치', init: 19, top: { label: '근접공격4+밀치기', range: 1, dmg: 4, push: true }, bot: { label: '이동3', move: 3 } },
          { name: '지진 강타', init: 36, top: { label: '주변 모든적 공격3', range: 1, dmg: 3, aoe: true }, bot: { label: '이동2', move: 2 } },
          { name: '벽 폭파', init: 27, top: { label: '인접 벽 파괴+광역4', range: 1, breakWall: true, dmg: 4 }, bot: { label: '이동2+방어막1', move: 2, shield: 1 } },
          { name: '철거 돌격', init: 15, top: { label: '근접공격3', range: 1, dmg: 3 }, bot: { label: '이동4', move: 4 } },
          { name: '충격파', init: 50, top: { label: '사거리2 공격3', range: 2, dmg: 3 }, bot: { label: '이동2+자가회복2', move: 2, healSelf: 2 } },
          { name: '최후의 일격', init: 72, top: { label: '근접공격5', range: 1, dmg: 5 }, bot: { label: '이동2', move: 2 } },
        ],
      },
    ];

    const heroes = makeHeroes();
    const DIFFICULTIES = [
      { name: '쉬움', hpMult: 0.8, atkMod: -1, startGold: 35, scoreMult: 0.8, trapChance: 0.1 },
      { name: '보통', hpMult: 1.0, atkMod: 0, startGold: 20, scoreMult: 1.0, trapChance: 0.15 },
      { name: '어려움', hpMult: 1.25, atkMod: 1, startGold: 15, scoreMult: 1.3, trapChance: 0.22 },
    ];

    let diff = DIFFICULTIES[1];
    let stage = 1;
    let gold = 20;
    let totalKills = 0;
    let chestsOpened = 0;
    let walls = [];
    let coins = [];
    let chests = [];
    let monsters = [];
    let modDeck = [];
    let tapResolver = null;

    // 공격 보정 덱 생성/셔플 (글룸헤이븐 핵심)
    function refillModDeck() {
      const base = [
        { label: '+0', add: 0, mult: 1 }, { label: '+0', add: 0, mult: 1 },
        { label: '+0', add: 0, mult: 1 }, { label: '+0', add: 0, mult: 1 },
        { label: '+1', add: 1, mult: 1 }, { label: '+1', add: 1, mult: 1 },
        { label: '-1', add: -1, mult: 1 }, { label: '-1', add: -1, mult: 1 },
        { label: '+2', add: 2, mult: 1 },
        { label: '×2 치명타!', add: 0, mult: 2, reshuffle: true },
        { label: '×0 빗나감!', add: 0, mult: 0, reshuffle: true },
      ];
      for (let i = base.length - 1; i > 0; i--) {
        const j = Math.floor(ctx.random() * (i + 1));
        [base[i], base[j]] = [base[j], base[i]];
      }
      modDeck = base;
    }

    function drawMod(baseDmg) {
      if (modDeck.length === 0) refillModDeck();
      const card = modDeck.pop();
      if (card.reshuffle) refillModDeck();
      const finalDmg = Math.max(0, (baseDmg + card.add) * card.mult);
      return { finalDmg, label: card.label };
    }

    const sb = ctx.scoreboard([
      { icon: kit.icon('flag'), name: '층수', value: '1 / 5' },
      { icon: kit.icon('heart'), name: '생존', value: '4 / 4' },
      { icon: kit.icon('star'), name: '골드', value: '20G' },
    ]);

    const grid = kit.grid(ctx.board, ROWS, COLS, (r, c) => {
      if (tapResolver) tapResolver({ r, c });
    }, { checker: true });

    // === 1. 플레이 모드 & 난이도 선택 ===
    const modeIdx = await ctx.choose(
      '플레이 모드를 골라줘!',
      [
        '혼자 하기 (내 영웅 1명 + AI 동료 3명)',
        '3인 파티 + AI 동료 1명 (철거전문가 AI)',
        '4인 풀 파티 직접 조종',
      ],
      '글룸헤이븐 정통 카드 규칙으로 5층까지 돌파하자!'
    );
    if (modeIdx === 0) {
      const pick = await ctx.choose(
        '직접 조종할 영웅을 골라줘!',
        heroes.map((h) => `${h.name} (${h.role} · HP ${h.maxHp})`),
        '나머지 3명은 AI 동료가 카드를 내며 싸워!'
      );
      heroes.forEach((h, i) => { h.isAI = i !== pick; });
    } else if (modeIdx === 1) {
      heroes[3].isAI = true;
    }

    const diffIdx = await ctx.choose(
      '원정대 난이도를 골라줘!',
      [
        '쉬움 (적 약화 · 시작 35G · 점수 ×0.8)',
        '보통 (표준 밸런스 · 시작 20G · 점수 ×1.0)',
        '어려움 (적 강화 · 시작 15G · 점수 ×1.3)',
      ],
      '높은 난이도일수록 순위표 점수가 올라가!'
    );
    diff = DIFFICULTIES[diffIdx];
    gold = diff.startGold;

    // === 인라인 SVG 그래픽 ===
    const wallSvg = () =>
      `<svg viewBox="0 0 64 64" width="100%" height="100%">
        <rect x="6" y="6" width="52" height="52" rx="10" fill="#6b7280" stroke="#374151" stroke-width="4"/>
        <path d="M16 24h32M16 40h32" stroke="#4b5563" stroke-width="4" stroke-linecap="round"/>
      </svg>`;

    const chestSvg = () =>
      `<svg viewBox="0 0 64 64" width="100%" height="100%">
        <rect x="10" y="18" width="44" height="32" rx="7" fill="#b45309" stroke="#78350f" stroke-width="4"/>
        <path d="M10 30h44" stroke="#fbbf24" stroke-width="5"/>
        <rect x="27" y="25" width="10" height="12" rx="3" fill="#fde047" stroke="#78350f" stroke-width="2"/>
      </svg>`;

    const monsterSvg = (m) => {
      const fill = m.boss ? '#dc2626' : m.range > 1 ? '#d97706' : '#16a34a';
      const stroke = m.boss ? '#7f1d1d' : m.range > 1 ? '#78350f' : '#14532d';
      return `<svg viewBox="0 0 64 64" width="100%" height="100%">
        <circle cx="32" cy="28" r="${m.boss ? 21 : 17}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
        <circle cx="25" cy="24" r="3" fill="#fff"/>
        <circle cx="39" cy="24" r="3" fill="#fff"/>
        <rect x="12" y="46" width="40" height="14" rx="7" fill="#111827"/>
        <text x="32" y="56" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">${m.hp}</text>
      </svg>`;
    };

    const heroSvg = (h) =>
      `<div style="position:relative;width:100%;height:100%">
        ${kit.pawn(h.color)}
        <div style="position:absolute;bottom:0;right:1px;background:${h.isAI ? '#4b5563' : '#111827'};color:#fff;font-size:10px;padding:0 4px;border-radius:6px;font-weight:bold;">
          ${h.hp}${h.shield > 0 ? `+${h.shield}` : ''}
        </div>
      </div>`;

    const dist = (r1, c1, r2, c2) => Math.abs(r1 - r2) + Math.abs(c1 - c2);
    const isWall = (r, c) => walls.some((w) => w.r === r && w.c === c);
    const heroAt = (r, c) => heroes.find((h) => h.hp > 0 && h.r === r && h.c === c);
    const monsterAt = (r, c) => monsters.find((m) => m.hp > 0 && m.r === r && m.c === c);
    const inBounds = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
    const isBlocked = (r, c) => !inBounds(r, c) || isWall(r, c) || heroAt(r, c) || monsterAt(r, c);

    function scaleMonster(m) {
      return { ...m, hp: Math.max(3, Math.round(m.hp * diff.hpMult)), atk: Math.max(1, m.atk + diff.atkMod) };
    }

    function updateScoreboard() {
      sb.set(0, `${stage} / 5`);
      sb.set(1, `${heroes.filter((h) => h.hp > 0).length} / 4`);
      sb.set(2, `${gold}G`);
    }

    function renderBoard() {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const h = heroAt(r, c);
          const m = monsterAt(r, c);
          if (isWall(r, c)) grid.set(r, c, wallSvg(), false);
          else if (h) grid.set(r, c, heroSvg(h), false);
          else if (m) grid.set(r, c, monsterSvg(m), false);
          else if (chests.some((ch) => ch.r === r && ch.c === c)) grid.set(r, c, chestSvg(), false);
          else if (coins.some((g) => g.r === r && g.c === c)) grid.set(r, c, kit.icon('star'), false);
          else grid.set(r, c, '', false);
        }
      }
      updateScoreboard();
    }

    function waitForTap(validCoords) {
      grid.clearMarks();
      validCoords.forEach(({ r, c }) => grid.mark(r, c, true));
      return new Promise((resolve) => {
        tapResolver = ({ r, c }) => {
          if (validCoords.some((p) => p.r === r && p.c === c)) {
            tapResolver = null;
            grid.clearMarks();
            resolve({ r, c });
          }
        };
      });
    }

    function checkTileLoot(h) {
      const cIdx = coins.findIndex((g) => g.r === h.r && g.c === h.c);
      if (cIdx !== -1) {
        gold += coins[cIdx].amount;
        ctx.sound('good');
        ctx.toast(`골드 +${coins[cIdx].amount}G 획득!`);
        coins.splice(cIdx, 1);
      }
      const chIdx = chests.findIndex((ch) => ch.r === h.r && ch.c === h.c);
      if (chIdx !== -1) {
        chests.splice(chIdx, 1);
        chestsOpened += 1;
        const roll = ctx.random();
        if (roll < diff.trapChance) {
          h.hp = Math.max(1, h.hp - 2);
          gold += 20;
          ctx.sound('bad');
          ctx.toast(`함정 상자! ${h.name} HP -2 (골드 +20G)`);
        } else if (roll < 0.5) {
          gold += 30;
          ctx.sound('good');
          ctx.toast('보물상자! 황금 보따리 +30G');
        } else if (roll < 0.78) {
          heroes.forEach((a) => { if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + 3); });
          ctx.sound('good');
          ctx.toast('보물상자! 파티 전원 HP +3 회복');
        } else {
          h.atkBonus += 1;
          ctx.sound('good');
          ctx.toast(`보물상자! ${h.name} 공격력 +1 영구 강화!`);
        }
      }
    }

    function damageMonster(m, baseDmg, weaken = false) {
      const { finalDmg, label } = drawMod(baseDmg);
      m.hp -= finalDmg;
      if (weaken) m.weak = true;
      ctx.toast(`${m.name}에게 보정[${label}] → 피해 ${finalDmg}!`);
      if (m.hp <= 0) {
        m.hp = 0;
        totalKills += 1;
        coins.push({ r: m.r, c: m.c, amount: m.boss ? 30 : 10 });
        ctx.sound('good');
      }
    }

    const STAGE_NAMES = [
      '', '1층: 고블린 소굴', '2층: 지하 묘지', '3층: 광신도의 제단',
      '4층: 용암 회랑 (중간 보스)', '5층: 사자왕의 옥좌 (최종 보스)',
    ];

    function setupStage(num) {
      stage = num;
      coins = [];
      refillModDeck();
      const starts = [{ r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }];
      heroes.forEach((h, i) => {
        // 층 시작 시 모든 카드 손패로 복구
        h.hand = h.baseCards.map((c) => ({ ...c }));
        h.discard = [];
        h.lost = [];
        h.shield = 0;
        if (h.hp > 0) { h.r = starts[i].r; h.c = starts[i].c; }
      });

      let raw = [];
      if (num === 1) {
        walls = [{ r: 3, c: 2 }, { r: 3, c: 5 }, { r: 5, c: 3 }, { r: 5, c: 4 }];
        chests = [{ r: 2, c: 0 }, { r: 4, c: 7 }];
        raw = [
          { name: '고블린 전사', hp: 6, atk: 2, range: 1, r: 1, c: 2, boss: false, weak: false },
          { name: '고블린 궁수', hp: 5, atk: 2, range: 3, r: 0, c: 4, boss: false, weak: false },
          { name: '고블린 전사', hp: 6, atk: 2, range: 1, r: 1, c: 5, boss: false, weak: false },
          { name: '고블린 척후병', hp: 5, atk: 2, range: 1, r: 2, c: 3, boss: false, weak: false },
        ];
      } else if (num === 2) {
        walls = [{ r: 2, c: 2 }, { r: 2, c: 5 }, { r: 4, c: 1 }, { r: 4, c: 6 }, { r: 5, c: 3 }];
        chests = [{ r: 0, c: 0 }, { r: 3, c: 7 }];
        raw = [
          { name: '해골 전사', hp: 8, atk: 3, range: 1, r: 1, c: 1, boss: false, weak: false },
          { name: '해골 전사', hp: 8, atk: 3, range: 1, r: 1, c: 6, boss: false, weak: false },
          { name: '강령술사', hp: 7, atk: 3, range: 3, r: 0, c: 3, boss: false, weak: false },
          { name: '강령술사', hp: 7, atk: 3, range: 3, r: 0, c: 4, boss: false, weak: false },
        ];
      } else if (num === 3) {
        walls = [{ r: 2, c: 3 }, { r: 2, c: 4 }, { r: 4, c: 2 }, { r: 4, c: 5 }, { r: 5, c: 3 }, { r: 5, c: 4 }];
        chests = [{ r: 1, c: 0 }, { r: 1, c: 7 }];
        raw = [
          { name: '거대 골렘', hp: 13, atk: 4, range: 1, r: 1, c: 3, boss: false, weak: false },
          { name: '광신도', hp: 8, atk: 3, range: 1, r: 2, c: 1, boss: false, weak: false },
          { name: '광신도', hp: 8, atk: 3, range: 1, r: 2, c: 6, boss: false, weak: false },
          { name: '저주 술사', hp: 7, atk: 3, range: 3, r: 0, c: 5, boss: false, weak: false },
        ];
      } else if (num === 4) {
        walls = [{ r: 3, c: 1 }, { r: 3, c: 3 }, { r: 3, c: 4 }, { r: 3, c: 6 }, { r: 5, c: 2 }, { r: 5, c: 5 }];
        chests = [{ r: 2, c: 0 }, { r: 2, c: 7 }];
        raw = [
          { name: '지옥견 (중간보스)', hp: 18, atk: 4, range: 1, r: 1, c: 3, boss: true, aoe: true, weak: false },
          { name: '화염 정령', hp: 9, atk: 3, range: 3, r: 0, c: 1, boss: false, weak: false },
          { name: '화염 정령', hp: 9, atk: 3, range: 3, r: 0, c: 6, boss: false, weak: false },
          { name: '화염 임프', hp: 7, atk: 3, range: 2, r: 2, c: 4, boss: false, weak: false },
        ];
      } else {
        walls = [{ r: 2, c: 2 }, { r: 2, c: 5 }, { r: 4, c: 2 }, { r: 4, c: 5 }, { r: 5, c: 3 }, { r: 5, c: 4 }];
        chests = [{ r: 0, c: 0 }, { r: 0, c: 7 }];
        raw = [
          { name: '사자왕 (최종보스)', hp: 26, atk: 5, range: 2, r: 1, c: 3, boss: true, aoe: true, weak: false },
          { name: '왕실 근위병', hp: 11, atk: 4, range: 1, r: 2, c: 1, boss: false, weak: false },
          { name: '왕실 근위병', hp: 11, atk: 4, range: 1, r: 2, c: 6, boss: false, weak: false },
          { name: '궁정 마법사', hp: 9, atk: 3, range: 3, r: 0, c: 4, boss: false, weak: false },
        ];
      }
      monsters = raw.map(scaleMonster);
      renderBoard();
    }

    function getReachable(h, moveRange) {
      const res = [{ r: h.r, c: h.c }];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!isBlocked(r, c) && dist(h.r, h.c, r, c) <= moveRange) res.push({ r, c });
        }
      }
      return res;
    }

    // 짧은 휴식 (버린 카드 중 1장 무작위 소실 후 나머지 손패 복구)
    function doShortRest(h) {
      if (h.discard.length === 0) return false;
      const loseIdx = Math.floor(ctx.random() * h.discard.length);
      const lostCard = h.discard.splice(loseIdx, 1)[0];
      h.lost.push(lostCard);
      h.hand.push(...h.discard);
      h.discard = [];
      ctx.toast(`${h.name} 짧은 휴식! [${lostCard.name}] 소실 (손패 ${h.hand.length}장)`);
      return h.hand.length >= 2;
    }

    // 행동 실행기 (상단 또는 하단 액션 처리)
    async function executeAction(h, act, isAI) {
      if (act.shield) { h.shield += act.shield; renderBoard(); }
      if (act.healSelf) {
        h.hp = Math.min(h.maxHp, h.hp + act.healSelf);
        ctx.sound('good');
        renderBoard();
      }
      if (act.buffAll) {
        heroes.forEach((a) => { if (a.hp > 0) { a.shield += 1; a.hp = Math.min(a.maxHp, a.hp + 2); } });
        ctx.sound('good');
        ctx.toast(`${h.name}: 전원 HP+2 · 방어막+1!`);
        renderBoard();
        await ctx.wait(300);
      }

      // 이동
      if (act.move > 0) {
        const moves = getReachable(h, act.move);
        if (isAI) {
          const aliveM = monsters.filter((m) => m.hp > 0);
          const chestMove = moves.find((p) => chests.some((ch) => ch.r === p.r && ch.c === p.c));
          if (chestMove) { h.r = chestMove.r; h.c = chestMove.c; }
          else if (aliveM.length > 0) {
            aliveM.sort((a, b) => dist(h.r, h.c, a.r, a.c) - dist(h.r, h.c, b.r, b.c));
            const t = aliveM[0];
            moves.sort((a, b) => dist(a.r, a.c, t.r, t.c) - dist(b.r, b.c, t.r, t.c));
            h.r = moves[0].r; h.c = moves[0].c;
          }
        } else {
          ctx.say(`${h.name} 이동 (${act.move}칸)`, '제자리를 누르면 이동 안 함', 'wink');
          const dest = await waitForTap(moves);
          grid.hot(h.r, h.c, false);
          h.r = dest.r; h.c = dest.c;
          grid.hot(h.r, h.c, true);
        }
        ctx.sound('step');
        checkTileLoot(h);
        renderBoard();
        await ctx.wait(250);
      }

      // 아군 회복
      if (act.healAlly) {
        const targets = heroes.filter((a) => a.hp > 0 && dist(h.r, h.c, a.r, a.c) <= act.range);
        if (targets.length > 0) {
          let ally;
          if (isAI) {
            targets.sort((a, b) => a.hp - b.hp);
            ally = targets[0];
          } else {
            ctx.say('회복할 아군을 눌러줘!', `HP +${act.healAlly}`, 'smile');
            const p = await waitForTap(targets.map((t) => ({ r: t.r, c: t.c })));
            ally = heroAt(p.r, p.c);
          }
          ally.hp = Math.min(ally.maxHp, ally.hp + act.healAlly);
          ctx.sound('good');
          ctx.toast(`${ally.name} HP +${act.healAlly}!`);
          renderBoard();
          await ctx.wait(300);
        }
      }

      // 벽 폭파
      if (act.breakWall) {
        const adjWalls = walls.filter((w) => dist(h.r, h.c, w.r, w.c) === 1);
        if (adjWalls.length > 0) {
          let picked = adjWalls[0];
          if (!isAI) {
            ctx.say('폭파할 벽을 눌러줘!', '주변 적 광역 피해', 'wow');
            picked = await waitForTap(adjWalls);
          }
          walls = walls.filter((w) => !(w.r === picked.r && w.c === picked.c));
          monsters.filter((m) => m.hp > 0 && dist(picked.r, picked.c, m.r, m.c) <= 1)
            .forEach((m) => damageMonster(m, act.dmg + h.atkBonus));
          ctx.sound('flip');
          renderBoard();
          await ctx.wait(350);
        }
        return;
      }

      // 공격
      if (act.dmg) {
        const targets = monsters.filter((m) => m.hp > 0 && dist(h.r, h.c, m.r, m.c) <= act.range);
        if (targets.length === 0) {
          if (!isAI) ctx.toast('사거리 안에 적이 없어!');
        } else if (act.aoe) {
          targets.forEach((m) => damageMonster(m, act.dmg + h.atkBonus, act.weaken));
          ctx.sound('flip');
          renderBoard();
          await ctx.wait(350);
        } else {
          let m;
          if (isAI) {
            targets.sort((a, b) => a.hp - b.hp);
            m = targets[0];
          } else {
            ctx.say('공격할 적을 눌러줘!', `기본 피해 ${act.dmg + h.atkBonus} (+보정)`, 'wow');
            const p = await waitForTap(targets.map((t) => ({ r: t.r, c: t.c })));
            m = monsterAt(p.r, p.c);
          }
          damageMonster(m, act.dmg + h.atkBonus, act.weaken);
          ctx.sound('flip');
          if (m.hp > 0 && (act.pull || act.push)) {
            const dir = act.pull ? 1 : -1;
            const nr = m.r + Math.sign(h.r - m.r) * dir;
            const nc = m.c + Math.sign(h.c - m.c) * dir;
            if (!isBlocked(nr, nc)) { m.r = nr; m.c = nc; }
          }
          renderBoard();
          await ctx.wait(350);
        }
      }
    }

    // === 라운드 진행 (카드 선택 → 주도권 정렬 → 순차 실행) ===
    async function playRound() {
      const plans = [];

      // 1단계: 각 영웅 2장 선택 (손패 부족 시 짧은 휴식)
      for (const h of heroes) {
        if (h.hp <= 0) continue;
        h.shield = 0;

        if (h.hand.length < 2) {
          const ok = doShortRest(h);
          await ctx.wait(350);
          if (!ok) {
            h.hp = 0; // 카드 고갈로 탈진
            ctx.toast(`${h.name} 카드 고갈로 탈진!`);
            renderBoard();
            continue;
          }
        }

        if (h.isAI) {
          const idx1 = Math.floor(ctx.random() * h.hand.length);
          const c1 = h.hand.splice(idx1, 1)[0];
          const idx2 = Math.floor(ctx.random() * h.hand.length);
          const c2 = h.hand.splice(idx2, 1)[0];
          plans.push({ type: 'hero', entity: h, init: c1.init, c1, c2 });
        } else {
          grid.hot(h.r, h.c, true);
          ctx.say(`${h.name} 카드 2장 선택`, `손패 ${h.hand.length}장 · 버림 ${h.discard.length}장 · 소실 ${h.lost.length}장`, 'smile');
          const i1 = await ctx.choose(
            `${h.name}: 1번 카드 (주도권 결정)`,
            h.hand.map((c) => `[${c.init}] ${c.name} | 상:${c.top.label} / 하:${c.bot.label}`),
            '숫자가 낮을수록 먼저 행동해!'
          );
          const c1 = h.hand.splice(i1, 1)[0];
          const i2 = await ctx.choose(
            `${h.name}: 2번 카드 선택`,
            h.hand.map((c) => `[${c.init}] ${c.name} | 상:${c.top.label} / 하:${c.bot.label}`),
            `1번 카드: [${c1.init}] ${c1.name}`
          );
          const c2 = h.hand.splice(i2, 1)[0];
          grid.hot(h.r, h.c, false);
          plans.push({ type: 'hero', entity: h, init: c1.init, c1, c2 });
        }
      }

      // 몬스터 주도권 배정
      const monsterInit = 20 + Math.floor(ctx.random() * 55);
      plans.push({ type: 'monsters', init: monsterInit });

      // 2단계: 주도권 낮은 순 정렬
      plans.sort((a, b) => a.init - b.init);
      ctx.toast(`이번 라운드 몬스터 주도권: [${monsterInit}]`);
      await ctx.wait(400);

      // 3단계: 주도권 순서대로 행동
      for (const p of plans) {
        if (monsters.every((m) => m.hp <= 0) || heroes.every((h) => h.hp <= 0)) break;

        if (p.type === 'hero') {
          const h = p.entity;
          if (h.hp <= 0) continue;
          grid.hot(h.r, h.c, true);

          if (h.isAI) {
            ctx.busy(true);
            ctx.say(`[AI] ${h.name} (주도권 ${p.init})`, `${p.c2.name}(하) → ${p.c1.name}(상)`, 'smile');
            await executeAction(h, p.c2.bot, true);
            await executeAction(h, p.c1.top, true);
            ctx.busy(false);
          } else {
            const combo = await ctx.choose(
              `${h.name} 차례 (주도권 ${p.init}) - 조합 선택`,
              [
                `[${p.c1.name}] 상단(${p.c1.top.label}) + [${p.c2.name}] 하단(${p.c2.bot.label})`,
                `[${p.c2.name}] 상단(${p.c2.top.label}) + [${p.c1.name}] 하단(${p.c1.bot.label})`,
              ],
              '하단(이동)을 먼저 실행한 뒤 상단(공격/스킬)을 실행해!'
            );
            const topAct = combo === 0 ? p.c1.top : p.c2.top;
            const botAct = combo === 0 ? p.c2.bot : p.c1.bot;
            await executeAction(h, botAct, false);
            if (!monsters.every((m) => m.hp <= 0)) {
              await executeAction(h, topAct, false);
            }
          }

          h.discard.push(p.c1, p.c2);
          grid.hot(h.r, h.c, false);
        } else {
          // 몬스터 턴
          ctx.busy(true);
          ctx.say(`몬스터 차례! (주도권 ${p.init})`, '조심해!', 'sad');
          await ctx.wait(350);
          for (const m of monsters) {
            if (m.hp <= 0) continue;
            const aliveH = heroes.filter((h) => h.hp > 0);
            if (aliveH.length === 0) break;
            aliveH.sort((a, b) => dist(m.r, m.c, a.r, a.c) - dist(m.r, m.c, b.r, b.c));
            const target = aliveH[0];

            if (dist(m.r, m.c, target.r, target.c) > m.range) {
              const dirs = [
                { r: m.r + 1, c: m.c }, { r: m.r - 1, c: m.c },
                { r: m.r, c: m.c + 1 }, { r: m.r, c: m.c - 1 },
              ].filter((pt) => !isBlocked(pt.r, pt.c));
              if (dirs.length > 0) {
                dirs.sort((a, b) => dist(a.r, a.c, target.r, target.c) - dist(b.r, b.c, target.r, target.c));
                m.r = dirs[0].r; m.c = dirs[0].c;
                ctx.sound('step');
                renderBoard();
                await ctx.wait(200);
              }
            }

            const inRange = heroes.filter((h) => h.hp > 0 && dist(m.r, m.c, h.r, h.c) <= m.range);
            if (inRange.length > 0) {
              const hitList = m.aoe ? inRange : [inRange[0]];
              const { finalDmg, label } = drawMod(Math.max(1, m.atk - (m.weak ? 1 : 0)));
              m.weak = false;
              hitList.forEach((h) => {
                h.hp = Math.max(0, h.hp - Math.max(0, finalDmg - h.shield));
              });
              ctx.sound('bad');
              ctx.toast(`${m.name} 공격! 보정[${label}] (피해 ${finalDmg})`);
              renderBoard();
              await ctx.wait(350);
            }
          }
          ctx.busy(false);
        }
      }
    }

    // === 층 클리어 상점 ===
    async function openShop() {
      gold += 25;
      ctx.toast('층 클리어 보너스 +25G! (소실 카드 전부 복구)');
      updateScoreboard();
      while (true) {
        const dead = heroes.filter((h) => h.hp <= 0);
        const opts = [
          '무기 강화: 전원 공격력 +1 (35G)',
          '갑옷 강화: 전원 최대HP +2 & 회복 +3 (30G)',
          '파티 물약: 생존 전원 HP +5 회복 (20G)',
        ];
        if (dead.length > 0) opts.push('부활의 성수: 기절 동료 1명 부활 (35G)');
        opts.push('다음 층으로 출발!');

        const pick = await ctx.choose(`원정대 상점 (보유: ${gold}G)`, opts, STAGE_NAMES[stage + 1]);
        if (pick === opts.length - 1) break;
        if (pick === 0 && gold >= 35) { gold -= 35; heroes.forEach((h) => { h.atkBonus += 1; }); ctx.sound('good'); }
        else if (pick === 1 && gold >= 30) { gold -= 30; heroes.forEach((h) => { h.maxHp += 2; if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + 3); }); ctx.sound('good'); }
        else if (pick === 2 && gold >= 20) { gold -= 20; heroes.forEach((h) => { if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + 5); }); ctx.sound('good'); }
        else if (dead.length > 0 && pick === 3 && gold >= 35) { gold -= 35; dead[0].hp = Math.ceil(dead[0].maxHp * 0.7); ctx.sound('good'); }
        else ctx.toast('골드가 부족해!');
        updateScoreboard();
      }
    }

    // === 메인 캠페인 루프 ===
    setupStage(1);
    ctx.say(STAGE_NAMES[1], `[${diff.name}] 카드 2장을 골라 싸우자!`, 'smile');
    await ctx.wait(600);

    while (true) {
      await playRound();

      if (monsters.every((m) => m.hp <= 0)) {
        if (stage < 5) {
          ctx.sound('win');
          await openShop();
          setupStage(stage + 1);
          ctx.say(STAGE_NAMES[stage], '새로운 던전에 도착했어!', 'wow');
          await ctx.wait(600);
          continue;
        } else {
          const remainHp = heroes.reduce((s, h) => s + h.hp, 0);
          const finalScore = Math.round((500 + remainHp * 5 + gold + totalKills * 10 + chestsOpened * 15) * diff.scoreMult);
          ctx.sound('win');
          ctx.finish({
            win: true,
            score: finalScore,
            text: `[${diff.name}] 5층 사자왕 격파! 처치 ${totalKills} · 상자 ${chestsOpened} · 골드 ${gold}G`,
          });
          return;
        }
      }

      if (heroes.every((h) => h.hp <= 0)) {
        ctx.sound('lose');
        ctx.finish({
          win: false,
          score: 0,
          text: `[${diff.name}] ${stage}층에서 원정대가 전멸했어...`,
        });
        return;
      }
    }
  },
};