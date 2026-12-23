// 물때: 물이 차오르고 빠지는 항구에서 다 같이 싸우는 협동 카드 전략 게임이에요. (이름·이야기·카드·그림 모두 새로 만들었어요)
// 차례: 내용물(직업·카드·몬스터·시나리오) → 규칙 → 판 그리기 → 준비·데구리·화면. 규칙은 화면을 모르는 순수 함수예요.
// 그림은 파일 맨 아래 IMG에 들어 있어요.
const R = {};
/* 물때 - 내용물(직업, 카드, 몬스터, 물건, 시나리오). 규칙은 engine.js
   행동 문법: 단계는 ';' 로 나눔. 첫 낱말이 행동, 뒤가 옵션
   m이동 a공격 h회복 hall모두회복 sh방어 ret반격 st상태주기 d직접피해 wall소금벽 trap덫 loot줍기 rec카드되찾기 tide물높이 hold물높이붙잡기 sum부르기 pet갈매기바로움직이기 xp경험 X소멸
   옵션: r사거리 t대상수 all전부 p관통 push밀기 pull당기기 jump도약 wet/self/hi/lo/coin/pair 조건 추가 피해, 상태이름 */
(function (root) {
  const D = {};

  D.classes = {
    keeper: { name: '등대지기', who: '하람', color: '#e8a33d', hp: 11, grow: 2, hand: 10, desc: '앞에서 버티며 몬스터를 끌어모아요. 방어와 반격이 강해요.' },
    diver: { name: '잠수부', who: '모래', color: '#4fc3a1', hp: 9, grow: 2, hand: 10, swim: 1, desc: '깊은 물도 자유롭게 다녀요. 물속에서 공격하면 더 아파요.' },
    angler: { name: '전기 낚시꾼', who: '도롱', color: '#6fb1ff', hp: 7, grow: 1, hand: 9, desc: '멀리서 낚아채고 감전시켜요. 젖은 적에게 특히 강해요.' },
    salter: { name: '소금 약사', who: '백설기', color: '#e58fb1', hp: 8, grow: 1, hand: 10, desc: '동료를 치료하고 소금벽으로 길을 막아요. 독도 잘 써요.' },
    // need: 단계를 이만큼 깨면 열려요
    smug: { name: '밀수꾼', who: '까치', color: '#b58cff', hp: 8, grow: 1, hand: 10, need: 2, desc: '빠르게 치고 숨어요. 덫을 놓고 동전을 줍고, 동료와 함께 노리면 더 아파요.' },
    ringer: { name: '종 수리공', who: '두리', color: '#d98a4b', hp: 10, grow: 2, hand: 9, need: 3, desc: '종을 울려 주변 적을 밀치고 기절시켜요. 느리지만 한 방이 커요.' },
    tamer: { name: '갈매기 조련사', who: '나루', color: '#f2efe4', hp: 7, grow: 1, hand: 10, need: 5, desc: '갈매기를 두 마리까지 불러 같이 싸워요. 갈매기가 적의 눈길도 끌어 줘요.' },
    seer: { name: '물때 점쟁이', who: '보름', color: '#7f9cf5', hp: 7, grow: 1, hand: 10, need: 7, desc: '물높이를 바꾸고 붙잡아 둬요. 적을 물에 빠뜨리고 동료의 길을 열어요.' },
  };

  // [id, 이름, 순서값, 위, 아래, 레벨]
  const C = {
    keeper: [
      ['등불 후려치기', 35, 'a3 push1', 'm3'],
      ['빗장 걸기', 18, 'a2; sh1', 'sh1; ret1'],
      ['이리 와라', 42, 'a2 r3 pull2', 'm2; d0 r1 root'],
      ['안개등', 25, 'a1 r2 disarm', 'm4'],
      ['방파제', 12, 'sh2; ret1; xp1', 'm2; sh1'],
      ['기름 붓기', 61, 'a2 all bleed; xp1', 'm3; st strong'],
      ['밤샘 당직', 70, 'a4', 'h3 r1'],
      ['돌아오는 빛', 48, 'hall2 r2', 'm3; loot1'],
      ['신호탄', 30, 'a5 r3; xp2; X', 'm5 jump'],
      ['난간 무너뜨리기', 55, 'a4 all push1; xp2; X', 'wall r2; m2'],
      ['꺼지지 않는 심지', 22, 'a3 p2', 'm3; sh1', 2],
      ['훑는 불빛', 15, 'd0 r4 t2 mark; xp1', 'm4; st strong r3', 2],
      ['문 앞의 사람', 9, 'sh3; ret2; xp2; X', 'm3; d0 r1 t2 root', 3],
      ['닻줄 휘두르기', 58, 'a3 r2 t3 pull1', 'm4; loot1', 3],
      ['유리 파편', 44, 'a4 bleed push1; xp1', 'm3; ret2', 4],
      ['물러서지 마', 27, 'hall3 r3; xp1', 'sh2; st strong r2', 4],
      ['만조 경보', 11, 'a4 hi3; xp1', 'tide-1; m3', 5],
      ['등대의 주먹', 66, 'a6 stun; xp2; X', 'm4; sh1', 5],
      ['첫 등대지기', 20, 'a5 all p2; xp2; X', 'sh2; ret2; h2', 6],
      ['긴 밤의 끝', 38, 'a5 push2; sh1', 'hall4 r3; xp1; X', 6],
    ],
    diver: [
      ['조개칼', 24, 'a3 self1', 'm4'],
      ['숨 참기', 16, 'a2 self2', 'm3; st hide; X'],
      ['발목 잡기', 45, 'a2 root', 'm3; d1 r1'],
      ['물보라', 52, 'a2 all; xp1', 'm3; tide+1'],
      ['뒤집기', 33, 'a3 push2', 'm4 jump'],
      ['해류 타기', 8, 'a2; m2', 'm6'],
      ['틈새 찌르기', 39, 'a2 p3; xp1', 'm3; st strong'],
      ['전복 따기', 64, 'loot2; h2', 'm2; loot1'],
      ['깊이 찌르기', 28, 'a5 self2 p1; xp2; X', 'm4; sh1'],
      ['물거품', 71, 'a3 t2 bleed; xp1', 'rec1; m2; X'],
      ['산호 갈퀴', 26, 'a3 bleed self1', 'm5', 2],
      ['밀물 부르기', 14, 'tide+1; a3 self2; xp1', 'm4; h1', 2],
      ['소용돌이', 50, 'a3 all self1 pull1; xp1', 'm4 jump; loot1', 3],
      ['그림자 헤엄', 7, 'a4 adv', 'm5; st hide; X', 3],
      ['해초 올가미', 41, 'd0 r3 t2 root; xp1', 'm4; st strong', 4],
      ['갑각 가르기', 36, 'a5 p3; xp1', 'm3; sh2', 4],
      ['썰물 사냥', 19, 'a4 lo3; xp1', 'tide-1; m4', 5],
      ['고래 등', 63, 'a4 all push2; xp2; X', 'm7 jump', 5],
      ['바닥 없는 숨', 10, 'a7 self3; xp3; X', 'h4; m3', 6],
      ['두 번째 칼', 30, 'a4 t2 self1', 'm5; d2 r1', 6],
    ],
    angler: [
      ['가벼운 던지기', 31, 'a2 r4', 'm4'],
      ['전기 찌', 22, 'a2 r3 wet2', 'm3; st strong'],
      ['낚아채기', 47, 'a2 r4 pull3', 'm3; d0 r3 pull1'],
      ['그물 던지기', 56, 'd1 r3 t2 root; xp1', 'm3; loot1'],
      ['찌릿', 13, 'a1 r3 stun; X', 'm5'],
      ['연쇄 방전', 68, 'a2 r3 t3 wet1; xp1', 'tide+1; m2'],
      ['헛챔질', 40, 'a3 r2 push1', 'm4 jump'],
      ['미끼 통', 74, 'trap3 r3; xp1', 'm2; h2'],
      ['천둥 낚싯대', 37, 'a4 r4 wet3; xp2; X', 'rec1; m3; X'],
      ['강철 줄', 29, 'a2 r4 p2', 'm3; sh1', 2],
      ['젖은 번개', 51, 'a2 r4 t2 wet2; xp1', 'm4; st strong', 2],
      ['대물', 60, 'a4 r3 pull3; xp1', 'm3; loot2', 3],
      ['정전기 옷', 17, 'ret2; sh1; xp1', 'm4; d1 r2', 3],
      ['바늘 여섯 개', 43, 'a2 r4 t4; xp1', 'trap3 r2; m2', 4],
      ['감전 사고', 21, 'a3 r3 stun; xp1; X', 'm5; tide+1', 4],
      ['번개 길', 34, 'a4 r5 wet2', 'm4 jump; st strong', 5],
      ['끌려 나온 것', 65, 'd2 r4 t2 pull3; xp1', 'rec2; m2; X', 5],
      ['먹구름', 12, 'a3 r4 all wet2; xp3; X', 'tide+1; m4', 6],
      ['월척', 53, 'a6 r3 pull2; xp1', 'm4; h3', 6],
    ],
    salter: [
      ['소금 한 줌', 27, 'a2 r3', 'm4'],
      ['상처 씻기', 44, 'h4 r3', 'm3; h1'],
      ['쓴 약', 36, 'a1 r3 poison; xp1', 'h3 r2'],
      ['소금벽', 20, 'wall r3; a1 r3', 'm2; wall r1'],
      ['따끔한 연기', 58, 'a1 r2 t2 poison; xp1', 'm3; d0 r2 mark'],
      ['기운 나는 차', 15, 'st strong r3; h2 r3', 'm3; sh1 r3'],
      ['유리병 던지기', 49, 'a3 r3', 'm3; loot1'],
      ['모두 마셔요', 67, 'hall3 r3; xp1', 'm3 jump'],
      ['진한 소금물', 32, 'a3 r3 t2 poison p1; xp2; X', 'rec1; m2; X'],
      ['간조의 재료', 73, 'tide-1; a2 r3 lo2', 'loot2; m2'],
      ['독한 처방', 25, 'a3 r3 poison', 'm3; h2 r1', 2],
      ['소금 방패', 13, 'sh2 r3; xp1', 'm4; wall r1', 2],
      ['말린 해파리', 46, 'a2 r3 root poison; xp1', 'm3; st strong r2', 3],
      ['할머니 손', 62, 'h6 r3; xp1', 'm2; h3 r2', 3],
      ['소금 폭풍', 54, 'a2 r3 all; xp2; X', 'm4; d0 r3 t2 mark', 4],
      ['결정 가시', 23, 'a3 r4 p2 bleed', 'wall r3; m3', 4],
      ['바다 재우기', 9, 'tide-1; hall3 r4; xp1', 'tide+1; m4', 5],
      ['맹독', 41, 'a4 r3 poison bleed; xp1', 'm3; sh1 r4', 5],
      ['오래된 소금', 18, 'hall6 r4; xp2; X', 'm4; h4 r2', 6],
      ['하얀 재', 57, 'a4 r3 t3 poison; xp2; X', 'rec2; m3; X', 6],
    ],
    smug: [
      ['슬쩍 긋기', 11, 'a2 pair1', 'm4'],
      ['뒷주머니', 23, 'a2; loot1', 'm3; loot1'],
      ['낚싯줄 덫', 48, 'trap3 r2; xp1', 'm4; trap2 r1'],
      ['연막', 6, 'a1 disarm', 'm4; st hide; X'],
      ['등 뒤의 칼', 34, 'a3 pair2; xp1', 'm3'],
      ['던지는 갈고리', 27, 'a2 r3 pull1', 'm5'],
      ['뱃삯 흥정', 57, 'a2 coin2; xp1', 'loot2; m2'],
      ['지붕 넘기', 14, 'a2 bleed', 'm5 jump'],
      ['야반도주', 9, 'a4 bleed; m2; xp2; X', 'm3; rec1; X'],
      ['가짜 상자', 66, 'a3 push1', 'm2; h2'],
      ['두 번 긋기', 19, 'a2 t2 pair1; xp1', 'm4; loot1', 2],
      ['녹슨 압정', 43, 'trap4 r3; xp1', 'm4; d1 r1', 2],
      ['망보기', 8, 'd0 r3 t2 mark; xp1', 'm3; st strong', 3],
      ['무거운 자루', 62, 'a4 coin2; xp1', 'loot3; m3', 3],
      ['어둠 속으로', 5, 'a3 pair2; st hide; X', 'm6', 4],
      ['목덜미', 31, 'a4 p2 pair2; xp1', 'm3; d0 r1 disarm', 4],
      ['폭죽 상자', 52, 'd2 r3 all; xp2; X', 'm4 jump; trap3 r1', 5],
      ['칼 세 자루', 25, 'a3 r3 t3; xp1', 'm5; loot1', 5],
      ['마지막 거래', 38, 'a6 coin3 pair2; xp2; X', 'm4; h4', 6],
      ['그림자 셋', 7, 'a4 t2 pair2 bleed', 'm5 jump; st strong', 6],
    ],
    ringer: [
      ['망치질', 63, 'a4', 'm2; sh1'],
      ['낮은 울림', 72, 'a2 all push1; xp1', 'm3'],
      ['금 간 종', 54, 'a3 push2', 'm3'],
      ['귀 막아', 39, 'a2 stun; xp1; X', 'm3; st strong'],
      ['받침대 세우기', 28, 'sh2; ret1', 'm2; h2'],
      ['먼 종소리', 81, 'a2 r2 all; xp1', 'm2; d0 r2 mark'],
      ['쇳물 붓기', 68, 'a3 p3 bleed', 'wall r1; m2'],
      ['종줄 당기기', 45, 'a2 r3 pull2', 'm4'],
      ['열두 번 울림', 88, 'a4 all push2; xp2; X', 'rec1; m2; X'],
      ['달군 망치', 59, 'a5 push1', 'm3; sh1', 2],
      ['맑은 소리', 33, 'hall2 r3; xp1', 'm3; st strong r2', 2],
      ['울리는 바닥', 76, 'a3 all push1; xp1', 'm3; d1 r1', 3],
      ['무거운 발걸음', 41, 'a4 root', 'm4; sh1', 3],
      ['깨진 음', 49, 'a3 all disarm; xp2; X', 'm3; ret2', 4],
      ['종틀 방패', 21, 'sh3; ret2; xp1', 'm3; sh1 r2', 4],
      ['큰 종', 84, 'a7 push2; xp1', 'm3; h2', 5],
      ['메아리', 56, 'a3 r3 t3 push1; xp1', 'rec2; m2; X', 5],
      ['온 마을에 울리는', 90, 'a5 r2 all stun; xp3; X', 'm3; hall2 r2', 6],
      ['수리 끝', 37, 'a5 p2; sh2', 'h4; m3', 6],
    ],
    tamer: [
      ['휘파람', 26, 'sum pet; xp1', 'm3; pet'],
      ['물어 와', 32, 'pet1', 'm3; loot2'],
      ['장갑 낀 손', 41, 'a3', 'm4'],
      ['새총', 24, 'a2 r3', 'm4'],
      ['둥지 틀기', 58, 'sum pet; hall1 r3', 'm3; h2 r3'],
      ['쪼아라', 17, 'pet1; a1 r3', 'm3; sh1 r3'],
      ['빵 부스러기', 64, 'a2 r3 pull2', 'm2; h3 r3'],
      ['깃털 바람', 46, 'a2 all push1; xp1', 'm5 jump'],
      ['떼 부르기', 35, 'sum pet; sum pet; xp2; X', 'rec1; m3; X'],
      ['눈 가리기', 13, 'a1 r3 disarm; xp1', 'm3; st strong r3'],
      ['높이 날아', 20, 'pet2; xp1', 'm4; pet', 2],
      ['날카로운 돌', 29, 'a3 r3 bleed', 'm4; loot1', 2],
      ['새끼 돌보기', 52, 'sum pet; h3 r3; xp1', 'm3; hall1 r3', 3],
      ['같이 노려', 38, 'a3 r3 pair2; xp1', 'm4; d0 r3 mark', 3],
      ['두 번 휘파람', 15, 'pet1; pet1; xp2; X', 'm4; pet', 4],
      ['폭풍 앞의 새', 10, 'a3 r3 t2 push1; xp1', 'm6 jump', 4],
      ['대장 갈매기', 44, 'sum pet; pet2; xp1', 'm4; sh1 r4', 5],
      ['하늘 가득', 61, 'd2 r4 all; xp2; X', 'rec2; m2; X', 5],
      ['오랜 친구', 22, 'pet3; a3 r3; xp1', 'm4; hall2 r4', 6],
      ['돌아온 떼', 48, 'sum pet; sum pet; pet2; xp2; X', 'm5; h3 r3', 6],
    ],
    seer: [
      ['물그릇', 30, 'a2 r3', 'm4'],
      ['밀물 점', 16, 'tide+1; a2 r3 hi1; xp1', 'm3; tide+1'],
      ['썰물 점', 18, 'tide-1; a2 r3 lo1; xp1', 'm3; tide-1'],
      ['멈춘 물', 53, 'hold; a2 r3; xp1', 'm3; hold'],
      ['떠밀기', 42, 'a2 r3 push2', 'm4'],
      ['젖은 손', 37, 'a2 r3 wet2', 'm3; h2'],
      ['물의 끈', 24, 'd0 r3 t2 root; xp1', 'm3; st strong r2'],
      ['잔잔한 말', 55, 'h3 r3', 'm3; sh1 r3'],
      ['보름사리', 12, 'tide+2; a4 r3 hi1; xp2; X', 'rec1; m3; X'],
      ['거꾸로 흐르기', 69, 'a3 r3 pull3', 'm4 jump'],
      ['큰 물결', 47, 'a2 r3 t2 push2; xp1', 'm4; tide+1', 2],
      ['마른 길', 21, 'tide-1; hall2 r3; xp1', 'm5; tide-1', 2],
      ['깊은 눈', 33, 'a3 r4 wet2 mark; xp1', 'm3; hold', 3],
      ['물거울', 14, 'sh2 r3; st hide r3; X', 'm4; h2 r3', 3],
      ['달의 손짓', 40, 'a3 r4 hi2 lo2; xp1', 'm4; st strong', 4],
      ['가라앉히기', 60, 'd2 r3 t2 root; xp1', 'm3; tide+1; h1', 4],
      ['그믐', 11, 'tide-2; a4 r4 t2 lo2; xp2; X', 'm5; sh1', 5],
      ['해일', 71, 'a3 r3 all push3; xp2; X', 'm4; tide+1', 5],
      ['모든 물때', 28, 'a5 r4 wet3; xp1', 'rec2; m4; X', 6],
      ['고요한 바다', 9, 'hold; hall4 r4; xp1', 'm5; tide-1', 6],
    ],
  };
  D.cards = {};
  for (const c in C) C[c].forEach((x, i) => {
    const id = c + i;
    D.cards[id] = { id, cls: c, name: x[0], init: x[1], top: x[2], bot: x[3], lv: x[4] || 1 };
  });

  D.perks = {
    calm: '약한 패(-1) 두 장 빼기',
    push: '+1 패 두 장 넣기',
    edge: '+2 패 한 장 넣기',
    body: '최대 체력 +2',
  };

  // 행동의 m, a 숫자는 기본값에 더하는 값
  D.monsters = {
    pet: { name: '길들인 갈매기', pet: 1, hp: 3, m: 4, a: 1, r: 1, fly: 1, coin: 0, acts: [[0, 'm0; a0']] },
    crab: { name: '녹슨 게', hp: 6, m: 2, a: 2, r: 1, shield: 1, coin: 1, acts: [[50, 'm0; a0'], [72, 'm-1; a1'], [30, 'sh1; a-1'], [55, 'm0; a0 push1'], [38, 'm1; a-1'], [80, 'a1 all']] },
    eel: { name: '전깃장어', hp: 5, m: 4, a: 2, r: 1, swim: 1, coin: 1, acts: [[24, 'm0; a0 wet1'], [18, 'm1; a-1'], [40, 'm0; a0 wet2'], [62, 'm-1; a1'], [33, 'a0 all wet1'], [12, 'm0; st hide']] },
    rat: { name: '부두 쥐떼', hp: 4, m: 4, a: 1, r: 1, coin: 1, acts: [[10, 'm0; a0'], [17, 'm1; a0'], [28, 'm0; a0 poison'], [35, 'm-1; a1'], [22, 'm0; a0 bleed'], [45, 'a0; h2']] },
    snail: { name: '먹물 고둥', hp: 5, m: 1, a: 2, r: 4, coin: 1, acts: [[60, 'm0; a0'], [75, 'a1'], [52, 'm0; a-1 poison'], [84, 'a0 t2'], [48, 'm1; a-1'], [66, 'sh2; a-1']] },
    sailor: { name: '물귀신 선원', hp: 8, m: 2, a: 3, r: 1, coin: 1, acts: [[46, 'm0; a0'], [58, 'm0; a0'], [70, 'm-1; a1'], [32, 'm1; a-1 root'], [64, 'm0; a0 pull1'], [25, 'h3; m0']] },
    gull: { name: '외눈 갈매기', hp: 4, m: 4, a: 2, r: 1, fly: 1, coin: 1, acts: [[14, 'm0; a0'], [21, 'm1; a0'], [37, 'm0; a0 bleed'], [29, 'a0; m0'], [50, 'm0; a1'], [9, 'm0; a-1 disarm']] },
    lamp: { name: '초롱아귀', hp: 11, m: 2, a: 3, r: 1, swim: 1, coin: 2, acts: [[65, 'm0; a0'], [78, 'm0; a1'], [42, 'd0 r3 pull2; a0'], [56, 'm0; a0 bleed'], [88, 'a1 all'], [31, 'm1; a-1']] },
    priest: { name: '따개비 사제', hp: 6, m: 2, a: 1, r: 3, coin: 2, acts: [[53, 'hall3 r3; a0'], [69, 'm0; a0 poison'], [20, 'st strong r3; a0'], [82, 'sum rat'], [47, 'm0; a1'], [34, 'sh1; m0; a0']] },
    captain: { name: '유령 선장', boss: 1, hp: 6, m: 2, a: 3, r: 1, coin: 5, acts: [[52, 'm0; a0'], [36, 'd0 r4 pull3; a0'], [68, 'm0; a0 all'], [79, 'sum sailor; a-1'], [44, 'm1; a0 bleed'], [60, 'a0 r3 t2']] },
    abbot: { name: '따개비 대사제', boss: 1, hp: 6, m: 1, a: 2, r: 3, shield: 1, coin: 5, acts: [[50, 'm0; a0 poison'], [30, 'sh1; hall3 r4; a0'], [74, 'sum crab; a0'], [62, 'a0 r3 t3'], [40, 'tide+1; a0 root'], [83, 'sum priest; m0']] },
    conch: { name: '철문 소라', boss: 1, hp: 7, m: 2, a: 3, r: 1, shield: 1, coin: 5, acts: [[60, 'm0; a0'], [35, 'sh2; ret2; a-1'], [75, 'm0; a0 all push2'], [48, 'tide+1; m1; a0'], [85, 'a1 r3 t2'], [55, 'sum crab; a-1']] },
    bell: { name: '종지기', boss: 1, hp: 8, m: 2, a: 2, r: 2, fly: 1, coin: 5, acts: [[50, 'm0; a0 t2'], [28, 'tide+1; a0 r4'], [66, 'a0 r2 all; h1'], [80, 'sum sailor; m0'], [40, 'tide-1; m2; a1 r1'], [72, 'd1 r5 all; a0'], [33, 'm0; a0 disarm']] },
  };

  // act: 자기 차례에 쓰는 행동. pas: 늘 적용. once: 시나리오에 한 번, 아니면 길게 쉬면 다시 씀
  D.items = {
    herb: { name: '쑥 찜질', price: 10, act: 'h3', once: 1 },
    boots: { name: '물장화', price: 20, act: 'm2' },
    whet: { name: '숫돌', price: 18, act: 'st strong' },
    plank: { name: '문짝 방패', price: 22, act: 'sh1' },
    hook: { name: '작살', price: 25, act: 'a2 r3' },
    note: { name: '항해 수첩', price: 30, act: 'rec1', once: 1 },
    moon: { name: '달 추', price: 28, act: 'tide-1' },
    shell: { name: '고래 나팔', price: 28, act: 'tide+1' },
    saltbag: { name: '소금 자루', price: 16, act: 'wall r2', once: 1 },
    vest: { name: '누비 조끼', price: 35, pas: 'hp3', text: '최대 체력 +3' },
    fins: { name: '오리발', price: 40, pas: 'swim', text: '얕은 물·깊은 물을 자유롭게 다녀요' },
    charm: { name: '등대 부적', price: 45, pas: 'charm', text: '첫 피해 한 번을 막아요' },
  };

  /* 지도: 두 줄마다 반 칸 밀린 육각 칸
     # 벽   . 높은 곳   - 중간   ~ 낮은 곳   o 장애물   ^ 덫   D 문   $ 상자   % 낮은 곳 상자
     V 수문   E 출구   S 시작   숫자·영문 소문자: 아래 mon 의 몬스터 [종류, 높이(2 높음), 정예, 필요한 인원] */
  D.scenarios = [
    { id: 1, name: '첫 물때', tune: [1.1, 0], next: [2], goal: { t: 'kill' }, tide: [0, 0, 1, 1], gold: 8,
      intro: '너울목은 한 해에 한 뼘씩 가라앉는 항구예요. 어젯밤, 물에 잠긴 종탑에서 종소리가 났어요. 부두 창고에 쥐떼가 몰려들었다는 소식이 첫 번째 일감이에요.',
      outro: '쥐들은 도망치는 중이었어요. 물 아래에서 올라오는 무언가로부터요.',
      tips: ['카드 두 장을 골라요. 먼저 고른 카드의 숫자가 내 순서예요. 작을수록 빨라요.', '내 차례에는 한 장은 위쪽, 다른 한 장은 아래쪽을 써요.', '파란 칸은 물에 잠긴 칸이에요. 들어갈 때 이동이 2 들어요.'],
      mon: { 1: ['rat', 2], 2: ['rat', 1], 3: ['crab', 2], 4: ['rat', 2, 0, 3], 5: ['crab', 2, 0, 4], 6: ['rat', 2], 7: ['crab', 2, 1], 8: ['rat', 2], 9: ['gull', 2, 0, 3] },
      map: ['###################', '#S.--..1.##..-.6..#', '#SS.~-.4.##.~~-.8.#', '#S.o~~-..D..~~o.7.#', '#SS.~-.3.##.-~-...#', '#S.--.2.5##.$.-.9.#', '###################'] },
    { id: 2, name: '젖은 계단', tune: [1.6, 0], next: [3], goal: { t: 'exit' }, tide: [0, 1, 2, 1], gold: 10,
      intro: '창고 바닥 아래로 계단이 이어져요. 물이 차올랐다 빠지기를 되풀이하니, 때를 맞춰 건너야 해요.',
      outro: '계단 끝에는 새로 켜진 등불이 있었어요. 누군가 이 아래에 살고 있어요.',
      tips: ['위쪽 물때표에서 다음 물높이를 볼 수 있어요.', '낮은 칸은 만조가 되면 깊은 물이 돼요. 못 헤엄치는 사람은 휩쓸려서 2 피해를 받아요.', '모두 출구 칸에 서면 이겨요. 문은 걸어 들어가면 열려요.'],
      mon: { 1: ['rat', 1], 2: ['crab', 2], 3: ['snail', 2], 4: ['eel', 0, 0, 3], 5: ['snail', 2, 0, 4], 6: ['snail', 2], 7: ['rat', 2], 8: ['crab', 2, 1] },
      map: ['####################', '#S..-~~-..##.-~~.#E#', '#SS.~~~-1.##7~~-.#E#', '#S..~~~~.2D..~~..DE#', '#SS.-~4~-.##.~~~8#E#', '#S.o-~~-3.##6.-~.#E#', '#####%~-.5##..$-.###', '####################'] },
    { id: 3, name: '세 개의 수문', tune: [1.5, 1], next: [4, 5], goal: { t: 'valve' }, tide: [1, 2, 2, 1, 0], gold: 12,
      intro: '등불을 켠 사람은 늙은 수문지기였어요. 그는 지도를 내밀며 말했어요. 수문 세 개를 모두 돌려야 길이 드러난다고요.',
      outro: '물이 빠지자 두 갈래 길이 드러났어요. 왼쪽은 배들의 무덤, 오른쪽은 소금 창고예요.',
      tips: ['수문 칸에서 이동을 마치면 수문이 돌아가요.', '카드가 떨어지면 탈진해요. 버린 카드가 2장 이상이면 숨을 고르거나 길게 쉴 수 있어요.'],
      mon: { 1: ['crab', 2], 2: ['eel', 0], 5: ['eel', 0, 0, 3], 7: ['crab', 2, 1], 8: ['rat', 2], 9: ['rat', 2, 0, 3], a: ['snail', 2], b: ['sailor', 2, 0, 3] },
      map: ['####################', '#V.1-~~~-##..-.V####', '#..--~2~-##.~~-.####', '##..-~~~-.D.~~~8.###', '#S.o-~~--##-~~..#..#', '#SS.~~~~-##.7.-.Da.#', '#SS.-~5~-##.~~-.#.b#', '#S..--~--##9-.$.#-V#', '####################'] },
    { id: 4, name: '배들의 무덤', tune: [0.7, 0], next: [6], goal: { t: 'boss' }, tide: [2, 1, 0, 1], gold: 14,
      intro: '부서진 배들이 층층이 쌓여 있어요. 갑판 사이로 물에 분 발자국이 찍혀 있네요. 발자국은 모두 종탑 쪽을 향해요. 가장 큰 배에서는 아직도 선장이 명령을 내리고 있어요.',
      outro: '선장이 닻을 내려놓자 배들이 조용해졌어요. 선원들은 종소리에 불려 가는 중이었어요. 항해일지의 마지막 줄: "종을 울리는 건 바람이 아니다."',
      mon: { 1: ['sailor', 2], 2: ['gull', 2], 3: ['sailor', 2, 0, 3], 4: ['eel', 0], 5: ['gull', 2], 6: ['sailor', 2], 7: ['gull', 2, 0, 4], 9: ['captain', 2], a: ['sailor', 2, 0, 3], b: ['gull', 2, 0, 4] },
      map: ['#####################', '#S.-~~-.1##.-~-.##..#', '#SS.-~~-.##5~~-.#..-#', '#S.o~~4~-D..~~o.D.-~#', '#SS.-~~-3##.~~-6#.9-#', '#S.-~%~-.##.-~..#a.b#', '##.--~-2.##.7.$-##..#', '#####################'] },
    { id: 5, name: '소금 창고', tune: [0.65, 0], next: [6], goal: { t: 'boss' }, tide: [0, 1, 0, 1, 2], gold: 14,
      intro: '벽마다 하얀 소금이 돋은 창고예요. 안쪽에서 낮은 기도 소리가 들려요. 따개비를 뒤집어쓴 사람들과, 그들을 이끄는 대사제예요.',
      outro: '대사제의 향로가 꺼졌어요. 사제들은 종지기를 섬기고 있었어요. 향로에서 나온 열쇠에는 소라 무늬가 새겨져 있어요.',
      mon: { 1: ['rat', 2], 2: ['priest', 2], 3: ['rat', 2, 0, 3], 4: ['crab', 2], 5: ['snail', 2], 6: ['crab', 2], 7: ['priest', 2, 0, 3], 8: ['rat', 2, 0, 4], 9: ['abbot', 2], a: ['crab', 2, 0, 3], b: ['snail', 2, 0, 4] },
      map: ['#####################', '#S..o-1##.$.-##.-..##', '#SS.-~-##.5.~##.~~-.#', '#S..~~-.D-.~6.D.~~9.#', '#SS.-~2##~-.7##.~-..#', '#S.^-.4##..-.##a.-b.#', '####.3.##8.$-##..-.##', '#####################'] },
    { id: 6, name: '철문 소라', tune: [0.6, 0], next: [7, 8], goal: { t: 'boss' }, tide: [0, 1, 1, 2, 1], gold: 20,
      intro: '종탑으로 가는 다리를 거대한 소라가 막고 있어요. 껍데기 입구에는 옛 항구의 철문이 그대로 박혀 있어요.',
      outro: '소라가 쓰러지자 철문이 열렸어요. 바람이 거센 윗길과, 숨을 참아야 하는 아랫길이 보여요.',
      mon: { 1: ['crab', 2], 2: ['eel', 0], 3: ['snail', 2, 0, 3], 4: ['rat', 2], 5: ['conch', 2], 6: ['crab', 2], 7: ['snail', 2, 0, 3], 8: ['crab', 2, 0, 4] },
      map: ['#####################', '#S.-~-.1##.-~~-...###', '#SS.~~-.##..-~~-.6.##', '#S.o~~~2##o~~~-...8##', '#SS.~~-.D.~~~~-.5..##', '#S.o~-.3##o~~~-...$##', '#SS.~~-.##..-~~-.7.##', '#S.-~-4.##.-~~-...###', '#####################'] },
    { id: 7, name: '바람 부는 지붕', next: [9], goal: { t: 'survive', n: 12 }, tide: [1, 2, 2, 2], gold: 18,
      intro: '지붕과 지붕을 건너는 윗길이에요. 배를 부르는 신호불을 피웠으니, 배가 올 때까지만 버티면 돼요.',
      outro: '뱃머리가 지붕에 닿았어요. 사공이 말해요. 종지기는 원래 이 마을 사람이었다고요.',
      wave: { every: 2, t: ['gull', 'rat', 'gull', 'sailor'] },
      mon: { 1: ['gull', 2], 2: ['gull', 2], 3: ['rat', 2], 4: ['gull', 2, 1, 3], 5: ['sailor', 2, 0, 4], 9: ['wave', 2] },
      map: ['############', '#9..-~~-..9#', '#.1.-~-..2.#', '#..o.S.o..-#', '#-~-SSS-~~~#', '#..o.SS.o..#', '#.3.-~-..4.#', '#9..-~~-.59#', '############'] },
    { id: 8, name: '숨은 물길', tune: [1.5, 0], next: [9], goal: { t: 'exit' }, tide: [2, 2, 1, 0, 0, 1], gold: 18,
      intro: '아랫길은 물속으로 나 있어요. 바닥이 드러나는 짧은 시간 안에 지나가야 해요. 어둠 속에 초록 불빛이 흔들려요.',
      outro: '물길 끝 벽에 아이의 그림이 있었어요. 종을 치는 사람과, 그 옆에서 손을 흔드는 사람들.',
      mon: { 1: ['lamp', 0], 2: ['eel', 0], 3: ['eel', 0], 4: ['snail', 2, 0, 3], 5: ['lamp', 0], 6: ['snail', 2], 7: ['eel', 0, 0, 4] },
      map: ['#####################', '#S..-~~~~##~~-~~##.E#', '#SS.-~2~1##~o~~~#-.E#', '#S.o~~~~-D~~~5~-D..E#', '#SS.-~~3~##~~~o~#-6E#', '#S..-~%~4##-~~7.##.E#', '#####################'] },
    { id: 9, name: '종탑 아래', tune: [0.55, -1], next: [10], goal: { t: 'valve' }, tide: [1, 0, 1, 2, 2], gold: 22,
      intro: '종탑의 물을 빼려면 네 개의 수문이 필요해요. 사제들이 마지막 의식을 준비하고 있어요.',
      outro: '물이 무너지듯 빠지고, 나선 계단이 드러났어요. 꼭대기에서 종이 한 번 울려요.',
      mon: { 1: ['priest', 2], 2: ['sailor', 2], 3: ['lamp', 0, 0, 3], 4: ['sailor', 2, 1], 5: ['priest', 2, 0, 4], 6: ['gull', 2, 0, 3], 7: ['gull', 2, 0, 4], 8: ['snail', 2, 0, 4], 9: ['lamp', 2, 0, 4], a: ['priest', 2, 0, 3], b: ['gull', 2, 0, 3], c: ['sailor', 2, 0, 3] },
      map: ['#####################', '#V..-~~-##...-##...V#', '#.o.~~~~##1..2##.~-.#', '#S..-~3~.D-~..#..~~.#', '#SS.~~~~##.~~4Dc.~~.#', '#SS.-~~-##.5-.##.a~.#', '#S.o~~~6##..$.##..-b#', '#V..-~~7##.8.-##.9.V#', '#####################'] },
    { id: 10, name: '종지기', tune: [0.65, 0], next: [], goal: { t: 'boss' }, tide: [0, 1, 2, 1], gold: 40,
      intro: '종지기는 마을이 잠긴 줄도 모르고, 돌아오지 않는 배들을 위해 아직도 종을 치고 있어요. 이제 그만 쉬게 해 줄 시간이에요.',
      outro: '마지막 종소리가 멎자 물이 천천히 내려갔어요. 아침이 되자 너울목에는 백 년 만에 마른 광장이 드러났어요. 사람들은 그 한가운데 종을 다시 걸고, 배가 돌아올 때만 치기로 했어요.',
      mon: { 1: ['sailor', 2], 2: ['sailor', 2], 3: ['gull', 2, 0, 3], 4: ['gull', 2, 0, 4], 5: ['priest', 2], 6: ['gull', 2, 0, 3], b: ['bell', 2] },
      map: ['######################', '#S.-~-.##.-~~~-..#####', '#SS.~~1##..-~~-.2..###', '#S.o~~-##o~~~~~-o...##', '#SS.~~~.D.-~~~-..b..##', '#S.o~~5##o~~~~~-o...##', '#SS.~~-##..-~~-.3.4###', '#S.-~6.##.-~~~-..#####', '######################'] },
  ];

  D.status = {
    poison: { n: '독', i: '☠', d: '공격받을 때 +1 피해. 치료하면 사라지고 회복은 안 돼요.' },
    bleed: { n: '출혈', i: '🩸', d: '차례 시작마다 1 피해. 치료하면 사라져요.' },
    root: { n: '묶임', i: '⛓', d: '다음 차례가 끝날 때까지 이동 못 해요.' },
    disarm: { n: '빈손', i: '✋', d: '다음 차례가 끝날 때까지 공격 못 해요.' },
    stun: { n: '기절', i: '💫', d: '다음 차례를 쉬어요.' },
    mark: { n: '표식', i: '🎯', d: '다음에 받는 공격은 패를 두 장 뽑아 좋은 쪽을 써요.' },
    strong: { n: '기세', i: '🔥', d: '공격할 때 패를 두 장 뽑아 좋은 쪽을 써요. 다음 차례 끝까지예요.' },
    hide: { n: '은신', i: '🌫', d: '적이 나를 노리지 못해요. 다음 차례 끝까지예요.' },
  };
  root.MD = D;
})(R);
/* 물때 - 규칙. 화면을 모르는 순수 계산이라 브라우저와 서버가 같은 파일을 씀
   act(상태, 행동) -> 새 상태. 화면에 보여 줄 일은 S.fx 에 순서대로 쌓임 */
(function (root) {
  const D = root.MD;
  const G = {};
  const clone = o => JSON.parse(JSON.stringify(o));
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const K = (q, r) => q + ',' + r;
  const P = k => k.split(',').map(Number);
  const dist = (a, b) => { const [q, r] = P(a), [s, t] = P(b), x = q - s, y = r - t; return (Math.abs(x) + Math.abs(y) + Math.abs(x + y)) / 2; };
  const near = k => { const [q, r] = P(k); return DIRS.map(d => K(q + d[0], r + d[1])); };
  const XP = [0, 22, 52, 88, 130, 178];
  const TIDE = ['썰물', '반물', '만조'];
  Object.assign(G, { clone, dist, near, XP, TIDE, P, K });

  function rnd(S) {
    S.seed = (S.seed + 0x6D2B79F5) | 0; S.rolls = (S.rolls || 0) + 1;
    let t = S.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const shuffle = (S, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- 행동 문법
  const cache = {};
  function parse(str) {
    if (cache[str]) return cache[str];
    const steps = str.split(';').map(s => {
      const w = s.trim().split(/\s+/), m = /^([a-zA-Z]+?)([+-]?\d+)?$/.exec(w[0]);
      const o = { v: m[1], n: m[2] === undefined ? 0 : +m[2], t: 1, st: [] };
      if (o.v === 'st') { o.st.push(w[1]); w.splice(1, 1); }
      if (o.v === 'sum') { o.what = w[1]; w.splice(1, 1); }
      w.slice(1).forEach(x => {
        const y = /^([a-z]+?)(\d+)?$/.exec(x), k = y[1], n = +y[2];
        if (k === 'all' || k === 'jump' || k === 'adv') o[k] = 1;
        else if (D.status[k]) o.st.push(k);
        else o[k] = n;
      });
      return o;
    });
    return cache[str] = steps;
  }
  G.parse = parse;

  G.describe = (str, base) => parse(str).map(o => {
    const st = o.st.map(s => D.status[s].n).join('·'), rg = o.r ? ` · 거리 ${o.r}` : '', tg = o.all ? (o.r ? ' · 범위 안 전부' : ' · 맞닿은 적 전부') : o.t > 1 ? ` · 대상 ${o.t}` : '';
    const val = (b) => base ? Math.max(0, base[b] + o.n) : o.n;
    const extra = [o.p && `관통 ${o.p}`, o.push && `밀기 ${o.push}`, o.pull && `당기기 ${o.pull}`, st, o.adv && '패 두 장 중 좋은 쪽',
      o.wet && `적이 물속이면 +${o.wet}`, o.self && `내가 물속이면 +${o.self}`, o.hi && `만조면 +${o.hi}`, o.lo && `썰물이면 +${o.lo}`, o.coin && `이번에 동전을 주웠으면 +${o.coin}`, o.pair && `적 옆에 동료가 있으면 +${o.pair}`].filter(Boolean).join(', ');
    const ex = extra ? ` (${extra})` : '';
    switch (o.v) {
      case 'm': return `이동 ${val('m')}${o.jump ? ' (도약)' : ''}`;
      case 'a': return `공격 ${val('a')}${base && !o.r && base.r > 1 ? ` · 거리 ${base.r}` : rg}${tg}${ex}`;
      case 'd': return o.n ? `바로 피해 ${o.n}${rg}${tg}${ex}` : `${extra}${rg}${tg}`;
      case 'h': return `회복 ${o.n}${o.r ? rg : ' · 나'}`;
      case 'hall': return `모두 회복 ${o.n}${rg}`;
      case 'sh': return `방어 ${o.n}${o.r ? rg : ''}`;
      case 'ret': return `반격 ${o.n}`;
      case 'st': return `${st}${o.r ? rg : ' · 나'}`;
      case 'wall': return `소금벽 세우기${rg}`;
      case 'trap': return `덫 놓기 ${o.n}${rg}`;
      case 'loot': return `줍기 ${o.n}`;
      case 'rec': return `버린 카드 ${o.n}장 되찾기`;
      case 'hold': return '다음 라운드까지 물높이 그대로';
      case 'pet': return `내 갈매기 바로 움직이고 공격${o.n ? ` (+${o.n})` : ''}`;
      case 'tide': return o.n > 1 ? '물높이를 만조로' : o.n < -1 ? '물높이를 썰물로' : o.n > 0 ? '물높이 올리기' : '물높이 내리기';
      case 'sum': return `${D.monsters[o.what].name} 부르기`;
      case 'xp': return `경험 ${o.n}`;
      case 'X': return '쓰면 소멸';
    }
    return '';
  });

  // ---------- 캠페인
  G.newGame = (seed, classes, diff) => ({
    v: 1, screen: 'town', seed: seed | 0, rolls: 0, diff: diff || 0, done: [], open: [1], seq: 0, fx: [], battle: null, last: null,
    party: classes.map(newHero), bench: {},
  });
  const newHero = c => { const l = Object.values(D.cards).filter(x => x.cls === c && x.lv === 1).map(x => x.id); return { cls: c, lv: 1, xp: 0, gold: 10, pool: l, deck: l.slice(), perks: [], items: [] }; };
  // 새로 온 인물도 같은 레벨에서 시작. 레벨마다 카드 한 장과 패 다듬기 하나
  G.heroAt = (c, lv) => {
    const h = newHero(c); h.lv = lv; h.xp = XP[lv - 1];
    for (let l = 2; l <= lv; l++) { const two = Object.values(D.cards).filter(x => x.cls === c && x.lv === l); h.pool.push((two[l % 2] || two[0]).id); h.perks.push(['calm', 'push', 'body'][l % 3]); }
    h.deck = h.pool.slice(-D.classes[c].hand); return h;
  };
  // 난이도: 쉬움(-1) 보통(0) 어려움(1). 몬스터 체력 배수와 공격 추가
  G.HARD = { '-1': [.8, 0], 0: [1, 0], 1: [1.35, 0] };
  // 단계마다 세기 맞추기: [몬스터 체력 배수, 공격 더하기]
  const tune = B => D.scenarios.find(s => s.id === B.scn).tune || [1, 0];
  G.rage = u => !!(u.t && D.monsters[u.t].boss && u.hp * 2 <= u.max);
  // 이번 라운드에서 i 라운드 뒤의 물높이
  G.tideAt = (B, i) => i < 1 || (i === 1 && B.hold) ? B.tide : D.scenarios.find(s => s.id === B.scn).tide[(B.round - 1 + i) % D.scenarios.find(s => s.id === B.scn).tide.length];
  G.canLevel = h => h.lv < 6 && h.xp >= XP[h.lv];
  G.maxHp = h => { const c = D.classes[h.cls]; return c.hp + c.grow * (h.lv - 1) + 2 * h.perks.filter(p => p === 'body').length + (h.items.includes('vest') ? 3 : 0); };
  G.level = S => Math.max(0, Math.min(5, Math.round(S.party.reduce((a, h) => a + h.lv, 0) / S.party.length) - 1));

  function modDeck(perks) {
    const d = [0, 0, 0, 0, 0, 1, 1, 1, 1, -1, -1, -1, -1, 2, 'x', 'c'];
    (perks || []).forEach(p => {
      if (p === 'calm') for (let i = 0; i < 2; i++) { const j = d.indexOf(-1); if (j >= 0) d.splice(j, 1); }
      if (p === 'push') d.push(1, 1);
      if (p === 'edge') d.push(2);
    });
    return d;
  }

  // ---------- 싸움 준비
  function startBattle(S, id) {
    const sc = D.scenarios.find(s => s.id === id), L = G.level(S), n = S.party.length;
    const B = S.battle = { scn: id, L, df: S.diff, round: 1, phase: 'pick', cells: {}, units: [], order: [], ti: -1, tide: sc.tide[0], queue: [], pending: null, seen: {}, decks: {}, acts: {}, num: {}, over: null, waveN: 0, wavePts: [], log: [] };
    const starts = [], mons = [];
    sc.map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') return;
      const c = { x, y, h: 2 }, k = K(x - (y - (y & 1)) / 2, y);
      if (ch === '-') c.h = 1; else if (ch === '~') c.h = 0;
      else if (ch === 'o') c.ob = 'rock'; else if (ch === '^') c.trap = 2 + Math.ceil(L / 2);
      else if (ch === 'D') c.door = 1; else if (ch === '$') c.chest = 1; else if (ch === '%') { c.chest = 1; c.h = 0; }
      else if (ch === 'V') c.valve = 1; else if (ch === 'E') c.exit = 1; else if (ch === 'S') starts.push(k);
      else if (sc.mon[ch]) { const m = sc.mon[ch]; c.h = m[1]; if (m[0] === 'wave') B.wavePts.push(k); else if (!m[3] || m[3] <= n) mons.push([m[0], k, m[2]]); }
      B.cells[k] = c;
    }));
    S.party.forEach((h, i) => {
      const hp = G.maxHp(h), id = 'h' + i;
      B.units.push({ id, side: 'h', i, cls: h.cls, k: starts[i], hp, max: hp, st: {}, sh: 0, ret: 0, hand: h.deck.slice(), disc: [], lost: [], pick: [], used: {}, xp: 0, coin: 0, swim: D.classes[h.cls].swim || h.items.includes('fins') ? 1 : 0 });
      B.decks[id] = { draw: shuffle(S, modDeck(h.perks)), disc: [] };
    });
    B.decks.m = { draw: shuffle(S, modDeck()), disc: [] };
    mons.forEach(m => spawn(S, m[0], m[1], m[2]));
    reveal(S, starts[0]);
    S.screen = 'battle'; S.last = null;
    log(S, `${sc.name} 시작`);
  }
  function spawn(S, t, k, e) {
    const B = S.battle, m = D.monsters[t], L = B.L; B.num[t] = (B.num[t] || 0) + 1;
    const hard = m.pet ? 1 : G.HARD[B.df || 0][0] * tune(B)[0], hp = Math.round((m.boss ? m.hp * (.4 + .8 * S.party.length) * (1 + .16 * L) : m.hp * (1 + .2 * L) * (e ? 1.5 : 1)) * hard);
    const u = { id: t + B.num[t], side: m.pet ? 'a' : 'm', t, num: B.num[t], e: e ? 1 : 0, k, hp, max: hp, st: {}, sh: 0, ret: 0, swim: m.swim || 0, fly: m.fly || 0 };
    B.units.push(u); return u;
  }
  G.stats = (B, u) => { const m = D.monsters[u.t], g = G.rage(u) ? 1 : 0; return { m: m.m + g, a: m.a + Math.floor(B.L / 2) + (u.e || 0) + g + (m.pet ? 0 : G.HARD[B.df || 0][1] + tune(B)[1]), r: m.r, shield: (m.shield || 0) }; };
  G.nameOf = u => u.side === 'h' ? D.classes[u.cls].who : D.monsters[u.t].name + (D.monsters[u.t].boss ? '' : ' ' + u.num);
  function reveal(S, k) {
    const B = S.battle, q = [k], got = {}; let fresh = 0;
    while (q.length) { const c = q.pop(); if ((B.seen[c] && c !== k) || !B.cells[c] || got[c]) continue; got[c] = 1; if (!B.seen[c]) fresh++; B.seen[c] = 1; if (B.cells[c].door && c !== k) continue; near(c).forEach(x => q.push(x)); }
    return fresh;
  }
  function log(S, t) { S.battle.log.push(t); if (S.battle.log.length > 60) S.battle.log.shift(); S.fx.push({ k: 'log', t }); }
  const fx = (S, o) => S.fx.push(o);

  // ---------- 지도 계산
  // 편: 인물(h)과 갈매기(a)는 같은 편
  const team = u => u.side === 'm' ? 'm' : 'h';
  const alive = u => !u.out && u.hp > 0;
  const live = B => B.units.filter(u => alive(u) && (u.side !== 'm' || B.seen[u.k]));
  const unit = (B, id) => B.units.find(u => u.id === id);
  const at = (B, k) => B.units.find(u => alive(u) && u.k === k);
  const depth = (B, k) => B.cells[k] ? Math.max(0, B.tide - B.cells[k].h) : 0;
  Object.assign(G, { live, unit, at, depth, alive });
  const canStand = (B, u, k) => { const c = B.cells[k]; return !!c && !c.ob && !at(B, k) && (u.swim || u.fly || depth(B, k) < 2) && !(c.door && u.side !== 'h') && (u.side === 'h' || B.seen[k]); };

  G.reach = (B, u, n, o = {}) => {
    const free = o.jump || u.fly, out = { [u.k]: { c: 0, w: 0, p: null } }, open = [u.k], done = {};
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (out[open[i]].w < out[open[bi]].w) bi = i;
      const k = open.splice(bi, 1)[0]; if (done[k]) continue; done[k] = 1;
      if (B.cells[k].door && k !== u.k) continue;
      for (const x of near(k)) {
        const c = B.cells[x]; if (!c || done[x]) continue;
        if (c.door && u.side !== 'h') continue;
        if (u.side !== 'h' && !B.seen[x]) continue;
        const d = depth(B, x);
        if (!free) {
          if (c.ob || (d > 1 && !u.swim)) continue;
          const v = at(B, x); if (v && team(v) !== team(u) && !o.ghost) continue;
          if (c.trap && u.side === 'm') continue;
        }
        const cost = out[k].c + (d && !free && !u.swim ? 2 : 1); if (cost > n) continue;
        const w = out[k].w + (d && !free && !u.swim ? 2 : 1) + (c.trap && !free ? .01 : 0);
        if (!out[x] || w < out[x].w) { out[x] = { c: cost, w, p: k }; open.push(x); }
      }
    }
    for (const k in out) out[k].ok = k === u.k || canStand(B, u, k);
    return out;
  };
  const pathTo = (R, k) => { const p = []; while (R[k] && R[k].p !== null) { p.unshift(k); k = R[k].p; } return p; };
  G.pathTo = pathTo;

  G.los = (B, a, b) => {
    const n = dist(a, b); if (n < 2) return true;
    const [q, r] = P(a), [s, t] = P(b);
    return [1e-4, -1e-4].some(e => {
      for (let i = 1; i < n; i++) {
        const f = i / n, x = q + e + (s - q) * f, z = r + e * 2 + (t - r) * f, y = -x - z;
        let rx = Math.round(x), rz = Math.round(z); const ry = Math.round(y);
        const dx = Math.abs(rx - x), dz = Math.abs(rz - z), dy = Math.abs(ry - y);
        if (dx > dy && dx > dz) rx = -ry - rz; else if (dz >= dy) rz = -rx - ry;
        const c = B.cells[K(rx, rz)]; if (!c || c.door || c.ob === 'salt') return false;
      }
      return true;
    });
  };
  const inRange = (B, a, b, r) => dist(a.k, b.k) <= r && G.los(B, a.k, b.k);
  const foes = (B, u) => live(B).filter(v => team(v) !== team(u) && !v.st.hide);
  const mates = (B, u) => live(B).filter(v => team(v) === team(u));

  // ---------- 피해와 상태
  function setSt(S, tg, s) {
    const B = S.battle; if (!alive(tg)) return;
    if (tg.t && D.monsters[tg.t].boss && (s === 'stun' || s === 'root' || s === 'disarm')) { fx(S, { k: 'txt', u: tg.id, t: '안 통함' }); return; }
    tg.st[s] = B.cur === tg.id ? 2 : 1; fx(S, { k: 'st', u: tg.id, s });
  }
  function heal(S, tg, n) {
    if (!alive(tg)) return;
    delete tg.st.bleed;
    if (tg.st.poison) { delete tg.st.poison; fx(S, { k: 'txt', u: tg.id, t: '해독', c: 'good' }); return; }
    const g = Math.min(n, tg.max - tg.hp); tg.hp += g; fx(S, { k: 'heal', u: tg.id, n: g, hp: tg.hp });
  }
  function hurt(S, tg, n, why) {
    const B = S.battle; if (!alive(tg) || n <= 0) return;
    if (tg.side === 'h' && S.party[tg.i].items.includes('charm') && !tg.used.charm) { tg.used.charm = 1; fx(S, { k: 'txt', u: tg.id, t: '부적이 막음', c: 'good' }); return; }
    const calm = !G.rage(tg); tg.hp = Math.max(0, tg.hp - n); fx(S, { k: 'hurt', u: tg.id, n, hp: tg.hp, why });
    if (tg.hp && calm && G.rage(tg)) { fx(S, { k: 'txt', u: tg.id, t: '사나워졌어요!', c: 'bad' }); log(S, `${G.nameOf(tg)}이(가) 사나워졌어요. 이동 +1, 공격 +1`); }
    if (tg.hp) return;
    if (tg.side === 'h') faint(S, tg);
    else {
      fx(S, { k: 'die', u: tg.id }); log(S, `${G.nameOf(tg)} 쓰러짐`);
      if (!tg.summoned) B.cells[tg.k].coin = (B.cells[tg.k].coin || 0) + D.monsters[tg.t].coin;
      B.units = B.units.filter(u => u !== tg);
    }
  }
  function faint(S, u) {
    u.out = true; u.hp = 0; u.lost.push(...u.hand, ...u.disc); u.hand = []; u.disc = []; u.pick = []; u.rest = null;
    fx(S, { k: 'die', u: u.id }); log(S, `${G.nameOf(u)} 탈진`);
  }
  function washOut(S, u, dmg) {
    const B = S.battle; hurt(S, u, dmg, '휩쓸림'); if (!alive(u)) return;
    let best = null, bd = 99; for (const k in B.cells) if (canStand(B, u, k) && B.seen[k] && !B.cells[k].door) { const d = dist(u.k, k); if (d < bd) { bd = d; best = k; } }
    if (best) { fx(S, { k: 'move', u: u.id, path: [best], slide: 1 }); u.k = best; }
  }
  function setTide(S, n) {
    const B = S.battle; n = Math.max(0, Math.min(2, n)); if (n === B.tide) return;
    B.tide = n; fx(S, { k: 'tide', n }); log(S, `물높이: ${TIDE[n]}`);
    live(B).slice().forEach(u => { if (depth(B, u.k) > 1 && !u.swim && !u.fly) washOut(S, u, 2); });
  }
  function trapAt(S, u) { const c = S.battle.cells[u.k]; if (c.trap) { const n = c.trap; delete c.trap; fx(S, { k: 'trap', at: u.k }); hurt(S, u, n, '덫'); } }
  function shove(S, src, tg, n, pull) {
    const B = S.battle; if (!alive(tg) || (tg.t && D.monsters[tg.t].boss)) return;
    for (let i = 0; i < n; i++) {
      const d0 = dist(src.k, tg.k); if (pull && d0 < 2) return;
      let cs = near(tg.k).filter(k => pull ? dist(src.k, k) < d0 : dist(src.k, k) > d0);
      const open = cs.filter(k => B.cells[k] && !B.cells[k].ob && !B.cells[k].door && !at(B, k));
      if (!open.length) { if (!pull) { fx(S, { k: 'bump', u: tg.id }); hurt(S, tg, 1, '부딪힘'); } return; }
      const bad = k => tg.fly ? 0 : (B.cells[k].trap ? 2 : 0) + (depth(B, k) > 1 && !tg.swim ? 3 : 0);
      open.sort((a, b) => bad(b) - bad(a));
      tg.k = open[0]; fx(S, { k: 'move', u: tg.id, path: [tg.k], slide: 1 });
      if (tg.fly) continue;
      trapAt(S, tg); if (!alive(tg)) return;
      if (depth(B, tg.k) > 1 && !tg.swim) { washOut(S, tg, 3); return; }
    }
  }
  function drawMod(S, who) { const d = S.battle.decks[who]; if (!d.draw.length) { d.draw = shuffle(S, d.disc); d.disc = []; } const c = d.draw.pop(); d.disc.push(c); if (c === 'x' || c === 'c') d.re = 1; return c; }
  const rank = c => c === 'x' ? -9 : c === 'c' ? 9 : c;

  function hit(S, u, tg, st, base) {
    const B = S.battle; if (!alive(u) || !alive(tg)) return;
    let v = base + (tg.st.poison ? 1 : 0);
    if (st.wet && depth(B, tg.k)) v += st.wet;
    if (st.self && depth(B, u.k)) v += st.self;
    if (st.hi && B.tide === 2) v += st.hi;
    if (st.lo && B.tide === 0) v += st.lo;
    if (st.coin && u.coin) v += st.coin;
    if (st.pair && live(B).some(x => x !== u && team(x) === team(u) && dist(x.k, tg.k) < 2)) v += st.pair;
    const who = u.side === 'h' ? u.id : u.own || 'm'; let c = drawMod(S, who);
    if (u.st.strong || tg.st.mark || st.adv) { const c2 = drawMod(S, who); if (rank(c2) > rank(c)) c = c2; }
    delete tg.st.mark;
    v = c === 'x' ? 0 : c === 'c' ? v * 2 : Math.max(0, v + c);
    const sh = Math.max(0, tg.sh + (tg.side !== 'h' ? G.stats(B, tg).shield : 0) - (st.p || 0)), n = Math.max(0, v - sh);
    fx(S, { k: 'hit', u: u.id, tg: tg.id, c, n, far: dist(u.k, tg.k) > 1 });
    log(S, `${G.nameOf(u)} → ${G.nameOf(tg)} ${c === 'x' ? '빗나감' : n + ' 피해'}`);
    const T = [{ k: 'dmg', tg: tg.id, n, guard: 1 }, { k: 'after', u: u.id, tg: tg.id, st }];
    if (tg.ret && dist(u.k, tg.k) < 2) T.push({ k: 'ret', u: u.id, tg: tg.id, n: tg.ret });
    B.queue.unshift(...T);
  }

  // ---------- 한 단계 실행
  function askTarget(S, u, step, list, left) { if (!list.length || left < 1) { if (!list.length) fx(S, { k: 'txt', u: u.id, t: '대상 없음' }); return; } S.battle.pending = { type: 'target', u: u.id, step, valid: list.map(x => x.id), left }; }
  function applyTo(S, u, tg, step) {
    const B = S.battle;
    if (step.v === 'a') B.queue.unshift({ k: 'hit', u: u.id, tg: tg.id, st: step, n: step.n });
    else if (step.v === 'd') B.queue.unshift({ k: 'dmg', tg: tg.id, n: step.n, guard: 1 }, { k: 'after', u: u.id, tg: tg.id, st: step });
    else if (step.v === 'h') heal(S, tg, step.n);
    else if (step.v === 'sh') { tg.sh += step.n; fx(S, { k: 'txt', u: tg.id, t: `방어 ${tg.sh}`, c: 'good' }); }
    else if (step.v === 'st') step.st.forEach(s => setSt(S, tg, s));
  }
  function doStep(S, u, step) {
    const B = S.battle; if (!alive(u)) return; const hero = u.side === 'h';
    switch (step.v) {
      case 'm': if (u.st.root) return fx(S, { k: 'txt', u: u.id, t: '묶임' }); return hero ? void (B.pending = { type: 'move', u: u.id, n: step.n, jump: step.jump }) : aiMove(S, u, step.n);
      case 'a': case 'd': {
        if (step.v === 'a' && u.st.disarm) return fx(S, { k: 'txt', u: u.id, t: '빈손' });
        const list = foes(B, u).filter(v => inRange(B, u, v, step.r || 1));
        if (step.all) return list.reverse().forEach(v => applyTo(S, u, v, step));
        if (hero) return askTarget(S, u, step, list, step.t);
        list.sort((a, b) => (b.id === B.focus) - (a.id === B.focus) || dist(u.k, a.k) - dist(u.k, b.k));
        return list.slice(0, step.t).reverse().forEach(v => applyTo(S, u, v, step));
      }
      case 'h': case 'sh': case 'st': {
        if (!step.r) return applyTo(S, u, u, step);
        const list = mates(B, u).filter(v => inRange(B, u, v, step.r));
        if (hero) return askTarget(S, u, step, list, 1);
        list.sort((a, b) => (b.max - b.hp) - (a.max - a.hp)); return void (list[0] && applyTo(S, u, list[0], step));
      }
      case 'hall': return mates(B, u).filter(v => inRange(B, u, v, step.r || 1)).forEach(v => heal(S, v, step.n));
      case 'ret': u.ret += step.n; return fx(S, { k: 'txt', u: u.id, t: `반격 ${u.ret}`, c: 'good' });
      case 'xp': u.xp += step.n; return;
      case 'tide': return setTide(S, B.tide + step.n);
      case 'hold': B.hold = 1; fx(S, { k: 'txt', u: u.id, t: '물높이 붙잡기', c: 'good' }); return;
      case 'pet': { const mine = B.units.filter(x => x.own === u.id && alive(x)); if (!mine.length) fx(S, { k: 'txt', u: u.id, t: '갈매기 없음' }); mine.reverse().forEach(x => B.queue.unshift({ k: 'pet', u: x.id, n: step.n })); return; }
      case 'loot': for (const k in B.cells) if (B.seen[k] && dist(u.k, k) <= step.n) pickUp(S, u, k); return;
      case 'rec': { const d = u.disc; if (!d.length) return; if (d.length <= step.n) { u.hand.push(...d); u.disc = []; return; } B.pending = { type: 'rec', u: u.id, n: step.n }; return; }
      case 'wall': case 'trap': {
        const v = Object.keys(B.cells).filter(k => { const c = B.cells[k]; return B.seen[k] && !c.ob && !c.door && !c.trap && !c.valve && !c.exit && !c.chest && !at(B, k) && dist(u.k, k) <= step.r && G.los(B, u.k, k); });
        if (v.length) B.pending = { type: 'hex', u: u.id, step, valid: v }; return;
      }
      case 'sum': {
        const pet = D.monsters[step.what].pet;
        if (pet && B.units.filter(x => x.own === u.id).length > 1) { B.units.filter(x => x.own === u.id).forEach(x => heal(S, x, 2)); return; }
        if (!pet && B.units.filter(x => x.side === 'm').length > 7 + S.party.length) return;
        const k = Object.keys(B.cells).filter(k => dist(k, u.k) <= 2 && B.seen[k] && canStand(B, { side: pet ? 'a' : 'm', swim: D.monsters[step.what].swim, fly: D.monsters[step.what].fly }, k)).sort((a, b) => dist(a, u.k) - dist(b, u.k))[0];
        if (k) { const m = spawn(S, step.what, k); m.summoned = 1; if (pet) m.own = u.id; fx(S, { k: 'spawn', u: clone(m) }); log(S, `${G.nameOf(m)} 나타남`); } return;
      }
    }
  }
  function pickUp(S, u, k) {
    const B = S.battle, c = B.cells[k];
    if (c.coin) { u.coin += c.coin; fx(S, { k: 'coin', u: u.id, at: k, n: c.coin }); delete c.coin; }
    if (c.chest && depth(B, k) < (u.swim ? 3 : 1)) { delete c.chest; u.coin += 5; fx(S, { k: 'coin', u: u.id, at: k, n: 5, chest: 1 }); log(S, `${G.nameOf(u)} 상자 열기: 동전 5`); }
  }
  // 문을 열면 한숨 돌리기: 모두 체력 3 회복, 가장 먼저 잃은 카드 한 장이 버린 더미로 돌아와요
  function relief(S) {
    S.battle.units.filter(h => h.side === 'h' && alive(h)).forEach(h => { heal(S, h, 3); if (h.lost.length) { h.disc.push(h.lost.shift()); fx(S, { k: 'txt', u: h.id, t: '카드 +1', c: 'good' }); } });
  }
  function walk(S, u, path, free) {
    const B = S.battle, trail = []; let seg = [];
    const flush = () => { if (seg.length) fx(S, { k: 'move', u: u.id, path: seg }); seg = []; };
    for (let i = 0; i < path.length; i++) {
      u.k = path[i]; seg.push(u.k); trail.push(u.k); const c = B.cells[u.k];
      if (c.door) { delete c.door; flush(); reveal(S, u.k); fx(S, { k: 'door', at: u.k }); log(S, '문이 열렸어요. 모두 한숨 돌려요'); relief(S); }
      if (c.trap && !u.fly && (!free || i === path.length - 1)) { flush(); trapAt(S, u); if (!alive(u)) return; }
    }
    flush();
    const c = B.cells[u.k]; if (u.side === 'h' && c.valve === 1) { c.valve = 2; fx(S, { k: 'valve', at: u.k }); log(S, '수문이 돌아갔어요'); }
  }

  // ---------- 몬스터
  function aiMove(S, u, n) {
    const B = S.battle, ts = foes(B, u); if (!ts.length || n < 1) return;
    const r = B.reachR || 1, init = t => (B.order.find(o => o.u === t.id) || { init: 99 }).init;
    const search = ghost => {
      const R = G.reach(B, u, 99, { ghost }); let best = null;
      for (const t of ts) for (const k in R) if (R[k].ok && dist(k, t.k) <= r && G.los(B, k, t.k)) {
        const s = [R[k].c, dist(u.k, t.k), init(t), r > 1 ? -dist(k, t.k) : 0];
        if (!best || s.some((x, i) => x < best.s[i] && s.slice(0, i).every((y, j) => y === best.s[j]))) best = { s, k, t };
      }
      return best && { ...best, R };
    };
    const b = search(false) || search(true); let dest = u.k; const M = G.reach(B, u, n);
    if (b) { B.focus = b.t.id; for (const k of pathTo(b.R, b.k)) if (M[k] && M[k].ok) dest = k; }
    if (!b || dest === u.k && b.k !== u.k) {
      const goal = b ? b.t.k : ts.slice().sort((x, y) => dist(u.k, x.k) - dist(u.k, y.k))[0].k; let bd = dist(dest, goal);
      for (const k in M) if (M[k].ok && dist(k, goal) < bd) { bd = dist(k, goal); dest = k; }
    }
    if (dest !== u.k) walk(S, u, pathTo(M, dest), u.fly);
  }
  function monsterTurn(S, u, extra) {
    const B = S.battle, m = D.monsters[u.t], s = G.stats(B, u), act = m.acts[(B.acts[u.t] || { i: 0 }).i];
    const steps = parse(act[1]).map(o => { const c = { ...o }; if (o.v === 'm') c.n = s.m + o.n; if (o.v === 'a') { c.n = Math.max(0, s.a + o.n + (extra || 0)); if (!c.r && !c.all) c.r = s.r; } return c; });
    const a = steps.find(o => o.v === 'a' || o.v === 'd'); B.reachR = a ? a.r || 1 : s.r; B.focus = null;
    B.queue.unshift(...steps.map(st => ({ k: 'step', u: u.id, st })), ...(extra === undefined ? [{ k: 'end', u: u.id }] : []));
  }

  // ---------- 흐름
  function startRound(S) {
    const B = S.battle; B.phase = 'turn'; B.order = []; B.acts = {};
    B.units.filter(u => u.side === 'h' && alive(u)).forEach(u => {
      if (!u.rest) u.hand = u.hand.filter(c => !u.pick.includes(c));
      B.order.push({ u: u.id, init: u.rest ? 99 : D.cards[u.pick[0]].init, h: 1 });
    });
    // 갈매기는 주인 바로 앞에 움직여요
    live(B).filter(u => u.own).forEach(u => { B.acts[u.t] = { i: 0 }; const o = B.order.find(x => x.u === u.own); B.order.push({ u: u.id, init: o ? o.init : 50, h: 2 }); });
    live(B).filter(u => u.side === 'm').sort((a, b) => b.e - a.e || a.num - b.num).forEach(u => {
      if (!B.acts[u.t]) {
        const dk = B.decks['a' + u.t] || (B.decks['a' + u.t] = { draw: [] }); if (!dk.draw.length) dk.draw = shuffle(S, D.monsters[u.t].acts.map((_, i) => i));
        B.acts[u.t] = { i: dk.draw.pop() };
      }
      B.order.push({ u: u.id, init: D.monsters[u.t].acts[B.acts[u.t].i][0] });
    });
    B.order = B.order.map((o, i) => [o, i]).sort((a, b) => a[0].init - b[0].init || (b[0].h || 0) - (a[0].h || 0) || a[1] - b[1]).map(x => x[0]);
    B.ti = -1; fx(S, { k: 'round', n: B.round }); B.queue.push({ k: 'next' });
  }
  function nextTurn(S) {
    const B = S.battle; B.cur = null;
    while (++B.ti < B.order.length) { const u = unit(B, B.order[B.ti].u); if (u && alive(u)) return beginTurn(S, u); }
    endRound(S);
  }
  function beginTurn(S, u) {
    const B = S.battle; B.cur = u.id; B.played = {}; fx(S, { k: 'turn', u: u.id });
    if (u.st.bleed) hurt(S, u, 1, '출혈');
    if (!alive(u)) return B.queue.unshift({ k: 'next' });
    if (u.side === 'h' && u.rest) {
      const lost = u.rest; u.disc = u.disc.filter(c => c !== lost); u.lost.push(lost); u.hand.push(...u.disc); u.disc = []; u.rest = null;
      for (const i in u.used) if (i !== 'charm' && !D.items[i].once) delete u.used[i];
      heal(S, u, 2); log(S, `${G.nameOf(u)} 길게 쉼`); return B.queue.unshift({ k: 'end', u: u.id });
    }
    if (u.st.stun) { fx(S, { k: 'txt', u: u.id, t: '기절' }); return B.queue.unshift({ k: 'end', u: u.id }); }
    if (u.side !== 'h') monsterTurn(S, u); else B.pending = { type: 'turn', u: u.id };
  }
  function endTurn(S, u) {
    const B = S.battle;
    if (alive(u)) {
      if (u.side === 'h') { u.disc.push(...u.pick); u.pick = []; pickUp(S, u, u.k); }
      ['root', 'disarm', 'stun', 'strong', 'hide'].forEach(s => { if (u.st[s] && --u.st[s] < 1) delete u.st[s]; });
    }
    B.queue.unshift({ k: 'next' });
  }
  function endRound(S) {
    const B = S.battle, sc = D.scenarios.find(s => s.id === B.scn);
    if (sc.goal.t === 'survive' && B.round >= sc.goal.n) return finish(S, true);
    B.units.forEach(u => { u.sh = 0; u.ret = 0; });
    for (const k in B.cells) { const c = B.cells[k]; if (c.salt && --c.salt < 1) { delete c.salt; delete c.ob; } }
    for (const d of Object.values(B.decks)) if (d.re) { d.draw = shuffle(S, d.draw.concat(d.disc)); d.disc = []; d.re = 0; }
    if (sc.wave && B.round % sc.wave.every === 0) for (let i = 0; i < Math.ceil(S.party.length / 2); i++) {
      const k = B.wavePts[Math.floor(rnd(S) * B.wavePts.length)], t = sc.wave.t[B.waveN++ % sc.wave.t.length];
      if (canStand(B, { side: 'm', fly: 1 }, k)) { const m = spawn(S, t, k); fx(S, { k: 'spawn', u: clone(m) }); }
    }
    B.round++; B.phase = 'pick'; B.order = []; B.acts = {}; B.cur = null; B.ti = -1; B.breath = {};
    if (B.hold) delete B.hold; else setTide(S, sc.tide[(B.round - 1) % sc.tide.length]);
    B.units.filter(u => u.side === 'h' && alive(u)).forEach(u => { if (u.hand.length < 2 && u.disc.length < 2) faint(S, u); });
  }
  function checkOver(S) {
    const B = S.battle; if (B.over) return; const sc = D.scenarios.find(s => s.id === B.scn), hs = B.units.filter(u => u.side === 'h' && alive(u)), ms = B.units.filter(u => u.side === 'm');
    if (!hs.length) return finish(S, false);
    const g = sc.goal.t;
    if (g === 'kill' && !ms.length) finish(S, true);
    if (g === 'boss' && !ms.some(m => D.monsters[m.t].boss)) finish(S, true);
    if (g === 'valve' && !Object.values(B.cells).some(c => c.valve === 1)) finish(S, true);
    if (g === 'exit' && hs.every(h => B.cells[h.k].exit)) finish(S, true);
  }
  function finish(S, win) {
    const B = S.battle, sc = D.scenarios.find(s => s.id === B.scn); B.queue = [];
    const first = !S.done.includes(sc.id), rate = 2 + Math.floor(B.L / 2);
    B.over = { win, gain: B.units.filter(u => u.side === 'h').map(u => ({ i: u.i, xp: u.xp + (win ? 12 + 2 * B.L : 3), gold: u.coin * rate + (win ? sc.gold : 0) })) };
    B.over.gain.forEach(g => { S.party[g.i].xp += g.xp; S.party[g.i].gold += g.gold; });
    if (win && first) { S.done.push(sc.id); sc.next.forEach(n => S.open.includes(n) || S.open.push(n)); }
    B.pending = { type: 'over', win }; fx(S, { k: 'over', win });
  }

  function run(S) {
    const B = S.battle; let guard = 0;
    while (!B.pending && !B.over && guard++ < 5000) {
      checkOver(S); if (B.over) break;
      const t = B.queue.shift(); if (!t) break;
      const u = t.u && unit(B, t.u), tg = t.tg && unit(B, t.tg);
      if (t.k === 'step') u && doStep(S, u, t.st);
      else if (t.k === 'hit') u && tg && hit(S, u, tg, t.st, t.n);
      else if (t.k === 'dmg') {
        if (!tg || !alive(tg) || t.n < 1) continue;
        const charm = tg.side === 'h' && S.party[tg.i].items.includes('charm') && !tg.used.charm;
        if (t.guard && !charm && tg.side === 'h' && (t.n >= 3 || t.n >= tg.hp) && (tg.hand.length || tg.disc.length > 1)) B.pending = { type: 'guard', u: tg.id, n: t.n };
        else hurt(S, tg, t.n);
      } else if (t.k === 'after') { if (u && tg && alive(tg)) { t.st.st.forEach(s => setSt(S, tg, s)); if (t.st.push) shove(S, u, tg, t.st.push); if (t.st.pull) shove(S, u, tg, t.st.pull, 1); } }
      else if (t.k === 'ret') { if (u && alive(u) && tg && alive(tg)) hurt(S, u, t.n, '반격'); }
      else if (t.k === 'pet') { if (u && alive(u) && !u.st.stun) monsterTurn(S, u, t.n); }
      else if (t.k === 'turn') { if (u && alive(u)) B.pending = { type: 'turn', u: u.id }; else B.queue.unshift({ k: 'next' }); }
      else if (t.k === 'end') { if (u) endTurn(S, u); else B.queue.unshift({ k: 'next' }); }
      else if (t.k === 'next') nextTurn(S);
    }
    if (!B.pending && !B.over) checkOver(S);
  }

  // ---------- 행동 받기
  const need = (c, m) => { if (!c) throw new Error(m); };
  G.act = (S0, A) => {
    const S = clone(S0); S.fx = []; S.seq++;
    if (S.screen === 'town') return town(S, A);
    const B = S.battle, p = B.pending;
    if (A.a === 'giveup') { if (!B.over) { B.pending = null; finish(S, false); } return S; }
    if (A.a === 'leave') { need(B.over, '아직 안 끝났어요'); S.last = { scn: B.scn, win: B.over.win }; S.screen = 'town'; S.battle = null; return S; }
    need(!B.over, '이미 끝났어요');
    const u = unit(B, A.u); need(u && u.side === 'h' && alive(u), '움직일 수 없어요');
    if (B.phase === 'pick') {
      if (A.a === 'pick') { need(A.cards.length === 2 && A.cards[0] !== A.cards[1] && A.cards.every(c => u.hand.includes(c)), '카드 두 장을 골라요'); u.pick = A.cards.slice(); u.rest = null; }
      else if (A.a === 'unpick') { u.pick = []; u.rest = null; return S; }
      else if (A.a === 'rest') { need(u.disc.length > 1 && u.disc.includes(A.card), '버린 카드가 2장 이상이어야 해요'); u.pick = []; u.rest = A.card; }
      else if (A.a === 'breath') {
        need(u.disc.length > 1 && !(B.breath || {})[u.id], '지금은 숨을 고를 수 없어요');
        const c = u.disc.splice(Math.floor(rnd(S) * u.disc.length), 1)[0]; u.lost.push(c); fx(S, { k: 'lost', u: u.id, card: c }); u.hand.push(...u.disc); u.disc = []; u.pick = [];
        B.breath = { ...B.breath, [u.id]: 1 }; log(S, `${G.nameOf(u)} 숨 고르기, '${D.cards[c].name}' 소멸`);
        for (const i in u.used) if (i !== 'charm' && !D.items[i].once) delete u.used[i];
        if (u.hand.length > 1) return S;
        faint(S, u); checkOver(S); if (B.over) return S;
      } else need(0, '카드를 고를 때예요');
      if (B.units.filter(x => x.side === 'h' && alive(x)).every(x => x.rest || x.pick.length === 2)) { startRound(S); run(S); }
      return S;
    }
    need(p && p.u === u.id, '지금은 이 사람 차례가 아니에요');
    if (p.type === 'turn') {
      if (A.a === 'play') {
        need(u.pick.includes(A.card) && !B.played[A.half] && (A.half === 'top' || A.half === 'bot'), '쓸 수 없는 카드예요');
        const c = D.cards[A.card], steps = parse(A.basic ? (A.half === 'top' ? 'a2' : 'm2') : c[A.half]);
        B.played[A.half] = A.card; u.pick = u.pick.filter(x => x !== A.card);
        (steps.some(s => s.v === 'X') ? u.lost : u.disc).push(A.card);
        log(S, `${G.nameOf(u)}: ${c.name}`); fx(S, { k: 'card', u: u.id, card: A.card, half: A.half });
        B.queue.unshift(...steps.filter(s => s.v !== 'X').map(st => ({ k: 'step', u: u.id, st })), { k: 'turn', u: u.id });
      } else if (A.a === 'item') {
        const it = D.items[A.item]; need(it && it.act && S.party[u.i].items.includes(A.item) && !u.used[A.item], '쓸 수 없는 물건이에요');
        u.used[A.item] = 1; B.queue.unshift(...parse(it.act).map(st => ({ k: 'step', u: u.id, st })), { k: 'turn', u: u.id });
      } else if (A.a === 'end') B.queue.unshift({ k: 'end', u: u.id });
      else need(0, '지금은 못 해요');
    } else if (p.type === 'guard') {
      if (A.how === 'hand') { need(u.hand.includes(A.card), '손에 없는 카드예요'); u.hand = u.hand.filter(c => c !== A.card); u.lost.push(A.card); fx(S, { k: 'txt', u: u.id, t: '막음', c: 'good' }); }
      else if (A.how === 'disc') { need(u.disc.length > 1, '버린 카드가 모자라요'); u.lost.push(...u.disc.splice(0, 2)); fx(S, { k: 'txt', u: u.id, t: '막음', c: 'good' }); }
      else hurt(S, u, p.n);
    } else if (A.a === 'skip') { /* 이 단계 건너뛰기 */ }
    else if (p.type === 'move') {
      const R = G.reach(B, u, p.n, { jump: p.jump }); need(A.a === 'move' && R[A.k] && R[A.k].ok, '갈 수 없는 칸이에요');
      B.pending = null; walk(S, u, pathTo(R, A.k), p.jump);
    } else if (p.type === 'target') {
      need(A.a === 'target' && p.valid.includes(A.id), '고를 수 없는 대상이에요');
      const rest = p.valid.filter(x => x !== A.id);
      if (p.left > 1 && rest.length) B.queue.unshift({ k: 'more', u: u.id, st: p.step, rest, left: p.left - 1 });
      applyTo(S, u, unit(B, A.id), p.step);
    } else if (p.type === 'hex') {
      need(A.a === 'hex' && p.valid.includes(A.k), '놓을 수 없는 칸이에요'); const c = B.cells[A.k];
      if (p.step.v === 'wall') { c.ob = 'salt'; c.salt = 3; } else c.trap = p.step.n; fx(S, { k: 'build', at: A.k });
    } else if (p.type === 'rec') {
      need(A.a === 'rec' && A.cards.length <= p.n && new Set(A.cards).size === A.cards.length && A.cards.every(c => u.disc.includes(c)), '되찾을 카드를 골라요');
      u.disc = u.disc.filter(c => !A.cards.includes(c)); u.hand.push(...A.cards);
    }
    B.pending = null; loop(S); return S;
  };
  // 대상이 여럿인 공격은 앞 공격이 다 끝난 뒤 남은 대상을 다시 물어봄
  function loop(S) {
    const B = S.battle;
    for (;;) {
      const i = B.queue.findIndex(t => t.k === 'more');
      if (i < 0) return run(S);
      const tail = B.queue.splice(i), more = tail.shift(); run(S);
      if (B.over) return;
      if (B.pending) { B.queue.push(more, ...tail); return; }
      const u = unit(B, more.u), r = more.st.r || 1; B.queue = tail;
      const list = u && alive(u) ? more.rest.map(id => unit(B, id)).filter(v => v && alive(v) && inRange(B, u, v, r)) : [];
      if (list.length) { B.pending = { type: 'target', u: u.id, step: more.st, valid: list.map(v => v.id), left: more.left }; return; }
    }
  }

  function town(S, A) {
    const h = S.party[A.h];
    if (A.a === 'go') { need(S.open.includes(A.scn), '아직 못 가요'); startBattle(S, A.scn); }
    else if (A.a === 'buy') { const it = D.items[A.item]; need(it && !h.items.includes(A.item), '이미 있어요'); need(h.gold >= it.price, '금화가 모자라요'); need(h.items.length < 4, '물건은 4개까지예요'); h.gold -= it.price; h.items.push(A.item); }
    else if (A.a === 'sell') { need(h.items.includes(A.item), '없는 물건이에요'); h.items = h.items.filter(i => i !== A.item); h.gold += Math.floor(D.items[A.item].price / 2); }
    else if (A.a === 'level') {
      need(G.canLevel(h), '경험이 모자라요'); const c = D.cards[A.card]; need(c && c.cls === h.cls && c.lv <= h.lv + 1 && !h.pool.includes(A.card), '고를 수 없는 카드예요'); need(D.perks[A.perk], '패 다듬기를 골라요');
      h.lv++; h.pool.push(A.card); h.perks.push(A.perk);
    } else if (A.a === 'deck') { const n = D.classes[h.cls].hand; need(A.cards.length === n && new Set(A.cards).size === n && A.cards.every(c => h.pool.includes(c)), `카드 ${n}장을 골라요`); h.deck = A.cards.slice(); }
    else if (A.a === 'swap') {
      need(h && Object.hasOwn(D.classes, A.cls) && !S.party.some(x => x.cls === A.cls), '지금은 못 바꿔요');
      S.bench = S.bench || {}; S.party[A.h] = S.bench[A.cls] || G.heroAt(A.cls, h.lv); delete S.bench[A.cls]; S.bench[h.cls] = h;
    }
    else if (A.a === 'diff') S.diff = Math.max(-1, Math.min(1, A.n));
    else need(0, '지금은 못 해요');
    return S;
  }

  // 되돌리기: 운이나 피해가 끼지 않은 행동만
  G.canUndo = (a, b) => {
    if (a.screen !== 'battle' || b.screen !== 'battle') return false; const x = a.battle, y = b.battle;
    return a.rolls === b.rolls && x.round === y.round && x.phase === 'turn' && y.phase === 'turn' && x.cur === y.cur && !y.over && Object.keys(x.seen).length === Object.keys(y.seen).length && !b.fx.some(f => f.k === 'hurt');
  };
  root.MG = G;
})(R);
const D = R.MD, G = R.MG;
/* 물때 - 판 그리기와 움직임 재생 */
function makeBoard(SND, later) {
  const setTimeout = (f, ms) => later(ms, f);
  const R = 40, W3 = Math.sqrt(3), LIFT = 7;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let svg, L = {}, units = {}, onClick, onHover, cells = {}, tideNow = 0;
  const xy = k => { const [q, r] = G.P(k); return [R * W3 * (q + r / 2), R * 1.5 * r - (cells[k] ? cells[k].h : 0) * LIFT]; };
  const hexPts = (x, y, s = R - 1) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return (x + s * Math.cos(a)).toFixed(1) + ',' + (y + s * Math.sin(a)).toFixed(1); }).join(' ');

  function mount(el, S, click, hover) {
    onClick = click; onHover = hover; units = {}; cells = S.battle.cells;
    const ps = Object.keys(cells).map(xy), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
    const x0 = Math.min(...xs) - 46, y0 = Math.min(...ys) - 58, w = Math.max(...xs) + 46 - x0, h = Math.max(...ys) + 60 - y0;
    el.innerHTML = `<svg class="mt-svg" viewBox="${x0} ${y0} ${w} ${h}" style="--ratio:${w / h}" aria-label="싸움판">
      <defs>
        <pattern id="mt-stone" width="330" height="330" patternUnits="userSpaceOnUse"><image href="${IMG.stone}" width="330" height="330"/></pattern>
        <clipPath id="mt-face"><circle r="24"/></clipPath>
        <radialGradient id="mt-deep"><stop offset="0" stop-color="#0c4560"/><stop offset="1" stop-color="#062a40"/></radialGradient>
      </defs>
      <g class="tiles"></g><g class="marks"></g><g class="path"></g><g class="units"></g><g class="over"></g><g class="hits"></g></svg>`;
    svg = el.firstElementChild; ['tiles', 'marks', 'path', 'units', 'over', 'hits'].forEach(n => L[n] = svg.querySelector('.' + n));
    L.hits.onclick = e => { const k = e.target.dataset.k; if (k) onClick(k); };
    L.hits.onmouseover = e => { const k = e.target.dataset.k; if (k) onHover(k); };
    L.hits.onmouseleave = () => onHover(null);
    tideNow = S.battle.tide; sync(S);
  }

  const thing = {
    rock: '<path d="M-20 12 L-15 -8 L-4 -17 L7 -10 L17 -13 L21 11 L8 17 L-10 17Z" fill="#53635f" stroke="#1a2a2c" stroke-width="2"/><path d="M-15 -8L-4 -3L7 -10M-4 -3L-2 16" stroke="#7d8f88" fill="none" stroke-width="1.6"/>',
    salt: '<path d="M-19 14L-13 -8L-6 5L0 -20L7 4L14 -10L19 14Z" fill="#e9f0ee" stroke="#8fb0b4" stroke-width="2"/><path d="M0 -20L1 14M-13 -8L-9 14M14 -10L11 14" stroke="#b4ced0" stroke-width="1.4"/>',
    trap: '<circle r="15" fill="none" stroke="#d9704f" stroke-width="3" stroke-dasharray="5 4"/><path d="M-8 -8L8 8M8 -8L-8 8" stroke="#d9704f" stroke-width="3"/>',
    door: '<rect x="-20" y="-24" width="40" height="42" rx="4" fill="#7a4f2c" stroke="#2c1b10" stroke-width="2.5"/><path d="M-7 -24V18M7 -24V18" stroke="#2c1b10" stroke-width="1.6"/><path d="M-20 -12H20M-20 7H20" stroke="#c39a55" stroke-width="3"/>',
    chest: '<rect x="-16" y="-6" width="32" height="18" rx="2" fill="#8b5a2b" stroke="#2c1b10" stroke-width="2"/><path d="M-16 -6Q0 -21 16 -6Z" fill="#a9713a" stroke="#2c1b10" stroke-width="2"/><rect x="-4" y="-8" width="8" height="9" fill="#f0c75e"/>',
    valve: '<circle r="15" fill="none" stroke="#e8a33d" stroke-width="4.5"/><path d="M-15 0H15M0 -15V15" stroke="#e8a33d" stroke-width="3.5"/><circle r="4.5" fill="#fbe3ac"/>',
    done: '<circle r="15" fill="#183f3c" stroke="#5fcfa4" stroke-width="4"/><path d="M-7 0L-2 6L8 -6" stroke="#5fcfa4" stroke-width="4" fill="none"/>',
    exit: '<path d="M-13 9L0 -7L13 9M-13 -1L0 -17L13 -1" stroke="#9be7c4" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  function tiles(S) {
    const B = S.battle; cells = B.cells; const nt = G.tideAt(B, 1);
    let t = '', h = '';
    Object.keys(cells).sort((a, b) => cells[a].y - cells[b].y).forEach(k => {
      const c = cells[k], [x, y] = xy(k), seen = B.seen[k];
      if (!seen) { t += `<polygon class="fog" points="${hexPts(x, y)}"/>`; return; }
      t += `<polygon points="${hexPts(x, y + LIFT + 3)}" fill="#071416"/><polygon class="stone h${c.h}" points="${hexPts(x, y)}" fill="url(#mt-stone)"/><polygon class="shade h${c.h}" points="${hexPts(x, y)}"/>`;
      t += `<polygon class="water d${Math.max(0, tideNow - c.h)}" data-h="${c.h}" points="${hexPts(x, y)}"/><path class="wave d${Math.max(0, tideNow - c.h)}" data-h="${c.h}" d="M${x - 19} ${y + 17}q5 -5 10 0t10 0t10 0t8 0"/>`;
      if (nt - c.h > 1 && B.tide - c.h < 2) t += `<polygon class="soon" points="${hexPts(x, y, R - 6)}"/>`;
      const o = c.door ? 'door' : c.ob === 'rock' ? 'rock' : c.ob === 'salt' ? 'salt' : c.trap ? 'trap' : c.valve === 1 ? 'valve' : c.valve === 2 ? 'done' : c.chest ? 'chest' : c.exit ? 'exit' : '';
      if (o) t += `<g transform="translate(${x} ${y})">${thing[o]}</g>`;
      if (c.coin) t += `<g transform="translate(${x + 17} ${y + 15})"><circle r="8" fill="#f0c75e" stroke="#6b4a12" stroke-width="2"/>${c.coin > 1 ? `<text class="cn" y="4">${c.coin}</text>` : ''}</g>`;
      h += `<polygon data-k="${k}" points="${hexPts(x, y, R)}"/>`;
    });
    L.tiles.innerHTML = t; L.hits.innerHTML = h;
  }
  function setTide(n) { tideNow = n; L.tiles.querySelectorAll('.water,.wave').forEach(e => { const c = e.classList.contains('water') ? 'water' : 'wave'; e.setAttribute('class', `${c} d${Math.max(0, n - e.dataset.h)}`); }); }

  function makeUnit(u) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), boss = u.t && D.monsters[u.t].boss, col = u.side === 'h' ? D.classes[u.cls].color : u.side === 'a' ? '#7fd6a6' : boss ? '#ff5d4d' : u.e ? '#f0c75e' : '#c65b4c';
    g.setAttribute('class', `unit ${u.side} ${boss ? 'boss' : ''}`);
    g.innerHTML = `<ellipse cy="25" rx="21" ry="7" fill="#0008"/><g class="body"><circle r="27" fill="#0b1a1c"/><image href="${IMG[u.cls || u.t]}" x="-25" y="-25" width="50" height="50" clip-path="url(#mt-face)"/><circle class="ring" r="25.5" fill="none" stroke="${col}" stroke-width="4"/>${u.num && !boss ? `<circle cx="19" cy="-19" r="9" fill="${col}"/><text class="num" x="19" y="-15">${u.num}</text>` : ''}</g>
      <rect x="-23" y="22" width="46" height="13" rx="3" fill="#0b1a1c"/><rect class="bar" x="-21" y="24" width="42" height="9" rx="2" fill="${u.side !== 'm' ? '#4fb87f' : '#d1503f'}"/><text class="hp" y="32"></text><text class="sts" y="-31"></text>`;
    L.units.appendChild(g); const o = units[u.id] = { g, k: u.k, max: u.max }; put(o, u.k, 0); setHp(o, u.hp); return o;
  }
  const put = (o, k, ms) => { const [x, y] = xy(k); o.k = k; o.g.style.transition = ms ? `transform ${ms}ms ease-in-out` : 'none'; o.g.style.transform = `translate(${x}px,${y - 3}px)`; };
  const setHp = (o, hp) => { o.hp = hp; o.g.querySelector('.bar').setAttribute('width', Math.max(0, 42 * hp / o.max)); o.g.querySelector('.hp').textContent = hp; };
  function sync(S) {
    const B = S.battle; tideNow = B.tide; tiles(S); const ids = {};
    G.live(B).forEach(u => { ids[u.id] = 1; const o = units[u.id] || makeUnit(u); put(o, u.k, 0); setHp(o, u.hp); o.g.classList.toggle('cur', B.cur === u.id); o.g.classList.toggle('hidden', !!u.st.hide);
      const sh = u.sh + (u.side !== 'h' ? G.stats(B, u).shield : 0); o.g.querySelector('.sts').textContent = (sh ? '🛡' + sh : '') + (u.ret ? '↩' + u.ret : '') + Object.keys(u.st).map(s => D.status[s].i).join(''); });
    for (const id in units) if (!ids[id]) { units[id].g.remove(); delete units[id]; }
    Object.values(units).sort((a, b) => cells[a.k].y - cells[b.k].y).forEach(o => L.units.appendChild(o.g));
    L.over.innerHTML = ''; L.path.innerHTML = '';
  }
  // 고를 수 있는 칸 표시: {칸: 종류}
  function marks(m) { L.marks.innerHTML = Object.keys(m).map(k => { const [x, y] = xy(k); return `<polygon class="mk ${m[k]}" points="${hexPts(x, y, R - 4)}"/>`; }).join(''); L.hits.querySelectorAll('polygon').forEach(p => p.classList.toggle('can', !!m[p.dataset.k])); }
  function path(from, p) { L.path.innerHTML = p && p.length ? `<polyline points="${[from, ...p].map(k => xy(k).join(',')).join(' ')}"/><circle cx="${xy(p[p.length - 1])[0]}" cy="${xy(p[p.length - 1])[1]}" r="7"/>` : ''; }

  function float(k, t, c) { const [x, y] = xy(k), e = document.createElementNS('http://www.w3.org/2000/svg', 'text'); e.setAttribute('x', x); e.setAttribute('y', y - 20); e.setAttribute('class', 'fl ' + (c || '')); e.textContent = t; L.over.appendChild(e); setTimeout(() => e.remove(), 1100); }
  async function play(S, sp) {
    const T = ms => wait(ms * sp);
    for (const f of S.fx) {
      if (!svg || !svg.isConnected) return; const o = units[f.u];
      if (f.k === 'turn') { for (const id in units) units[id].g.classList.toggle('cur', id === f.u); if (o) await T(f.u[0] === 'h' && f.u.length === 2 ? 60 : 260); }
      else if (f.k === 'move' && o) { for (const k of f.path) { put(o, k, 170 * sp); SND.play(cells[k] && tideNow > cells[k].h ? 'wet' : 'step'); await T(175); } }
      else if (f.k === 'hit') {
        const a = units[f.u], b = units[f.tg]; if (!a || !b) continue; const [x1, y1] = xy(a.k), [x2, y2] = xy(b.k);
        if (f.far) { SND.play('shoot'); const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); [['x1', x1], ['y1', y1], ['x2', x2], ['y2', y2], ['class', 'shot']].forEach(z => l.setAttribute(...z)); L.over.appendChild(l); setTimeout(() => l.remove(), 260); await T(150); }
        else { const d = Math.hypot(x2 - x1, y2 - y1) || 1, bd = a.g.querySelector('.body'); bd.animate([{ transform: 'none' }, { transform: `translate(${(x2 - x1) / d * 22}px,${(y2 - y1) / d * 22}px)` }, { transform: 'none' }], { duration: 260 * sp }); await T(120); }
        float(b.k, f.c === 'x' ? '빗나감' : f.c === 'c' ? '큰 파도 ×2' : (f.c > 0 ? '+' : '') + f.c, 'mod'); SND.play(f.n ? 'hit' : 'miss'); if (!f.n && f.c !== 'x') float(b.k, '막힘', 'low'); await T(230);
      } else if (f.k === 'hurt' && o) { setHp(o, f.hp); float(o.k, '-' + f.n, 'bad low'); o.g.querySelector('.body').animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 180 }); await T(260); }
      else if (f.k === 'heal' && o) { setHp(o, f.hp); if (f.n) { float(o.k, '+' + f.n, 'good'); SND.play('heal'); await T(240); } }
      else if (f.k === 'die' && o) { SND.play('die'); o.g.classList.add('dead'); await T(320); if (f.u[0] !== 'h' || f.u.length > 2) { o.g.remove(); delete units[f.u]; } }
      else if (f.k === 'txt' && o) { float(o.k, f.t, f.c); await T(280); }
      else if (f.k === 'st' && o) { float(o.k, D.status[f.s].i + ' ' + D.status[f.s].n); await T(240); }
      else if (f.k === 'tide') { SND.play('tide'); setTide(f.n); await T(700); }
      else if (f.k === 'spawn') { if (!units[f.u.id]) { makeUnit(f.u); await T(280); } }
      else if (f.k === 'trap') { float(f.at, '덫!', 'bad'); await T(200); }
      else if (f.k === 'bump' && o) { float(o.k, '쿵', 'bad'); await T(120); }
      else if (f.k === 'coin') { SND.play('coin'); float(f.at, '동전 ' + f.n, 'gold'); await T(180); }
      else if (f.k === 'door') { SND.play('door'); const t = tideNow; tiles(S); setTide(t); await T(300); }
      else if (f.k === 'valve') { SND.play('door'); float(f.at, '수문이 돌아가요', 'good'); await T(400); }
      else if (f.k === 'over') { SND.play(f.win ? 'win' : 'lose'); await T(500); }
    }
  }
  return { mount, sync, marks, path, play, thing };
}
// ---------- 한 판 준비 (순수 함수) ----------
const LV = [0, 1, 1, 2, 2, 2, 3, 4, 4, 5, 6];           // 시나리오마다 맞춰 주는 레벨
const ORDER = ['keeper', 'angler', 'salter', 'diver', 'smug', 'ringer', 'tamer', 'seer'];
const scOf = (id) => D.scenarios.find((s) => s.id === id);
const GOAL = (s) => ({ kill: '모든 몬스터 쓰러뜨리기', exit: '모두 출구 칸에 서기', valve: '수문을 모두 돌리기', survive: `${s.goal.n || 0}라운드 버티기`, boss: '우두머리 쓰러뜨리기' }[s.goal.t]);

const LONG = 300;   // 한 방에 쌓인 수가 이보다 많으면 단계가 끝날 때 방을 한 번 끊어요 (저장된 진행으로 이어 가요)
const baseCards = (c) => Object.values(D.cards).filter((x) => x.cls === c && x.lv === 1).map((x) => x.id);
const nth = (c, i) => c + i, no = (c, id) => +id.slice(c.length);
const fromPack = (c, o) => ({ cls: c, lv: o.p.length + 1, xp: o.x, gold: o.g, perks: o.p.slice(), items: o.i.slice(), pool: [...baseCards(c), ...o.c.map((n) => nth(c, n))], deck: o.d.map((n) => nth(c, n)) });
function startGame(st) {
  const S = G.newGame(st.seed, st.cls, st.diff), g = st.prog;
  const lv = g ? Math.max(...g.cur.map((c) => g.h[c].p.length + 1)) : LV[st.scn];
  S.party = st.cls.map((c, i) => { if (g && g.h[c]) return fromPack(c, g.h[c]); const h = G.heroAt(c, lv); h.items = st.items[i].slice(); return h; });
  if (g) for (const c in g.h) if (!st.cls.includes(c)) S.bench[c] = fromPack(c, g.h[c]);
  S.open = g ? g.open.slice() : [st.scn]; S.done = g ? g.done.slice() : [];
  return G.act(S, { a: 'go', scn: st.scn });
}
// 이어 하기: 단계를 마칠 때마다 인물이 자란 만큼을 짧게 적어 둬요. 받은 것은 다시 검사해요
function pack(st) {
  const S = st.S, h = {};
  [...S.party, ...Object.values(S.bench || {})].forEach((x) => { h[x.cls] = { x: x.xp, g: x.gold, p: x.perks, i: x.items, c: x.pool.slice(baseCards(x.cls).length).map((c) => no(x.cls, c)), d: x.deck.map((c) => no(x.cls, c)) }; });
  return { scn: nextOf(S, st.scn), diff: S.diff, open: S.open, done: S.done, cur: S.party.map((x) => x.cls), h };
}
function unpack(g) {
  try {
    const ids = (a) => Array.isArray(a) && a.length <= 10 && new Set(a).size === a.length && a.every((i) => scOf(i)), int = (n) => Number.isInteger(n) && n >= 0 && n < 1e5;
    if (!ids(g.open) || !ids(g.done) || !g.open.includes(g.scn) || ![-1, 0, 1].includes(g.diff)) return null;
    const h = {}, ks = Object.keys(g.h); if (!ks.length) return null;
    const cur = Array.isArray(g.cur) ? g.cur : ks.slice(0, 4);
    if (!cur.length || cur.length > 4 || new Set(cur).size !== cur.length || !cur.every((c) => ks.includes(c))) return null;
    for (const c of ks) {
      const o = g.h[c]; if (!ORDER.includes(c) || !int(o.x) || !int(o.g)) return null;
      if (![o.p, o.i, o.c, o.d].every(Array.isArray) || o.p.length > 5 || o.c.length !== o.p.length || !o.p.every((p) => Object.hasOwn(D.perks, p))) return null;
      if (o.i.length > 4 || new Set(o.i).size !== o.i.length || !o.i.every((i) => Object.hasOwn(D.items, i))) return null;
      const pool = [...baseCards(c), ...o.c.map((n) => nth(c, n))];
      if (new Set(pool).size !== pool.length || !o.c.every((n) => { const k = D.cards[nth(c, n)]; return Number.isInteger(n) && k && k.lv <= o.p.length + 1; })) return null;
      if (o.d.length !== D.classes[c].hand || new Set(o.d).size !== o.d.length || !o.d.every((n) => pool.includes(nth(c, n)))) return null;
      h[c] = { x: o.x, g: o.g, p: o.p.slice(), i: o.i.slice(), c: o.c.slice(), d: o.d.slice() };
    }
    return { scn: g.scn, diff: g.diff, open: g.open.slice(), done: g.done.slice(), cur: cur.slice(), h };
  } catch { return null; }
}
const nextOf = (S, now) => S.open.includes(now) && !S.done.includes(now) ? now : (S.open.filter((i) => !S.done.includes(i))[0] || now);
// 단계 사이(정비 중)인지
const inTown = (st) => !!st.S && !st.end && (st.S.screen === 'town' || !!st.S.battle.over);
function afterMove(st) {
  const o = st.S.battle && st.S.battle.over; if (!o) return st;
  const B = st.S.battle, n = { ...st, undo: null, ready: st.ready.map(() => false) };
  if (o.win) { n.best = Math.max(n.best, B.scn * 100 + Math.max(0, 25 - B.round) * 2 + B.units.filter((u) => u.side === 'h' && !u.out).length * 5 + (st.S.diff + 1) * 20); n.wins++; }
  n.scn = nextOf(st.S, B.scn);
  if ((o.win && B.scn === 10) || (n.mv > LONG && !n.solo)) n.end = true;
  return n;
}
function townMove(st, p, a) {
  let S = st.S; const ready = st.ready.slice(), act = (x) => { if (S.screen !== 'town') S = G.act(S, { a: 'leave' }); S = G.act(S, x); };
  const n = { ...st, mv: st.mv + 1, undo: null };
  try {
    if (a.t === 'stop') { if (p) return null; return { ...n, end: true }; }
    if (a.t === 'scn') { if (p || !S.open.includes(a.id) || a.id === st.scn) return null; return { ...n, scn: a.id, ready: ready.map(() => false) }; }
    if (a.t === 'diff') { if (p || ![-1, 0, 1].includes(a.d)) return null; act({ a: 'diff', n: a.d }); return { ...n, S, diff: a.d, ready: ready.map(() => false) }; }
    if (a.t === 'ready') {
      ready[p] = !ready[p];
      if (!ready.every(Boolean)) return { ...n, ready };
      act({ a: 'go', scn: st.scn }); return { ...n, S, ready: ready.map(() => false), run: st.run + 1 };
    }
    if (a.t === 'lv') act({ a: 'level', h: p, card: a.card, perk: a.perk });
    else if (a.t === 'deck' && Array.isArray(a.cards)) act({ a: 'deck', h: p, cards: a.cards });
    else if ((a.t === 'buy' || a.t === 'sell') && Object.hasOwn(D.items, a.i)) act({ a: a.t, h: p, item: a.i });
    else if (a.t === 'swap' && ORDER.includes(a.c)) { act({ a: 'swap', h: p, cls: a.c }); n.cls = S.party.map((h) => h.cls); }
    else return null;
    ready[p] = false; return { ...n, S, ready };
  } catch { return null; }
}
const heroOf = (st, p) => st.S.battle.units.find((u) => u.id === 'h' + p);
const ACTS = ['pick', 'unpick', 'rest', 'breath', 'play', 'item', 'end', 'guard', 'skip', 'move', 'target', 'hex', 'rec'];

function playMove(st, p, a) {
  if (!a || typeof a !== 'object' || !(p >= 0 && p < st.n)) return null;
  if (st.end) return null;
  if (!st.S) {
    const s = structuredClone(st); s.mv++;
    if (a.t === 'cls' && ORDER.includes(a.c)) {
      const q = s.cls.indexOf(a.c); if (q === p) return null;
      // 다른 사람이 직접 고른 인물은 못 가져와요. 데구리나 이어 하기로 저절로 앉은 자리는 바꿔 앉아요
      if (q >= 0) { if (!s.auto[q]) return null; s.cls[q] = s.cls[p]; s.ready[q] = false; }
      s.cls[p] = a.c; s.ready[p] = false; s.auto[p] = !!a.b;
    } else if (a.t === 'scn' && p === 0 && scOf(a.id) && (!s.prog || s.prog.open.includes(a.id))) { s.scn = a.id; s.ready = s.ready.map(() => false); }
    else if (a.t === 'diff' && p === 0 && [-1, 0, 1].includes(a.d)) s.diff = a.d;
    else if (a.t === 'load' && p === 0) {
      const g = unpack(a.g); if (!g) return null;
      // 하던 인물들이 앉고, 사람이 더 많으면 남은 인물로 채워요
      const cur = [...g.cur, ...ORDER.filter((c) => !g.cur.includes(c))].slice(0, s.n), pool = cur.filter((c) => !s.cls.includes(c));
      s.cls = s.cls.map((c) => cur.includes(c) ? c : pool.shift()); s.auto = s.auto.map(() => true);
      s.prog = g; s.scn = g.scn; s.diff = g.diff; s.ready = s.ready.map(() => false);
    } else if (a.t === 'fresh' && p === 0 && s.prog) { s.prog = null; s.scn = 1; s.cls = s.cls.map(() => null); s.auto = s.auto.map(() => false); s.ready = s.ready.map(() => false); }
    else if (a.t === 'item' && Object.hasOwn(D.items, a.i)) { const l = s.items[p], i = l.indexOf(a.i); if (i >= 0) l.splice(i, 1); else if (l.length < 2) l.push(a.i); else return null; }
    else if (a.t === 'ready' && s.cls[p]) { s.ready[p] = !s.ready[p]; if (p === 0 && a.solo) s.solo = true; if (s.ready.every(Boolean)) s.S = startGame(s); }
    else return null;
    return s;
  }
  if (inTown(st)) return townMove(st, p, a);
  const u = 'h' + p, S = st.S;
  if (S.battle.over || a.u !== u) return null;
  if (a.a === 'undo') { if (!st.undo || !S.battle.pending || S.battle.pending.u !== u) return null; const o = st.undo; return { ...o, mv: st.mv + 1, S: { ...o.S, seq: S.seq + 1, fx: [] } }; }
  if (a.a === 'run') { try { const n = runTurn(st, p); return n && afterMove({ ...st, mv: st.mv + 1, S: n, undo: null }); } catch { return null; } }
  if (!ACTS.includes(a.a)) return null;
  try { const n = G.act(S, a); return afterMove({ ...st, mv: st.mv + 1, S: n, undo: G.canUndo(S, n) ? st : null }); } catch { return null; }
}
function actorsOf(st) {
  const all = Array.from({ length: st.n }, (_, i) => i);
  if (st.end) return [];
  if (!st.S || inTown(st)) return all.filter((i) => !st.ready[i]);
  const B = st.S.battle; if (B.over) return [];
  if (B.phase === 'pick') return all.filter((i) => { const u = heroOf(st, i); return G.alive(u) && !u.rest && u.pick.length < 2; });
  return B.pending && B.pending.u ? [+B.pending.u[1]] : [];
}

// ---------- 데구리 ----------
// 목표 칸에서부터 잰 걸음 수 (벽과 장애물은 돌아가요)
function field(B, from) {
  const d = {}, q = from.slice(); q.forEach((k) => { d[k] = 0; });
  while (q.length) { const k = q.shift(); for (const x of G.near(k)) { const c = B.cells[x]; if (!c || c.ob || d[x] !== undefined) continue; d[x] = d[k] + 1; q.push(x); } }
  return d;
}
// 데구리는 자기 차례를 한 수로 끝까지 둬요 (방에 쌓이는 수가 줄고, 기다리는 시간도 짧아져요)
function runTurn(st, p) {
  let S = st.S; const fx = [], u = 'h' + p, B0 = S.battle;
  if (B0.phase !== 'turn' || !B0.pending || B0.pending.u !== u) return null;
  for (let i = 0; i < 60; i++) {
    const B = S.battle; if (B.over || B.phase !== 'turn' || !B.pending || B.pending.u !== u || (i && B.pending.type === 'turn' && B.round !== B0.round)) break;
    const a = botMove({ ...st, S }, p); if (!a) break;
    S = G.act(S, a); fx.push(...S.fx);
    if (a.a === 'end' || a.a === 'guard') break;
  }
  return { ...S, fx, seq: st.S.seq + 1 };
}
function botMove(st, p) {
  if (!st.S && !st.cls[p]) return p && !st.cls[0] ? null : { t: 'cls', c: ORDER.find((c) => !st.cls.includes(c)), b: 1 };
  if (!st.S) return st.ready[p] ? null : !st.items[p].length ? { t: 'item', i: st.cls[p] === 'keeper' ? 'plank' : 'charm' } : { t: 'ready' };
  if (st.end) return null;
  if (inTown(st)) {
    const h = st.S.party[p], n = D.classes[h.cls].hand, deck = h.pool.slice(-n), it = ['vest', 'plank', 'charm'].find((i) => !h.items.includes(i) && h.gold >= D.items[i].price && h.items.length < 4);
    if (st.ready[p]) return null;
    if (p === 0 && st.S.battle && !st.S.battle.over.win) return { t: 'stop' };
    if (G.canLevel(h)) return { t: 'lv', card: Object.values(D.cards).filter((c) => c.cls === h.cls && c.lv <= h.lv + 1 && !h.pool.includes(c.id)).sort((a, b) => b.lv - a.lv)[0].id, perk: ['calm', 'push', 'body'][h.lv % 3] };
    if (deck.some((c) => !h.deck.includes(c))) return { t: 'deck', cards: deck };
    return it ? { t: 'buy', i: it } : { t: 'ready' };
  }
  const B = st.S.battle, u = heroOf(st, p), id = u.id, P = B.pending;
  const has = (s, re) => re.test(s), num = (s, re) => +(re.exec(s) || [0, 0])[1];
  if (B.over || !G.alive(u)) return null;
  if (B.phase === 'pick') {
    if (u.rest || u.pick.length) return null;
    if (u.hand.length < 2) return u.hp < u.max - 2 && u.disc.length > 1 ? { a: 'rest', u: id, card: u.disc[0] } : { a: 'breath', u: id };
    const pets = B.units.filter((x) => x.own === id).length;
    const val = (c) => (has(D.cards[c].top, /sum pet/) ? (pets < 2 ? 5 : 0) : 0) + (has(D.cards[c].top, /pet\d/) ? pets * 1.5 : 0) + (has(D.cards[c].top, /X/) && B.round < 4 ? -3 : 0) + num(D.cards[c].top, /a(\d)/), mv = (c) => (has(D.cards[c].bot, /X/) ? -4 : 0) + num(D.cards[c].bot, /m(\d)/);
    const top = u.hand.slice().sort((a, b) => val(b) - val(a))[0], bot = u.hand.filter((c) => c !== top).sort((a, b) => mv(b) - mv(a))[0];
    return { a: 'pick', u: id, cards: [top, bot] };
  }
  if (!P || P.u !== id) return null;
  if (P.type === 'guard') return P.n >= u.hp || P.n >= 4 ? (u.disc.length > 1 && (B.round > 5 || !u.hand.length) ? { a: 'guard', u: id, how: 'disc' } : { a: 'guard', u: id, how: 'hand', card: u.hand[0] }) : { a: 'guard', u: id, how: 'take' };
  if (P.type === 'turn') {
    const tv = (c) => has(D.cards[c].top, /a\d|pet/) + 2 * has(D.cards[c].top, /sum pet/);
    const it = st.S.party[p].items.find((i) => i === 'plank' && !u.used[i]); if (it) return { a: 'item', u: id, item: it };
    if (u.pick.length && !B.played.bot) { const c = u.pick.slice().sort((a, b) => tv(a) - tv(b))[0]; return { a: 'play', u: id, card: c, half: 'bot', basic: !has(D.cards[c].bot, /^m|; m/) || has(D.cards[c].bot, /X/) }; }
    if (u.pick.length && !B.played.top) return { a: 'play', u: id, card: u.pick[0], half: 'top', basic: has(D.cards[u.pick[0]].top, /tide\+/) };
    return { a: 'end', u: id };
  }
  if (P.type === 'move') {
    const sc = scOf(B.scn), C = Object.entries(B.cells), foes = G.live(B).filter((x) => x.side === 'm'), doors = C.filter((c) => c[1].door).map((c) => c[0]);
    let g = sc.goal.t === 'valve' ? C.filter((c) => c[1].valve === 1 && B.seen[c[0]]).map((c) => c[0]) : sc.goal.t === 'exit' ? C.filter((c) => c[1].exit && B.seen[c[0]]).map((c) => c[0]) : foes.length ? null : doors;
    if (g && !g.length) g = doors.length ? doors : null;
    const R = G.reach(B, u, P.n, { jump: P.jump }), F = g && field(B, g), E = field(B, foes.map((x) => x.k)), ideal = ['keeper', 'diver', 'smug', 'ringer'].includes(u.cls) ? 1 : 3;
    let best = u.k, bs = -1e9;
    for (const k in R) if (R[k].ok) {
      const e = E[k] === undefined ? 30 : E[k];
      let v = -R[k].c * .01 - (B.cells[k].trap ? 5 : 0) - (!u.swim && B.cells[k].h < 1 ? 1 : 0);
      if (F) v += -(F[k] === undefined ? 40 : F[k]) * 2 + (e <= ideal ? 1 : 0); else v -= Math.abs(e - (u.hp < u.max * .35 ? 5 : ideal));
      if (v > bs) { bs = v; best = k; }
    }
    return best === u.k ? { a: 'skip', u: id } : { a: 'move', u: id, k: best };
  }
  if (P.type === 'target') { const v = P.valid.map((i) => G.unit(B, i)).sort((a, b) => a.side === 'h' ? (b.max - b.hp) - (a.max - a.hp) : a.hp - b.hp); return { a: 'target', u: id, id: v[0].id }; }
  if (P.type === 'rec') return { a: 'rec', u: id, cards: u.disc.slice(0, P.n) };
  return { a: 'skip', u: id };
}

// ---------- 화면 ----------
const itemText = (it) => it.text || G.describe(it.act).join(', ') + (it.once ? ' · 한 번만' : ' · 쉬면 다시 써요');
function textOf(o) { return [o.v + (o.n || (o.v === 'd' ? 0 : '')) + (o.v === 'st' ? ' ' + o.st.join(' ') : ''), o.r && 'r' + o.r, o.p && 'p' + o.p, o.push && 'push' + o.push, o.pull && 'pull' + o.pull, ...(o.v === 'st' ? [] : o.st), ...['wet', 'self', 'hi', 'lo', 'coin', 'pair'].map((k) => o[k] && k + o[k])].filter(Boolean).join(' '); }
function cardHtml(id, o = {}) {
  const c = D.cards[id], half = (h, nm) => { const ok = o.use && !o.use[h]; return `<div class="mt-half mt-h-${h}${o.use && !ok ? ' off' : ''}" ${ok ? `data-play="${h}" data-card="${id}"` : ''}><ul>${G.describe(c[h]).map((t) => `<li${t === '쓰면 소멸' ? ' class="lose"' : ''}>${t}</li>`).join('')}</ul>${ok ? `<button type="button" class="mt-basic" data-basic="${h}" data-card="${id}">기본 ${nm} 2</button>` : ''}</div>`; };
  return `<div class="mt-card ${o.cls || ''}" ${o.use ? '' : `data-id="${id}"`} style="--c:${D.classes[c.cls].color}"><header><b>${c.name}</b><em>${c.init}</em></header>${half('top', '공격')}${half('bot', '이동')}${o.tag ? `<strong>${o.tag}</strong>` : ''}</div>`;
}

function view(ctx) {
  ctx.theme({ '--bg': '#bfd8d4', '--check': '#aecbc877', '--card': '#f3ead6', '--ink': '#1c3237', '--soft': '#5f7573', '--shade': '#86aaa6', '--chip': '#f3d48e', '--line': '#cdc0a0', '--accent': '#c8641f', '--on': '#ffe3a3' });
  ctx.board.innerHTML = `<style>${CSS}</style><div class="mt"><div class="mt-main"></div><div class="mt-ov" hidden></div></div>`;
  const root = ctx.board.querySelector('.mt'), main = root.querySelector('.mt-main'), ov = root.querySelector('.mt-ov');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), $ = (q) => main.querySelector(q);
  const SOUND = { step: 'step', wet: 'step', hit: 'bad', miss: 'tap', shoot: 'flip', heal: 'good', tide: 'roll', die: 'bad', coin: 'good', door: 'roll' };
  const BOARD = makeBoard({ play: (n) => SOUND[n] && ctx.sound(SOUND[n]) }, ctx.later);
  const me = ctx.me, mine = me >= 0, V = { st: null, q: [], playing: false, picks: [], rec: [], look: null, fresh: [], freshRun: -1, run: 0, seen: -1, d: null, fast: false, dead: false, shown: -1 };
  const send = (a) => { if (!V.playing && !V.dead) ctx.send(a); };
  const act = (a) => send({ ...a, u: 'h' + me });
  const close = () => { V.d = null; ov.hidden = true; ov.innerHTML = ''; ov.dataset.k = ''; };
  const sheet = (html, k = 'info') => { ov.innerHTML = `<div class="mt-sheet">${html}</div>`; ov.dataset.k = k; ov.hidden = false; };

  // 이 기기에 저장해 둔 진행
  const SAVE = 'bg_multtae';
  const saved = () => { try { return unpack(JSON.parse(localStorage.getItem(SAVE))); } catch { return null; } };
  function keep(st) {
    if (!mine || !st.S || !(st.S.screen === 'town' || st.S.battle.over)) return;
    const was = got(), now = [...new Set([...was, ...st.S.done])];
    if (now.length > was.length) { V.fresh = ORDER.filter((c) => D.classes[c].need > was.length && D.classes[c].need <= now.length); V.freshRun = st.run; try { localStorage.setItem(GOT, JSON.stringify(now)); } catch { /* 저장이 막힌 브라우저 */ } }
    try { if (st.S.done.includes(10)) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify(pack(st))); } catch { /* 저장이 막힌 브라우저 */ }
  }
  // 이 기기에서 깬 단계를 모아 새 인물을 열어요
  const GOT = 'bg_multtae_got';
  const got = () => { try { const a = JSON.parse(localStorage.getItem(GOT)), s = saved(); return [...new Set([...(Array.isArray(a) ? a.filter((i) => scOf(i)) : []), ...(s ? s.done : [])])]; } catch { return []; } };
  const isOpen = (c) => (D.classes[c].need || 0) <= got().length;
  const crewText = (g) => g.cur.map((c) => `${D.classes[c].who} ${g.h[c].p.length + 1}레벨`).join(', ');

  // 단계 사이: 레벨 올리기, 카드 바꾸기, 물건 사고팔기, 다음 갈 곳
  function town(st) {
    const S = st.S, s = scOf(st.scn), host = me === 0, open = S.open, last = S.battle ? { scn: S.battle.scn, win: S.battle.over.win } : S.last, lost = !!last && !last.win && last.scn === st.scn;
    main.className = 'mt-main mt-prep mt-town';
    main.innerHTML = `<section class="mt-maps"><h3>${host ? '다음은 어디로?' : '방장이 갈 곳을 골라요'}</h3><div>${D.scenarios.filter((x) => open.includes(x.id)).map((x) => `<button type="button" data-scn="${x.id}" class="${x.id === st.scn ? 'on' : ''}" ${host ? '' : 'disabled'}><b>${x.id}</b><span>${x.name}${S.done.includes(x.id) ? ' <small>깼어요</small>' : ''}</span></button>`).join('')}</div>${host ? '<button type="button" class="mt-stop" data-stop>여기서 마치기</button>' : ''}</section>
      <section class="mt-brief"><h2>${s.name}</h2><p>${s.intro}</p><p><b>목표</b> ${GOAL(s)}</p><p><b>물때</b> ${s.tide.map((t) => G.TIDE[t]).join(' → ')}</p>
        <div class="mt-seg">${[[-1, '쉬움'], [0, '보통'], [1, '어려움']].map(([d, t]) => `<button type="button" data-diff="${d}" class="${S.diff === d ? 'on' : ''}" ${host ? '' : 'disabled'}>${t}</button>`).join('')}</div></section>
      <section class="mt-crew">${S.party.map((h, i) => { const k = D.classes[h.cls], nx = G.XP[h.lv], my = i === me; return `<div class="mt-hero ${my ? 'on' : ''}" style="--c:${k.color}"><img src="${IMG[h.cls]}" alt=""><span><b>${k.who}</b> <i>${esc(ctx.names[i])}</i><small>${h.lv}레벨 · 체력 ${G.maxHp(h)} · 금화 ${h.gold}</small><small>경험 ${h.xp}${nx ? ' / ' + nx : ''}</small><u>${st.ready[i] ? '준비 끝' : G.canLevel(h) ? '레벨을 올릴 수 있어요' : '준비 중'}</u></span></div>`; }).join('')}</section>
      ${mine ? `<section class="mt-acts">${G.canLevel(S.party[me]) ? '<button type="button" class="mt-pri" data-open="lv">레벨 올리기</button>' : ''}<button type="button" data-open="deck">카드 바꾸기 <small>${S.party[me].deck.length}장 / 가진 카드 ${S.party[me].pool.length}장</small></button><button type="button" data-open="shop">잡화점 <small>금화 ${S.party[me].gold}</small></button><button type="button" data-open="swap">인물 바꾸기</button><button type="button" class="mt-pri mt-go" data-ready>${st.ready[me] ? '준비 취소' : lost ? '다시 도전!' : '다음 단계로!'}</button></section>` : ''}`;
    if (['lv', 'deck', 'shop', 'swap'].includes(ov.dataset.k)) panel(ov.dataset.k);
  }
  const jong = (w) => (w.charCodeAt(w.length - 1) - 44032) % 28, ro = (w) => w + (jong(w) && jong(w) !== 8 ? '으로' : '로'), un = (w) => w + (jong(w) ? '은' : '는');
  // 새 인물이 열리면 바꿀지, 지금 인물로 계속할지 골라요
  function askFresh(st) {
    const S = st.S, cs = V.fresh.filter((c) => !S.party.some((h) => h.cls === c)); V.fresh = []; if (!cs.length || !mine) return;
    const who = D.classes[S.party[me].cls].who;
    sheet(`<h2>새 인물로 바꿀까요?</h2><p>지금은 ${ro(who)} 하고 있어요. 바꿔도 ${un(who)} 자란 그대로 남고, 새 인물은 같은 레벨로 시작해요. 다음에 '인물 바꾸기'에서 바꿔도 돼요.</p><div class="mt-shop mt-swap">${cs.map((x) => `<div><img src="${IMG[x]}" alt=""><b>${D.classes[x].who} · ${D.classes[x].name}</b><small>${D.classes[x].desc}</small><button type="button" data-swap="${x}">${ro(D.classes[x].who)} 바꾸기</button></div>`).join('')}</div><button type="button" class="mt-pri" data-x>${ro(who)} 계속하기</button>`, 'fresh');
  }
  function panel(k) {
    const h = V.st.S.party && V.st.S.party[me], c = D.classes[h.cls], y = ov.firstChild ? ov.firstChild.scrollTop : 0;
    if (k === 'lv') {
      if (!G.canLevel(h)) return close();
      const d = V.d || (V.d = { c: null, p: null }), cs = Object.values(D.cards).filter((x) => x.cls === h.cls && x.lv > 1 && x.lv <= h.lv + 1 && !h.pool.includes(x.id));
      sheet(`<h2>${c.who}, ${h.lv + 1}레벨</h2><p>새 카드 한 장과 패 다듬기 하나를 골라요. 최대 체력도 ${c.grow} 늘어요.</p><div class="mt-grid">${cs.map((x) => cardHtml(x.id, { cls: x.id === d.c ? 'on' : '' })).join('')}</div><div class="mt-row">${Object.entries(D.perks).map(([i, t]) => `<button type="button" data-perk="${i}" class="${d.p === i ? 'on' : ''}">${t}</button>`).join('')}</div><div class="mt-row"><button type="button" data-x>나중에</button><button type="button" class="mt-pri" data-ok ${d.c && d.p ? '' : 'disabled'}>정했어요</button></div>`, k);
    } else if (k === 'deck') {
      const d = V.d || (V.d = { s: h.deck.slice() });
      sheet(`<h2>${c.who}의 카드</h2><p>싸움에 가져갈 카드 ${c.hand}장을 골라요. 지금 <b>${d.s.length}장</b>${h.pool.length > c.hand ? '. 카드를 누르면 빼거나 넣어요.' : '. 레벨을 올리면 고를 카드가 늘어요.'}</p><div class="mt-grid">${h.pool.slice().reverse().map((x) => cardHtml(x, { cls: d.s.includes(x) ? 'on' : 'out' })).join('')}</div><div class="mt-row mt-stick"><button type="button" data-x>닫기</button><button type="button" class="mt-pri" data-ok ${d.s.length === c.hand ? '' : 'disabled'}>저장</button></div>`, k);
    } else if (k === 'swap') {
      const S = V.st.S, cs = ORDER.filter((x) => !S.party.some((z) => z.cls === x));
      sheet(`<h2>${c.who} 대신 누가 갈까요?</h2><p>쉬는 인물도 자란 그대로 남아요. 새로 온 인물은 같은 레벨로 시작해요.</p><div class="mt-shop mt-swap">${cs.map((x) => { const z = D.classes[x], b = (S.bench || {})[x], o = b || isOpen(x); return `<div class="${o ? '' : 'lock'}"><img src="${IMG[x]}" alt=""><b>${z.who} · ${z.name}</b><small>${o ? z.desc : `단계 ${z.need}개를 깨면 열려요. 지금 ${got().length}개`}</small><button type="button" data-swap="${x}" ${o ? '' : 'disabled'}>${b ? `${b.lv}레벨 그대로 데려가기` : '데려가기'}</button></div>`; }).join('')}</div><button type="button" class="mt-pri" data-x>닫기</button>`, k);
    } else sheet(`<h2>잡화점</h2><p>금화 <b>${h.gold}</b> · 물건은 4개까지예요. 팔면 반값을 돌려받아요.</p><div class="mt-shop">${Object.entries(D.items).map(([i, it]) => { const has = h.items.includes(i); return `<div class="${has ? 'on' : ''}"><b>${it.name}</b><small>${itemText(it)}</small><button type="button" data-${has ? 'sell' : 'buy'}="${i}" ${!has && (h.gold < it.price || h.items.length > 3) ? 'disabled' : ''}>${has ? `팔기 ${Math.floor(it.price / 2)}` : `사기 ${it.price}`}</button></div>`; }).join('')}</div><button type="button" class="mt-pri" data-x>닫기</button>`, k);
    ov.firstChild.scrollTop = y;
  }
  function panelTap(k, d) {
    const h = V.st.S.party[me];
    if (k === 'lv') {
      if (d.id) V.d.c = d.id; else if (d.perk) V.d.p = d.perk;
      else if (d.ok !== undefined) { const x = V.d; close(); return ctx.send({ t: 'lv', card: x.c, perk: x.p }).then((ok) => { if (ok && !V.dead && V.st.S.screen === 'town') { const p = V.st.S.party[me]; if (!p.deck.includes(x.c)) { ctx.toast('새 카드를 넣으려면 한 장을 빼요'); panel('deck'); } } }); }
      return panel(k);
    }
    if (k === 'deck') {
      const n = D.classes[h.cls].hand;
      if (d.id) { const i = V.d.s.indexOf(d.id); if (i >= 0) V.d.s.splice(i, 1); else if (V.d.s.length < n) V.d.s.push(d.id); else ctx.toast('먼저 한 장을 빼 주세요'); return panel(k); }
      if (d.ok !== undefined) { const c = V.d.s; close(); send({ t: 'deck', cards: c }); }
      return;
    }
    if (d.swap) { close(); return send({ t: 'swap', c: d.swap }); }
    if (d.buy) send({ t: 'buy', i: d.buy }); else if (d.sell) send({ t: 'sell', i: d.sell });
  }

  function prep(st) {
    const s = scOf(st.scn), host = me === 0, g = st.prog, sv = host && !g && saved();
    if (sv && !V.asked) { V.asked = true; try { const t = +localStorage.getItem('bg_multtae_cont'); localStorage.removeItem('bg_multtae_cont'); if (Date.now() - t < 1800000) ctx.later(50, () => send({ t: 'load', g: sv })); } catch { /* 저장이 막힌 브라우저 */ } }
    main.className = 'mt-main mt-prep';
    main.innerHTML = `${sv ? `<section class="mt-load"><span><b>하던 이야기가 있어요</b><small>다음은 ${sv.scn}번 ${scOf(sv.scn).name} · ${crewText(sv)}</small></span><button type="button" class="mt-pri" data-load>이어서 하기</button></section>` : g ? `<section class="mt-load"><span><b>이어서 하는 중이에요</b><small>${crewText(g)}</small></span>${host ? '<button type="button" data-fresh>처음부터 하기</button>' : ''}</section>` : ''}<section class="mt-maps"><h3>${host ? '어디로 갈까요?' : '방장이 갈 곳을 골라요'}</h3><div>${D.scenarios.filter((x) => !g || g.open.includes(x.id)).map((x) => `<button type="button" data-scn="${x.id}" class="${x.id === st.scn ? 'on' : ''}" ${host ? '' : 'disabled'}><b>${x.id}</b><span>${x.name}</span></button>`).join('')}</div></section>
      <section class="mt-brief"><h2>${s.name}</h2><p>${s.intro}</p><p><b>목표</b> ${GOAL(s)}${g ? '' : ` · <b>${LV[s.id]}레벨</b>로 시작해요`}</p>${g ? '' : '<p>이기면 이 인물 그대로 다음 단계로 이어져요.</p>'}<p><b>물때</b> ${s.tide.map((t) => G.TIDE[t]).join(' → ')}</p>
        <div class="mt-seg">${[[-1, '쉬움'], [0, '보통'], [1, '어려움']].map(([d, t]) => `<button type="button" data-diff="${d}" class="${st.diff === d ? 'on' : ''}" ${host ? '' : 'disabled'}>${t}</button>`).join('')}</div></section>
      ${mine && !st.cls[me] ? '<h3 class="mt-who">누구로 할까요?</h3>' : ''}<section class="mt-crew">${ORDER.map((c) => { const q = st.cls.indexOf(c), k = D.classes[c], o = isOpen(c) || q >= 0 || !!(g && g.h[c]); return `<button type="button" data-cls="${c}" class="${q === me && mine ? 'on' : ''}${o ? '' : ' lock'}" style="--c:${k.color}" ${mine && o && (q < 0 || q === me || st.auto[q]) ? '' : 'disabled'}><img src="${IMG[c]}" alt=""><span><b>${k.who}</b> <i>${k.name}</i><small>${g && g.h[c] ? `${g.h[c].p.length + 1}레벨 · 금화 ${g.h[c].g} · 물건 ${g.h[c].i.length}개` : o ? k.desc : `단계 ${k.need}개를 깨면 열려요. 지금 ${got().length}개`}</small><u>${!o ? '' : q < 0 ? '비어 있어요' : esc(ctx.names[q]) + (st.ready[q] ? ' · 준비 끝' : '')}</u></span></button>`; }).join('')}</section>
      ${mine && !(g && g.h[st.cls[me]]) ? `<section class="mt-items"><h3>챙길 물건 <small>${st.items[me].length} / 2</small></h3><div>${Object.entries(D.items).map(([i, it]) => `<button type="button" data-it="${i}" class="${st.items[me].includes(i) ? 'on' : ''}"><b>${it.name}</b><small>${itemText(it)}</small></button>`).join('')}</div></section>` : ''}${mine ? `<button type="button" class="mt-pri mt-go" data-ready ${st.cls[me] ? '' : 'disabled'}>${!st.cls[me] ? '인물을 먼저 골라요' : st.ready[me] ? '준비 취소' : '준비 끝!'}</button>` : ''}`;
  }

  function hint(t, btn = '') { const e = $('.mt-hint'); if (e) e.innerHTML = `<span>${t}</span>${btn}`; }
  function row(img, name, t, n, cls) { return `<div class="mt-ord ${cls}"><img src="${IMG[img]}" alt=""><div><b>${name}</b>${t ? `<span>${t}</span>` : ''}</div><em>${n}</em></div>`; }
  function battle(st) {
    const S = st.S, B = S.battle, s = scOf(B.scn), P = B.pending;
    if (!$('.mt-field') || V.run !== st.run) {
      V.run = st.run; V.picks = []; V.rec = []; V.look = null; if (ov.dataset.k !== 'over') close();
      main.className = 'mt-main mt-fight';
      main.innerHTML = '<div class="mt-top"></div><aside class="mt-order"></aside><div class="mt-field"></div><aside class="mt-info"></aside><footer class="mt-dock"><div class="mt-me"></div><div class="mt-work"><div class="mt-hint"></div><div class="mt-hand"></div></div></footer>';
      BOARD.mount($('.mt-field'), S, tap, hover);
    } else BOARD.sync(S);
    const left = Object.values(B.cells).filter((c) => c.valve === 1).length;
    $('.mt-top').innerHTML = `<b>${s.name}</b><span>${GOAL(s)}${s.goal.t === 'valve' ? ` · 남은 수문 ${left}` : ''}</span><b>${B.round}라운드</b><div class="mt-tide">${[0, 1, 2, 3].map((i) => { const t = G.tideAt(B, i); return `<span class="t${t}${i ? '' : ' now'}"><small>${i ? (i === 1 ? '다음' : '+' + i) : '지금'}</small>${G.TIDE[t]}</span>`; }).join('')}</div><button type="button" data-b="help">자세한 규칙</button><button type="button" data-b="fast">${V.fast ? '빠르게' : '보통 속도'}</button>`;
    const who = (u) => `${D.classes[u.cls].who} <i>${esc(ctx.names[+u.id[1]])}</i>`; let h = '';
    if (B.phase === 'pick') h = B.units.filter((u) => u.side === 'h').map((u) => row(u.cls, who(u), '', u.out ? '탈진' : u.rest ? '쉬기' : u.pick.length ? '골랐음' : '고르는 중', 'h sm')).join('');
    else { const seen = {}; B.order.forEach((o, i) => { const u = G.unit(B, o.u); if (!u || !G.alive(u)) return; if (u.side === 'h') { h += row(u.cls, who(u), '', o.init, `h ${B.cur === u.id ? 'cur' : i < B.ti ? 'past' : ''}`); return; } if (seen[u.t]) return; seen[u.t] = 1; const all = G.live(B).filter((x) => x.t === u.t); h += row(u.t, D.monsters[u.t].name + (all.length > 1 ? ' ×' + all.length : ''), G.describe(D.monsters[u.t].acts[B.acts[u.t].i][1], G.stats(B, u)).join('<br>'), o.init, (u.side === 'a' ? 'h ' : '') + (all.some((x) => x.id === B.cur) ? 'cur' : all.every((x) => B.order.findIndex((z) => z.u === x.id) < B.ti) ? 'past' : '')); }); }
    $('.mt-order').innerHTML = h; info(V.look); dock();
    if (P && P.type === 'guard' && P.u === 'h' + me) guard(P); else if (ov.dataset.k === 'guard') close();
    if (B.over && st.end && me === 0 && B.scn !== 10) { try { localStorage.setItem('bg_multtae_cont', String(Date.now())); } catch { /* 저장이 막힌 브라우저 */ } }
    if (B.over && V.shown !== st.run) {
      V.shown = st.run; const w = B.over.win, last = st.end && w && B.scn === 10;
      sheet(`<h2>${w ? s.name + ', 해냈어요' : '물러나요…'}</h2><p>${w ? s.outro : '경험과 금화는 그대로 남아요. 카드와 물건을 손보고 다시 도전해 봐요.'}</p><p>${B.over.gain.map((x) => `<b>${D.classes[S.party[x.i].cls].who}</b> 경험 +${x.xp}, 금화 +${x.gold}`).join('<br>')}</p>${V.freshRun === st.run && V.fresh.length ? `<div class="mt-new">${V.fresh.map((c) => `<img src="${IMG[c]}" alt=""><p><b>새 인물이 열렸어요! ${D.classes[c].who} · ${D.classes[c].name}</b><br>${D.classes[c].desc}</p>`).join('')}</div>` : ''}${st.end && !last ? `<p>방이 길어져서 여기서 한 번 끊어요. 진행은 저장했어요. ${me === 0 ? "결과 창에서 '같은 멤버로 다시 하기'를 누르면 새 방에서 저절로 이어져요." : '방장이 새 방을 열면 이어서 할 수 있어요.'}</p>` : ''}<button type="button" class="mt-pri" data-x>${st.end ? '닫기' : w ? '다음으로' : '다시 준비하기'}</button>`, 'over');
    }
  }
  function info(k) {
    const e = $('.mt-info'); if (!e || !V.st.S || !V.st.S.battle) return; const B = V.st.S.battle, u = k && B.seen[k] && G.at(B, k), c = k && B.seen[k] && B.cells[k]; let h;
    if (u) {
      const m = u.side !== 'h', a = m && G.stats(B, u), d = m ? D.monsters[u.t] : D.classes[u.cls];
      h = `<img src="${IMG[u.cls || u.t]}" alt=""><h3>${G.nameOf(u)}${u.e ? ' · 정예' : ''}</h3><p>체력 ${u.hp} / ${u.max}${(a ? a.shield : 0) + u.sh ? ' · 방어 ' + ((a ? a.shield : 0) + u.sh) : ''}</p>${m ? `<p>이동 ${a.m} · 공격 ${a.a} · 거리 ${a.r}</p><p>${[u.own && `${G.nameOf(G.unit(B, u.own))}의 갈매기예요`, d.fly && '날아다녀요', d.swim && '헤엄쳐요', d.boss && '밀리거나 묶이지 않아요', G.rage(u) && '사나워져서 이동과 공격이 1씩 늘었어요'].filter(Boolean).join(' · ')}</p>` : ''}${Object.keys(u.st).map((x) => `<p><b>${D.status[x].i} ${D.status[x].n}</b> ${D.status[x].d}</p>`).join('')}`;
    } else if (c) {
      const dp = G.depth(B, k);
      h = `<h3>${c.door ? '닫힌 문' : c.ob === 'rock' ? '돌무더기' : c.ob === 'salt' ? `소금벽 (${c.salt}라운드)` : c.trap ? `덫 (${c.trap} 피해)` : c.valve === 1 ? '수문' : c.valve ? '돌린 수문' : c.chest ? '상자' : c.exit ? '출구' : ['낮은 바닥', '중간 바닥', '높은 바닥'][c.h]}</h3><p>${['마른 땅', '얕은 물 · 이동 2', '깊은 물 · 헤엄쳐야 지나가요'][dp]}</p><p>${['반물부터 잠기고 만조에는 깊어져요.', '만조에만 얕게 잠겨요.', '물에 잠기지 않아요.'][c.h]}</p>`;
    } else h = '<h3>살펴보기</h3><p>칸이나 몬스터에 마우스를 올리면 설명이 나와요.</p>';
    e.innerHTML = `<div>${h}</div><div class="mt-log">${B.log.slice(-7).reverse().map((t) => `<p>${esc(t)}</p>`).join('')}</div>`;
  }
  const myMove = () => { const B = V.st.S && V.st.S.battle, P = B && B.pending; return P && P.type === 'move' && P.u === 'h' + me ? { B, P, u: G.unit(B, P.u), R: G.reach(B, G.unit(B, P.u), P.n, { jump: P.jump }) } : null; };
  function hover(k) { if (V.playing || !V.st.S.battle) return; V.look = k; info(k); const m = myMove(); if (m) BOARD.path(m.u.k, k && m.R[k] && m.R[k].ok ? G.pathTo(m.R, k) : null); }
  function tap(k) {
    if (V.playing || !V.st.S.battle) return; V.look = k; info(k); const B = V.st.S.battle, P = B.pending; if (!P || P.u !== 'h' + me) return;
    const m = myMove(); if (m) { if (k !== m.u.k && m.R[k] && m.R[k].ok) act({ a: 'move', k }); }
    else if (P.type === 'target') { const v = G.at(B, k); if (v && P.valid.includes(v.id)) act({ a: 'target', id: v.id }); }
    else if (P.type === 'hex' && P.valid.includes(k)) act({ a: 'hex', k });
  }
  function dock() {
    const st = V.st, S = st.S, B = S.battle, P = B.pending, my = mine && P && P.u === 'h' + me, marks = {};
    const u = heroOf(st, B.phase === 'pick' || !P || !P.u ? Math.max(0, me) : +P.u[1]), c = D.classes[u.cls], name = esc(ctx.names[+u.id[1]]);
    let t = '', btn = '', cards = ''; V.picks = V.picks.filter((x) => u.hand.includes(x));
    if (B.over) t = B.over.win ? '해냈어요!' : '이번엔 물러나요';
    else if (B.phase === 'pick') {
      const ch = u.pick.length ? u.pick : V.picks;
      if (!G.alive(u)) t = '탈진했어요. 동료를 믿어 봐요.';
      else if (!mine) t = '모두 카드를 고르는 중이에요';
      else if (u.rest || u.pick.length) { t = '준비 끝. 다른 사람을 기다려요.'; btn = '<button type="button" data-b="unpick">다시 고르기</button>'; }
      else {
        t = u.hand.length < 2 ? '카드가 모자라요. 쉬어야 해요.' : ['순서를 정할 카드를 먼저 골라요', '함께 쓸 카드를 한 장 더 골라요', '이대로 할까요?'][V.picks.length];
        if (V.picks.length === 2) btn = '<button type="button" data-b="swap">순서 카드 바꾸기</button><button type="button" class="mt-pri" data-b="ready">정했어요</button>';
        if (u.disc.length > 1) btn += `${(B.breath || {})[u.id] ? '' : '<button type="button" data-b="breath">숨 고르기 <small>무작위 1장 잃음</small></button>'}<button type="button" data-b="rest">길게 쉬기 <small>1장 골라 잃고 체력 +2</small></button>`;
      }
      cards = mine ? u.hand.map((x) => cardHtml(x, { cls: ch.includes(x) ? 'on' : '', tag: ch[0] === x ? '순서' : ch[1] === x ? '함께' : '' })).join('') : '';
    } else if (P && P.u) {
      const wait = `${name} 차례예요`, undo = st.undo ? '<button type="button" data-b="undo">되돌리기</button>' : '', skip = '<button type="button" data-b="skip">건너뛰기</button>';
      cards = u.pick.map((x) => cardHtml(x, { cls: 'big', use: my && P.type === 'turn' ? B.played : { top: 1, bot: 1 } })).join('');
      if (P.type === 'turn') {
        t = my ? (u.pick.length === 2 ? '한 장은 위쪽, 한 장은 아래쪽을 눌러 써요' : u.pick.length ? '남은 카드를 써요' : '카드를 다 썼어요') : wait;
        cards += `<div class="mt-bag">${S.party[+u.id[1]].items.filter((i) => D.items[i].act).map((i) => `<button type="button" data-item="${i}" ${u.used[i] || !my ? 'disabled' : ''}><b>${D.items[i].name}</b><small>${u.used[i] ? '썼어요' : itemText(D.items[i])}</small></button>`).join('')}</div>`;
        if (my) btn = `${undo}<button type="button" class="${u.pick.length ? '' : 'mt-pri'}" data-b="end">차례 끝내기</button>`;
      } else if (!my) t = P.type === 'guard' ? `${name}이(가) 큰 피해를 막을지 고르는 중이에요` : wait;
      else if (P.type === 'move') { t = `이동 ${P.n}${P.jump ? ' (도약)' : ''} · 갈 칸을 눌러요`; btn = undo + skip; const m = myMove(); for (const k in m.R) if (m.R[k].ok && k !== u.k) marks[k] = B.cells[k].trap ? 'warn' : 'go'; }
      else if (P.type === 'target') { t = `${G.describe(textOf(P.step)).join('')} · 대상을 눌러요${P.left > 1 ? ` (${P.left}번 남음)` : ''}`; btn = undo + skip; P.valid.forEach((i) => { const v = G.unit(B, i); if (v) marks[v.k] = v.side === 'm' ? 'foe' : 'ally'; }); }
      else if (P.type === 'hex') { t = `${P.step.v === 'wall' ? '소금벽을 세울' : '덫을 놓을'} 칸을 눌러요`; btn = undo + skip; P.valid.forEach((k) => { marks[k] = 'go'; }); }
      else if (P.type === 'rec') { t = `되찾을 카드를 ${P.n}장까지 골라요`; V.rec = V.rec.filter((x) => u.disc.includes(x)); cards = u.disc.map((x) => cardHtml(x, { cls: V.rec.includes(x) ? 'on' : '' })).join(''); btn = '<button type="button" class="mt-pri" data-b="rec">되찾기</button>'; }
    }
    $('.mt-me').innerHTML = `<img src="${IMG[u.cls]}" alt=""><b>${c.who}</b><small>체력 ${u.hp} / ${u.max}<br>손 ${u.hand.length} · 버림 ${u.disc.length} · 소멸 ${u.lost.length}</small><button type="button" data-b="piles" data-p="${u.id[1]}">카드 더미</button>`;
    hint(t, btn); const hd = $('.mt-hand'), x = hd.scrollLeft; hd.innerHTML = cards; hd.scrollLeft = x; BOARD.marks(marks);
    // 창이 좁아서 손패가 잘리면 한눈에 펼쳐 볼 수 있게 해요
    if (mine && B.phase === 'pick' && G.alive(u) && hd.scrollWidth > hd.clientWidth + 4) $('.mt-hint span').insertAdjacentHTML('afterend', `<button type="button" data-b="hand">손패 ${u.hand.length}장 펼치기</button>`);
    if (ov.dataset.k === 'hand') { if (B.phase === 'pick' && !u.pick.length && !u.rest) spread(u); else close(); }
  }
  function spread(u) { const y = ov.firstChild ? ov.firstChild.scrollTop : 0; sheet(`<h2>손패 ${u.hand.length}장</h2><p>${['순서를 정할 카드를 먼저 골라요.', '함께 쓸 카드를 한 장 더 골라요.', '두 장을 골랐어요.'][V.picks.length]}</p><div class="mt-grid">${u.hand.map((x) => cardHtml(x, { cls: V.picks.includes(x) ? 'on' : '', tag: V.picks[0] === x ? '순서' : V.picks[1] === x ? '함께' : '' })).join('')}</div><div class="mt-row mt-stick"><button type="button" data-x>닫기</button><button type="button" class="mt-pri" data-b="ready" ${V.picks.length === 2 ? '' : 'disabled'}>정했어요</button></div>`, 'hand'); ov.firstChild.scrollTop = y; }
  function guard(P) { const u = heroOf(V.st, me); sheet(`<h2>${P.n} 피해를 받아요</h2><p>지금 체력 ${u.hp}. 카드를 잃고 모두 막을 수 있어요.</p><div class="mt-row"><button type="button" data-g="take">${P.n >= u.hp ? '맞고 탈진하기' : `그냥 맞기 (체력 ${u.hp - P.n})`}</button>${u.disc.length > 1 ? '<button type="button" data-g="disc">버린 카드 2장으로 막기</button>' : ''}</div>${u.hand.length ? `<p>손에 든 카드를 누르면 그 한 장으로 막아요.</p><div class="mt-grid">${u.hand.map((x) => cardHtml(x)).join('')}</div>` : ''}`, 'guard'); }
  const HELP = `<h2>자세한 규칙</h2>${[['이어지는 이야기', '이기면 같은 인물로 다음 단계에 가요. 사이사이 레벨을 올리고, 카드를 바꾸고, 물건을 사요. 져도 경험과 금화는 남아요. 진행은 이 기기에 저장돼요.'], ['내 차례', '두 장 중 한 장은 위쪽, 다른 한 장은 아래쪽을 써요. 위쪽은 기본 공격 2, 아래쪽은 기본 이동 2로 바꿔 쓸 수도 있어요.'], ['물때', '얕은 물은 들어갈 때 이동이 2 들어요. 서 있는 칸이 깊어지면 2 피해를 받고 휩쓸려요. 흰 점선 테두리는 다음 라운드에 깊어지는 칸이에요.'], ['쉬기', '숨 고르기는 버린 카드 중 아무거나 한 장을 잃고 나머지를 되찾아요. 길게 쉬기는 한 라운드를 쉬는 대신 잃을 카드를 고르고 체력 2를 회복해요.'], ['문', '문을 열면 모두 체력 3을 회복하고, 잃은 카드 한 장이 버린 더미로 돌아와요. 새 방에는 새 몬스터가 기다려요.'], ['우두머리', '체력이 절반 아래로 내려가면 사나워져서 이동과 공격이 1씩 늘어요.'], ['공격 패', '공격할 때마다 패를 뒤집어 피해가 바뀌어요. 빗나감도, 두 배인 큰 파도도 있어요.'], ['밀기', '벽에 부딪히면 1 피해, 깊은 물에 빠지면 3 피해예요. 덫도 밟게 할 수 있어요.'], ...Object.values(D.status).map((s) => [s.i + ' ' + s.n, s.d])].map(([a, b]) => `<p><b>${a}</b> ${b}</p>`).join('')}<button type="button" class="mt-pri" data-x>알겠어요</button>`;

  root.onclick = (e) => {
    const t = e.target.closest('button,[data-id],[data-play]'); if (!t || !root.contains(t) || t.disabled || !V.st) return; const d = t.dataset, st = V.st;
    if (d.x !== undefined) { const o = ov.dataset.k === 'over'; close(); if (o && inTown(st)) { if ($('.mt-field')) town(st); if (V.freshRun === st.run) askFresh(st); } return; }
    if (d.b === 'help') return sheet(HELP);
    if (d.b === 'fast') { V.fast = !V.fast; t.textContent = V.fast ? '빠르게' : '보통 속도'; return; }
    if (d.b === 'piles') { const u = heroOf(st, +d.p); return sheet(`<h2>${D.classes[u.cls].who}의 카드 더미</h2>${[['손', u.hand], ['버림', u.disc], ['소멸', u.lost]].map(([n, a]) => `<h3>${n} ${a.length}장</h3><div class="mt-grid">${a.map((x) => cardHtml(x)).join('')}</div>`).join('')}<button type="button" class="mt-pri" data-x>닫기</button>`); }
    if (!mine) return;
    if (inTown(st)) {
      if (d.stopok !== undefined) { close(); return send({ t: 'stop' }); }
      if (!ov.hidden) { if (!V.playing && ['lv', 'deck', 'shop', 'swap', 'fresh'].includes(ov.dataset.k)) panelTap(ov.dataset.k, d); return; }
      if ($('.mt-field')) return;
      if (d.open) { V.d = null; panel(d.open); } else if (d.scn) { if (+d.scn !== st.scn) send({ t: 'scn', id: +d.scn }); } else if (d.diff) send({ t: 'diff', d: +d.diff }); else if (d.ready !== undefined) send({ t: 'ready' });
      else if (d.stop !== undefined) sheet('<h2>여기서 마칠까요?</h2><p>진행은 이 기기에 저장돼요. 다음에 방을 만들 때 이어서 할 수 있어요.</p><div class="mt-row"><button type="button" data-x>더 하기</button><button type="button" class="mt-pri" data-stopok>마치기</button></div>', 'stop');
      return;
    }
    if (st.end) return;
    if (!st.S) { if (d.load !== undefined) { const g = saved(); if (g) send({ t: 'load', g }); } else if (d.fresh !== undefined) send({ t: 'fresh' }); else if (d.scn) send({ t: 'scn', id: +d.scn }); else if (d.diff) send({ t: 'diff', d: +d.diff }); else if (d.cls) { if (st.cls[me] !== d.cls) send({ t: 'cls', c: d.cls }); } else if (d.it) { if (st.items[me].length > 1 && !st.items[me].includes(d.it)) ctx.toast('물건은 두 개까지예요'); else send({ t: 'item', i: d.it }); } else if (d.ready !== undefined) send(ctx.chat ? { t: 'ready' } : { t: 'ready', solo: 1 }); return; }
    if (V.playing) return; const B = st.S.battle, P = B.pending, u = heroOf(st, me);
    if (ov.dataset.k === 'guard' && !ov.hidden) { if (d.g) act({ a: 'guard', how: d.g }); else if (d.id) act({ a: 'guard', how: 'hand', card: d.id }); return; }
    if (ov.dataset.k === 'rest' && !ov.hidden) { if (d.id) { close(); V.picks = []; act({ a: 'rest', card: d.id }); } return; }
    if (!ov.hidden && ov.dataset.k !== 'hand') return;
    if (B.phase === 'pick') {
      if (d.id && !u.pick.length && !u.rest) { const i = V.picks.indexOf(d.id); if (i >= 0) V.picks.splice(i, 1); else if (V.picks.length < 2) V.picks.push(d.id); else V.picks[1] = d.id; ctx.sound('tap'); return dock(); }
      if (d.b === 'hand') return spread(u);
      if (d.b === 'swap') { V.picks.reverse(); return dock(); }
      if (d.b === 'ready') { if (ov.dataset.k === 'hand') close(); return act({ a: 'pick', cards: V.picks.slice() }); }
      if (d.b === 'unpick' || d.b === 'breath') return act({ a: d.b });
      if (d.b === 'rest') sheet(`<h2>길게 쉬기</h2><p>잃을 카드 한 장을 골라요.</p><div class="mt-grid">${u.disc.map((x) => cardHtml(x)).join('')}</div><button type="button" data-x>그만두기</button>`, 'rest');
      return;
    }
    if (!P || P.u !== u.id) return;
    if (d.basic) return act({ a: 'play', card: d.card, half: d.basic, basic: 1 });
    if (d.play) return act({ a: 'play', card: d.card, half: d.play });
    if (d.item) return act({ a: 'item', item: d.item });
    if (d.id && P.type === 'rec') { const i = V.rec.indexOf(d.id); if (i >= 0) V.rec.splice(i, 1); else if (V.rec.length < P.n) V.rec.push(d.id); else V.rec[V.rec.length - 1] = d.id; return dock(); }
    if (d.b === 'rec') return act({ a: 'rec', cards: V.rec.slice() });
    if (['undo', 'skip', 'end'].includes(d.b)) act({ a: d.b });
  };

  // 새 판이 오면 움직임을 차례로 보여 준 뒤에 그려요. 여러 수가 한꺼번에 오면 마지막 판만 그려요
  async function drain() {
    if (V.playing) return; V.playing = true;
    while (V.q.length && !V.dead) {
      const n = V.q.shift(), o = V.st;
      if (V.q.length < 6 && o && o.S && n.S && n.S.battle && o.S.battle && n.run === o.run && n.S.seq === o.S.seq + 1 && n.S.fx.length && $('.mt-field')) { root.classList.add('busy'); BOARD.marks({}); try { await BOARD.play(n.S, V.fast ? .45 : 1); } catch (e) { console.error(e); } root.classList.remove('busy'); }
      V.st = n; keep(n);
      const l = n.S && n.S.battle && n.S.battle.phase === 'pick' && !n.S.battle.over && n.S.fx.find((f) => f.k === 'lost' && f.u === 'h' + me);
      if (l && o && o.S && n.S.seq === o.S.seq + 1) sheet(`<h2>'${D.cards[l.card].name}' 카드를 잃었어요</h2><p>나머지 버린 카드는 손으로 돌아왔어요. 잃은 카드는 문을 열 때 한 장씩 되찾아요.</p><div class="mt-grid mt-one">${cardHtml(l.card)}</div><button type="button" class="mt-pri" data-x>알겠어요</button>`, 'lost');
    }
    V.playing = false; if (V.dead) return;
    const st = V.st;
    // 싸움이 막 끝났으면 판 위에 결과를 보여 주고, 닫으면 정비 화면으로 가요
    if (!st.S) prep(st);
    else if (st.S.battle && !(inTown(st) && V.shown === st.run && ov.dataset.k !== 'over')) battle(st);
    else if (st.S.battle || st.S.screen === 'town') { if (st.end) { if ($('.mt-field')) dock(); } else town(st); }
  }
  return { draw(st) { if (!V.q.length && V.st === st) return; V.q.push(st); drain(); }, dispose() { V.dead = true; }, look: () => V };
}

export default {
  id: 'multtae',
  name: '물때',
  desc: '물이 차오르고 빠지는 항구에서 힘을 합쳐 싸우는 카드 전략 게임. 카드 두 장의 위와 아래를 골라 써요',
  author: '지닝',
  minutes: '한 단계 30~60분',
  wide: true,
  players: { min: 2, max: 4 },
  rules: [
    '모두 한편이에요. 시작할 단계와 인물, 물건을 고르고 다 같이 준비를 눌러요.',
    '라운드마다 카드 두 장을 골라요. 먼저 고른 카드의 숫자가 내 순서이고, 작을수록 빨라요.',
    '내 차례에는 한 장은 위쪽, 다른 한 장은 아래쪽을 써요.',
    '물높이는 라운드마다 바뀌어요. 깊은 물에는 못 들어가고, 서 있던 칸이 깊어지면 휩쓸려요.',
    '낼 카드가 없거나 체력이 0이 되면 탈진해요. 버린 카드가 2장 이상이면 쉬어서 되찾아요.',
    '3 이상 맞을 때는 카드를 잃고 피해를 막을 수 있어요.',
    '목표를 이루면 같은 인물로 다음 단계에 가요. 사이에 레벨을 올리고 카드와 물건을 바꿔요.',
    '모두 탈진하면 물러나요. 얻은 경험은 남아서 다시 도전할 수 있어요.',
  ],
  score: { label: '시나리오 점수', order: 'high', format: (v) => v + '점' },
  thumb: () => `<img src="${IMG.keeper}" alt="" style="width:66px;height:66px;object-fit:cover;display:block">`,
  setup: (n, rng) => ({ n, seed: Math.floor(rng() * 2 ** 31), scn: 1, diff: 0, cls: Array(n).fill(null), auto: Array(n).fill(false), items: Array.from({ length: n }, () => []), ready: Array(n).fill(false), prog: null, S: null, undo: null, mv: 0, run: 0, best: 0, wins: 0, solo: false, end: false }),
  current: (st) => { const a = actorsOf(st); return a.length ? a[0] : -1; },
  actors: actorsOf,
  play: playMove,
  // 먼저 온 움직임을 보여 주는 동안 데구리가 기다려요
  botDelay: (st) => 700 + (st.S ? Math.min(8000, (st.S.battle ? st.S.fx : []).filter((f) => f.k !== 'log').length * 200) : 0),
  bot: (st, p) => { const a = botMove(st, p), P = st.S && st.S.battle && st.S.battle.pending; return a && a.a && P && P.type === 'turn' && P.u === 'h' + p ? { a: 'run', u: 'h' + p } : a; },
  botStep: botMove,
  points: (st, i) => { if (!st.S) return st.ready[i] ? '준비 끝' : st.cls[i] ? D.classes[st.cls[i]].who : '미정'; if (!st.S.battle || inTown(st)) return st.ready[i] ? '준비 끝' : `${st.S.party[i].lv}레벨`; const u = heroOf(st, i); return u.out ? '탈진' : `♥${u.hp}/${u.max}`; },
  detail: (st, i) => { if (!st.cls[i]) return '<p>아직 인물을 고르지 않았어요.</p>'; const c = D.classes[st.cls[i]]; return `<p><b>${c.who}</b> · ${c.name}</p><p>${c.desc}</p>${st.S ? `<p>${st.S.party[i].lv}레벨 · 물건: ${st.S.party[i].items.map((x) => D.items[x].name).join(', ') || '없어요'}</p>` : ''}`; },
  // 끝: 마지막 단계를 깨거나, 방장이 마치거나, 방이 길어졌을 때. 점수는 깬 단계 중 가장 높은 것
  // (단계 번호 × 100 + 빨리 깬 만큼 + 남은 사람 수 + 난이도 보너스)
  result: (st) => st.end ? { winners: st.wins ? st.cls.map((_, i) => i) : [], scores: st.cls.map(() => st.best) } : null,
  view,
};

const CSS = `.mt{position:relative;flex:1;min-height:0;display:flex;background:#122b30;color:#e9e4d3;font:14px/1.45 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;word-break:keep-all;border-radius:8px;overflow:hidden}
.mt h2,.mt h3{font-family:Batang,serif;line-height:1.3}.mt h2{font-size:22px}.mt h3{font-size:16px}.mt p{margin:0 0 5px}.mt i{font-style:normal}.mt img{object-fit:cover;flex:none}
.mt button{background:#1f464c;border:1px solid #3a686d;border-radius:6px;padding:5px 12px;min-height:34px}
.mt button:hover:not(:disabled){background:#2a5960}.mt button:disabled{cursor:default}
.mt .mt-pri{background:#e8a33d;border-color:#f3c072;color:#2a1a04;font-weight:700}.mt .mt-pri:hover{background:#f3b557}
.mt button:focus-visible{outline:3px solid #9be0ff}
.mt-main{flex:1;min-height:0}
.mt-prep{display:grid;grid-template-columns:250px 1fr;gap:12px 20px;padding:16px 18px;overflow:auto;align-content:start}
.mt-maps{grid-row:1/6}.mt-maps>div{display:grid;gap:5px;margin-top:8px}.mt-maps button{display:flex;gap:10px;text-align:left}.mt-maps b{width:20px;color:#f3c072}
.mt .on{background:#33666b;border-color:#f3c072;box-shadow:0 0 0 1px #f3c072}
.mt-seg{display:flex;gap:6px;margin-top:8px}
.mt-crew{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:9px}.mt-crew button{display:flex;gap:10px;text-align:left;padding:8px;border-left:4px solid var(--c)}.mt-crew img{width:74px;height:74px;border-radius:6px}.mt-crew b{font-size:16px}.mt-crew i{color:var(--c)}.mt-crew small{display:block;color:#c3d1ce;font-size:12px}.mt-crew u{text-decoration:none;color:#f3c072;font-size:13px}
.mt-items>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin-top:6px}.mt-items button{text-align:left}.mt-items button b,.mt-items button small{display:block}.mt-items small{color:#c3d1ce}.mt-go{justify-self:end;font-size:17px;padding:10px 30px!important}
.mt-fight{display:grid;grid-template:auto minmax(0,1fr) 236px/196px minmax(0,1fr) 190px}
.mt-top{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;padding:5px 12px;border-bottom:1px solid #2b5257}.mt-top>span{color:#b4c6c3}.mt-top>button:first-of-type{margin-left:auto}
.mt-tide{display:flex;gap:4px}.mt-tide span{display:grid;justify-items:center;line-height:1.2;padding:1px 9px;border-radius:5px;opacity:.75;font-size:13px}.mt-tide small{font-size:10.5px}.mt-tide .now{opacity:1;font-weight:700;outline:2px solid #fff}.mt-tide .t0{background:#6b5d43}.mt-tide .t1{background:#2b6f86}.mt-tide .t2{background:#174f8f}
.mt-order,.mt-info{padding:8px;overflow:auto}
.mt-ord{display:flex;gap:7px;align-items:center;padding:5px;margin-bottom:4px;border-radius:6px;background:#17363b;border-left:4px solid #c65b4c}.mt-ord.h{border-color:#4fb87f}.mt-ord.cur{background:#365a4f;box-shadow:0 0 0 2px #e8a33d}.mt-ord.past{opacity:.45}.mt-ord img{width:30px;height:30px;border-radius:50%}.mt-ord div{flex:1;line-height:1.3}.mt-ord b{font-size:13px;display:block}.mt-ord b i{color:#a4b9b6;font-weight:400;font-size:12px}.mt-ord span{font-size:12px;color:#c9d6d2;display:block}.mt-ord em{font:700 17px Batang,serif}.mt-ord.sm em{font-size:13px}
.mt-info{font-size:13px}.mt-info img{width:66px;height:66px;border-radius:6px}.mt-info>div:first-child{min-height:170px}.mt-log{border-top:1px solid #2b5257;padding-top:6px;font-size:12px;color:#a4b9b6}.mt-log p{margin-bottom:2px}
.mt-field{background:radial-gradient(circle at 50% 45%,#12343b,#081417);overflow:hidden}
.mt-svg{width:100%;height:100%;display:block}
.mt-dock{grid-column:1/-1;display:grid;grid-template-columns:128px minmax(0,1fr);border-top:1px solid #2b5257}
.mt-me{padding:8px;text-align:center;display:grid;justify-items:center;align-content:start;gap:2px;line-height:1.35}.mt-me img{width:74px;height:74px;border-radius:8px}.mt-me small{font-size:11.5px;color:#c3d1ce}
.mt-work{display:flex;flex-direction:column;padding:5px 10px 8px 0;min-height:0}.mt-hint{display:flex;gap:7px;align-items:center;min-height:38px;margin-bottom:4px}.mt-hint span{flex:1;font:700 16px Batang,serif}
.mt-hand{display:flex;gap:7px;overflow-x:auto;flex:1;min-height:0;padding:3px}
.mt-card{position:relative;flex:1 1 0;min-width:108px;max-width:176px;display:flex;flex-direction:column;overflow:hidden;background:#ece2cb;color:#33271a;border:2px solid var(--c);border-radius:7px;font-size:12px;line-height:1.28;cursor:pointer}.mt-card header{display:flex;align-items:center;background:var(--c);color:#1c1408;padding:2px 6px;min-height:29px}.mt-card header b{flex:1;font:700 13px/1.12 Batang,serif}.mt-card header em{font:700 17px/1 Batang,serif}.mt-card ul{list-style:none;margin:0;padding:0}.mt-card .lose{color:#a8321f;font-weight:700}
.mt .mt-card.on{background:#ece2cb;border-color:var(--c);box-shadow:0 0 0 3px #fff}.mt-card>strong{position:absolute;right:4px;bottom:4px;background:#1c1408;color:#fff;border-radius:4px;padding:0 7px}
.mt-half{position:relative;flex:1;padding:4px 7px;min-height:62px}.mt-half.mt-h-bot{background:#dfd2b4;border-top:2px dashed #b7a27a}.mt-half.off{opacity:.45}.mt-half[data-play]:hover{background:#fff3d0}
.mt-card.big{flex:0 0 250px;max-width:250px;font-size:13.5px;cursor:default}.big [data-play]{cursor:pointer}.mt .mt-basic{position:absolute;right:4px;bottom:4px;min-height:25px;padding:0 8px;background:#4d3c27;border-color:#4d3c27;color:#fff;font-size:12px}
.mt-bag{display:grid;gap:6px;align-content:start}.mt-bag button{text-align:left;line-height:1.3}.mt-bag b,.mt-bag small{display:block}
.mt.busy .mt-hand{opacity:.6;pointer-events:none}
.mt-ov{position:absolute;inset:0;z-index:3;background:#030b0dcc;display:grid;place-items:center;padding:14px}.mt-sheet{width:min(820px,100%);max-height:100%;overflow:auto;background:#17363b;border:1px solid #47777b;border-radius:10px;padding:18px 20px}.mt-sheet h2{margin-bottom:6px}.mt-sheet .mt-pri{margin-top:10px}.mt-row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.mt-sheet .mt-row .mt-pri{margin-top:0}
.mt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin:8px 0;padding:3px}.mt-grid .mt-card{max-width:none;min-height:172px}
.mt-load{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:10px 14px;background:#1f464c;border:1px solid #e8a33d;border-radius:8px}.mt-load span{flex:1}.mt-load b,.mt-load small{display:block}.mt-load small{color:#c3d1ce}
.mt-load~.mt-maps{grid-row:2/7}
.mt-hero{display:flex;gap:10px;padding:8px;background:#1f464c;border:1px solid #3a686d;border-left:4px solid var(--c);border-radius:6px}.mt-hero b{font-size:16px}.mt-hero i{color:var(--c)}.mt-hero small,.mt-hero u{display:block;text-decoration:none}.mt-hero small{color:#c3d1ce}.mt-hero u{color:#f3c072;font-size:13px}
.mt-one{grid-template-columns:170px}.mt-hint small{font-weight:400;opacity:.8}
.mt .lock{opacity:.55}.mt .lock img{filter:brightness(.2)}.mt-swap img{width:64px;height:64px;border-radius:6px}.mt-new{display:grid;grid-template-columns:64px 1fr;gap:10px;align-items:center;background:#1f464c;border:1px solid #e8a33d;border-radius:8px;padding:10px;margin:8px 0}.mt-new img{width:64px;height:64px;border-radius:6px}
.mt-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mt-acts .mt-go{margin-left:auto}.mt-stop{margin-top:14px;width:100%}
.mt-shop{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:8px 0}.mt-shop>div{display:flex;flex-direction:column;gap:3px;padding:8px 10px;background:#1f464c;border:1px solid #3a686d;border-radius:6px}.mt-shop small{flex:1;color:#c3d1ce}
.mt-card.out{opacity:.45}.mt-sheet .mt-stick{position:sticky;bottom:-18px;background:#17363b;padding:8px 0}
@media(max-width:900px){.mt-prep{display:block;padding:12px}.mt-prep>*{margin-bottom:12px}.mt-load{flex-wrap:wrap}.mt-maps>div{grid-template-columns:1fr 1fr}.mt-go{width:100%}
.mt-fight{grid-template:auto auto minmax(0,1fr) 206px/minmax(0,1fr)}.mt-top{padding:4px 8px;gap:3px 8px}.mt-top button{min-height:28px;padding:2px 8px;font-size:12px}.mt-info{display:none}.mt-field{overflow-x:auto}.mt-svg{width:auto;min-width:100%;aspect-ratio:var(--ratio)}.mt-order{display:flex;gap:5px;overflow-x:auto;padding:5px;order:0}.mt-ord{flex:none;max-width:190px;margin:0}.mt-dock{grid-template-columns:minmax(0,1fr)}.mt-me{display:none}.mt-work{padding:4px 8px 6px}.mt-hint span{font-size:14px}.mt-hint button{padding:3px 8px}.mt-card{flex:0 0 132px}.mt-card.big{flex:0 0 172px}}
.mt .fog{fill:#0a191c;stroke:#10272b}
.mt .stone{stroke:#091416;stroke-width:2}
.mt .shade.h2{fill:#ffe2a817}.mt .shade.h1{fill:#0a24295c}.mt .shade.h0{fill:#04151ca3}
.mt .water{fill:#1c7fa0;transition:fill-opacity .7s}.mt .water.d0{fill-opacity:0}.mt .water.d1{fill-opacity:.52}.mt .water.d2{fill:url(#mt-deep);fill-opacity:.94}
.mt .wave{fill:none;stroke:#b6ecff;stroke-width:1.8;transition:opacity .7s}.mt .wave.d0{opacity:0}.mt .wave.d1{opacity:.65}.mt .wave.d2{opacity:.32}
.mt .soon{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:3 6;opacity:.65}
.mt .mk{stroke-width:3;pointer-events:none}.mt .mk.go{fill:#76e4b03b;stroke:#76e4b0}.mt .mk.warn{fill:#ff9a4a44;stroke:#ff9a4a}.mt .mk.foe{fill:#ff5d4d55;stroke:#ff7b6c}.mt .mk.ally{fill:#7cc7ff44;stroke:#7cc7ff}
.mt .path polyline{fill:none;stroke:#fff;stroke-width:4;stroke-dasharray:2 9;stroke-linecap:round}.mt .path circle{fill:#fff}
.mt .hits polygon{fill:transparent}.mt .hits polygon:hover{fill:#ffffff18}.mt .hits .can{cursor:pointer}
.mt .units,.mt .over,.mt .path{pointer-events:none}
.mt .unit text,.mt .over text,.mt .cn{text-anchor:middle;font-weight:700}
.mt .unit .hp{font-size:11px;fill:#fff;paint-order:stroke;stroke:#0008;stroke-width:2px}.mt .unit .num{font-size:12px;fill:#160f08}.mt .unit .sts{font-size:14px;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:3px}
.mt .cn{font-size:11px;fill:#3b2705}
.mt .unit.cur .ring{stroke:#fff;animation:mt-pulse 1.1s infinite alternate}@keyframes mt-pulse{to{stroke-width:7}}
.mt .unit.hidden .body{opacity:.5}.mt .unit.dead{opacity:0;transition:opacity .3s!important}.mt .unit.boss .body{transform:scale(1.2)}
.mt .shot{stroke:#ffe8a8;stroke-width:4;stroke-linecap:round}
.mt .fl{font-size:19px;fill:#fff;paint-order:stroke;stroke:#000;stroke-width:4px;animation:mt-up 1.1s forwards}.mt .fl.low{animation-name:mt-up2}.mt .fl.bad{fill:#ff8d7e;font-size:25px}.mt .fl.good{fill:#8df0bb}.mt .fl.gold,.mt .fl.mod{fill:#ffd97a}
@keyframes mt-up{to{transform:translateY(-34px);opacity:0}}@keyframes mt-up2{from{transform:translateY(24px)}to{transform:translateY(-4px);opacity:0}}
`;

const IMG = {
  keeper: 'data:image/webp;base64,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',
  diver: 'data:image/webp;base64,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',
  angler: 'data:image/webp;base64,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',
  salter: 'data:image/webp;base64,UklGRlQTAABXRUJQVlA4IEgTAACwSwCdASqWAJYAPpE8lUglo6InstfbgPASCUDfA2zwAXF63Zy/Ybr0NFAPst+mj+0bu/nXtOh3pyfTc44f7gTqKd8foH2qf03fT81tQV2/aBX4f4Hmx9sekTv7aBvlE/8nlL/bvUT6aykmP3NYIc/VfvjT19X8pCCPag5lRNQTReUdhmOlec0MVgkuTsV044rut/c7hvVlFR/5WHmswmpLC2gJS49/yDQ6xMFtfrr/N0I17huNasCzv7pKHnletnUiYxD6XQlLdJJ6pGLL+CXLyq3imGW0WKLasMTeZfTXZdIq4h5S6q66echwCXyRnN5xHvLfCoi1MfGErShJTVpuSe5aC+kc31Y/DVMXcjOcPmNUk8j/qgDqByO5dgezPl8HuvrOKVHc/6TMwO4WbVTrElZ4ydo74XCm8fRsYeM3i2VJ4I3RQGcpJYpAU6wo/te+/bvV6dNNtSsfZXghLjbeGyZI6XfiAxtkTDZTfLpIuN6cozWWuMrE/X0r3j5tWoRGZvdCgv3cy/aXXBnKBlULTN2/BeCyV/KZScXI81kGAo3dw9WiR52e/loa8lcW110sz3DnuaHbKdaHKwTWuv5dGPsmYU19lZmImmp/5CaRSz+YQvimC1NnY16XBkLwjEzgzpkLu9bgDcj3UwgF893r/8tY2mjkckH72j3j3Mzy+cJFXo23DOJiX5JETiJ2k9FFbW3l5AkuwbygTVC+rmxmlqPrkMdJOtjEm06iPXgvwMbybfKA39i1kobnkwHYAFnYB123DbDxjwVKIAH4D2Pqi4lqDz9p4NzoBZcmWX1Xm9RavDTVKAD++wmSv23DsdKYOpVLVYFdOANh1Ag6sqEzDOS4J97YPbnWMPehlIeJKKIZSMgHOWEWdOd5Uw9bswHrXzqQS4x0rf/GGmcCcMmk9IsFRFKihkIS5GG+sh9H/VML4HrkJTA9jgKuEj9Bous4VhicAFpva30ahMysl8FMbFBpkUndzr34wepfZ8UB20TX+gA9I5DZ/0yyMjBBc35mBV3QOrfhyYt0AZBIb9YDpJhnjrDnKI+pOa4V8hGYODO1uInWDSEJ6yzHb3k4WsnN2uRI+5YsjhZe3gCoqEyUFvquS13N4Xpa38LWwQ7ZEjA+zFIZgksxso4dPUyGd9RQn/nC2BtxQJsBNR/G6lu/g7gaI/ACWDAhbTvXH7hGXajgzXgyhxMGKPxuzuC+Cjv8755T/riZMZZBbO+eZ+4aXWk0GaUYombVOmPqLuyU0g8V9CdVX9U7G13UGrnbT6PIQRus4lmwW/P+taxiNWd7nVBYthAapEc0GJQyYssMhyJywOw3/HVYtgx2sYygwzytZd1JC8gJZkZkDTPQJh83+ARr8GbBD3Mujbt0RBdkTQuSwlXk96peXNV6czFffaM5oKkTwCYaryNahnael2pI3isjth4Qtmhw7NG3awD1eLEHkhbbB1pv2Fe/jeB/WOtHEnqq6J/MuY04eZCGconWUtPqtO3hndLaLnDEw2ycnfOt+3E9PGqA9ugrWwfFYQCGsZmiVLFioEv0Sc3SK/rmsEvag/JNCtvu7xBWzxDMLcKmghV9Fq1lIHVF/VaeaHVmEEI5nJgTUkiMj2YC/B+/AiNBN4gHBv4yNP29ah+CW2Q9KaybPk90lj+MRTIaRaeBILDjcpby7FHr/dgCibT+cXwHIgGV9GpWOVfGsEEEpgeFNeZTWSuFplgc40HTC641DXeRuomTfuvsWrILo6+Sc0qqNeYvWvN3G9qH1hrJ68Usap2O7iF45zILK9J9GDbAzppgNLY1mvNyUIDpGcVYL8ZbsfIJ0q13Sz7IbCBgucwOgS7v4axlq1DIJ5/IdjPVqHUmd1LgcrrnW3hbqNtcRn2JXMwzajqfxf/kDdXIb8EbGyUfYEOTVb9kWTVbd9oZZs6kwjd73X+DFTq714b81KWDaDB2MI1yPqoYUlpgXsU2s2g0s9VM7Xza0q7pHsbXdQXzemLIHTUvvKVAr/njXNh1BP3pM+HA9E1rcQAO10kycs7yRm804sxOYHOOxLIrFxMMm7FSbeiD1kEMwAQISAuaGGKtxN0RZBGeDmXaBPFt7/1V/vd+4D+ptDwZn5kowqBvY9cA6WjmvsV5N1KO43heDxkKuWS61yypdWkKQkQ74/s3KtGPjTg3V1qN4mDCfkKjWQQ5sRvui3ldr3tGqduxtfFVp/73lg2Ittx1aO/OL8mLyhmwSc1jJNrk2Vc6GjIzsVZM0oG0LbmCA3kvsMymuHWHYz1n3N9IX9k77YMx8VL8ObElyDE8boBfERtYrb9Vln28dS/v979EF1nSzRCDx+dHfJlqeTzjM+6fSgNV+OKDbwf9mJcSREKJasVllLj4wAuNUmjQm203Z/tTkP5bjXYUbOyRj7N1eep4mknQATs6egX8uyRcrhsmn2Zoowumf27fLvqO1KXGEFHdinyNJQWDxtBqhwWo7Y9963t2fkhopk09A31mzl9CJr8FOlhzUKHy4KGfgFMnV6K3YIfG+toVAkWGO0sxmOteVJZMitrJLlShd+pCM54Rlk7TyJZBnKGQevgdOCTJt+Vrrlo40SlDlTPoATZ7zzJBGIbLQPa+e6n3sHe1RsyGdS46dqElq7g0scmCSG4Sv2FdrbAiI4v0tZBRNJNwUcue9HvLp56lgvOdg2hLQp85nkPWdy8SvmbJrIJrAYylC8sCZX86gapWRrpX56kIffAWN7yDB/vZqJ9QrEPgWT9oJNPOjBAFSiKmsOsYMAJQLkdHUgaXbeZsPnZR3Ri3R+tCoN5quEQuTSQvFEBGzPZ/ikDEThBzMfmVagCofCwaBc6xmhF8WN2V52s5jAObOoo086TM8lUjKuNHY8I8UQ52TDfXIyKYOLHyKcZj5MU4HOVOSrBRIID4JcuISR3NXRK/kpFrO7OybNc82wFdi31zqtj2pOQOBCsjVvNgc0NkkXOor5DjRngpQsM6vNVM+YauiJoHLUEPiWUekQRu5XlNWjrJI7en2T5nR0WtJ/A0BtQHjdypqqLEgFODo3zt9au25lwPx8oUGSvqbNZdRSL8wqW4XafkjklucGP3Mzr8NjS8bdsd4Tu4rxF/b0FPpqTrpqilfIhPEwEAY9kSKU2qe5PTC1C28r0KZYsnC5KLNgXfOrxmg+VioRHbtc0Jrhif8vMIl8vS5QwiBEPHz531KF2fKw7yIiCz9o9HcDy3bcEXNTvAWd/5aRwS1FQdKQpUO8/WRLpr6dqtrJK87TS0NajycOFGo5PYLi1Sz6TRQFlgM++dfoT/PmYszf6umc1DSe2kh1Ok0pRHQJA1kVCQ+gE7w+QPlqO+3SDhaSgBUaEeNqwNP41wVLQsR/jBKMb0uPaQiZ2YnNg24kItKGVS9caOAqUlj+3LCHHm91GTS4jY3m6wMGq5scaHdCemtsLV/YLRb74BeKa7VOdrURds3Vr8Nmf/3x+a2kz61OU0UfTw0F6mKGXZxYpgegw/Yj3ADgBaMxU6zGkwgNKnRzkhMZ63NVj9gruoBgv25mBc6s5LnKeM8DBmGmV3YDQjOXGzf+pDGhDN5cYSp/UgPboUiAjiWmOM3iPyHc/hBHrzQXAWXdg6C2xRjUM/g/n24cyQycXu85S4qG+NoEpchHeyTzvo4vGU8Bt2Am8tYIahXEq9aSP7YO3chGCHNkE3uGXnzE4w8HCDBiSAiRWCkc3gJA8kV4tdfzExvJoJZeX5X3qOTW+gvijQGlJZfAzs15nq/WxgMMIQNw5dQdZGOBLlB8ZLH7u4Kpw+qnMNOhQMyq/FrdIAuP9b2SnEp945J8ifrG/OD7uU86IopEoEb7Q0XgedRWNnF8RcQ3t8L612VEXXqX7vakyFCLG3eS2NkJ/ArlQY63ieBDzpQ+MB3XlzlNQFxWkuU5LV4es+ZndWX+xenwjpzUjauJtE+o6GwtYL33sEn586n4rOL32MUtBHV1703KsHD7e68iGeYC+++I8JYl60H4njwkpgYjbEGyXEmeIl1E5VHfdPm26bO48JRABIoHWmYtICeeMLBT/7CGQ30dqQxU+Uq9B7AKs3SECfHovbB+mSqc0MEF2zKRNGZOiaz+QYKRQirMoUb6F6/xAIW/PipHE0TjM1UKHojRSryy1dwotK2lbw3rcPeWMJ0twbusCOXhvfaKkCQ/JNR0K8XvsIf3e9vNWZhmC9PQjAQCr4yCTMafAe8K/6JRm2znoWpsQncASgqsxAFcwggWrZmDeN5+PQfrcS8DpBKFNWy5k0OBAr0LEO7Bg263la6F0gntdEd2IVUijdNK6mP715NtlJHCGeCATfCkM/FDo8kt2jbN8t/YuA860jCdkoagjADz+Cqt+rADwTjSxbPP2Bov/eorI3v0hrzHjwftlc7ydmyixT3SG6FN4hUUhAbNNlKeNaMTwFOZMBt9uJfMWM58j/GTkUAgxNC8WG7vdLrrUMVlMr5IG5GhJRQSchrPrRPdQma6x3xf4dvrfTpSiwGfVlb/4+YdOEkdX+q9yzPWXBZ4qQlIFEbqC0+g93FwCv8SvOqrNHkfga3uJ+De6d5PAarBViI7OjdfmAJYMTkOHm1YROCovm4z7gC+A6y/ztj2fPzlnNMwkMQYriKhge4VaGYBao2CUPhkM2t/d1a2CnewTOTi8RDso5aWWz8D10PSrhAo4Mq/4iCfsstbDptWr18SC91uqvEfNyiIDSr61pnXNz81SMw+j2k7QNPUMwA+sn5kip6UGILn+JzN9FE2Zc202E6rl07z9n5hu8oTkyvLORy9Pv+1pl0p10mRtATCUfz8aGyNUpoQ9Ypa1n6DqZp3Yp1u8ePveVoyGXhAgocKEGESR5LLcQ8X8A4sqHR8upcJRA45ljZB1pjx1soS59X+NSUiIM4h96KOxr4/SoiaemJ6LQPY9Rq374rilpsHTrf3ikLboo5FG6LV0v9KYmuho7HnE4pxh3i0eG7nFalo9mv2zi8tge5avxzsD2yA7cjrEd2iGvyrbM5Dl2DziPitYnkX3ErBmftYmebjgaNKqb94M/1qDE24xipaxXB7viQdN7o6zjKvn6v3FgfUSeATC+plV6Nn80+/HZyV/VxbeJC79G74LmMPJZzZQlDd+YKcKTPuU0etvbSXFMQ5dIXKYynzalGyEzRbUP6Ytzv2n2Qc/PN08AL34Y+2XLF0rNxvPVTg32zety31VbkDSCtN4V/dIBTzDr+u/z+i+E+UtTxJJ2c6u+8QaBEdt1XWZKry+Y+m+1pRUA7Zb+LNEzLmwfHd72+flxsZEXTQSW97x/QeALUnGZqxulGFowB0VFOYodD7WYTJ6Nt9E4119s6dKCS94lEeNTKmEPMV9GQLLtVuIj+Pi2AijhUDcO+P3XEodKlDoxd+z7RYpSlzPQJaCjRQBvYxJlJlU5ONFdJhjxh/1ZTHJ4LhqiDlxxwWFBmzsr1K5ryIu56kkfAjC5JOlvC+eUcMvi7f7vmqQr8C9Zt0tK7tqhVVphFg5MH96JizSOQbOI/h8IqbGsDjcvJLqVr1Pjo5pvoqeafuWfKX3tcfsZeuu3erXqtfDi+SN9rZDcNxyaIrs5YR22VsiDy/npJkzwdelDpdccyGtXi2wnro/jK5/vjtRQiD/ufY50Qn1k9p31VZxV/i8mERt1vva/byc3JQLPaMFtUXVxvPUNjcW4q8ECA8wRDGU9ODn1jLjWJ63jfaQjrxjJSY4hxj23mDJJYpQmK6ZuFXgc2Jqefh6YKm1tOjNSG17wkXtIKculJf2RlIbjRCciLIAiGs7fx+qn7aFjUFYDiRgGXmcu+DcjpfT+7o4jnr1xSHHfuW3LEVn8juv2BQvw2kEBa/bPrrydtDZxZ1QIwL+/KejYKsIB6ii3lFi2x97gQIErkLoEeUQOXyEcE8D5lFS5bG9Va4BLmVtcoL7NtZW53CTKod5xpuuMPWJ14Edma/X6wp9oTaR/IJvyL95okhpgS3nghLBPxaZwkLVc0vBAe1WGvmhUrkfITr024b1ks8YeNDGCMwnnrzdLcv7letr4jhCtsnbD6WwRv+YwjZDMoGBu2HcSrxUz8Argw3mn3RXzp7NEhvQriRkLFG2bimM+NmYzMGdo/QBQ1wg7KxX665JeaQJ0XVbhxoPtkeMowmqs4s5v1YkqYc+k08pqCyQfRaDmFmUe+BVDQpvDIslGuv9R7MKtAYt86Z9QomBMeb/EX4sC+HRbIYyNKGO17sex0OCWIziRsEZ49Ya/bl8aX9mG0n3FPmZ1H8eIAxDb2SEV3tDYjFuocwga6xnnd6kuV35QsMOgxAPLy/UXFXOIh9HGhAKLsVqctcc8JSYujL2/sazbhIlJke0CXR5J7an6wcWIfNF7NRyxisKgHqWTpfGWrwoAXzs1UOLETW3by0OR8xAncTl8BpDKBifuAB2vp/535C1eHFw6OWT576EDbA2CHyurhIQkgUdhzn/jDjwCDVthzDObg2HicGNX2Ejcl044ux94dJbPpmVkRgAabklOUkaLgvyBJ3jYQyEeV0kEPt9soNQ1tKtO6mO/F2rCKYhuvFsNdJY7LLa5OIsmkL6yAAAA',
  smug: 'data:image/webp;base64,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',
  ringer: 'data:image/webp;base64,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',
  tamer: 'data:image/webp;base64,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',
  seer: 'data:image/webp;base64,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',
  pet: 'data:image/webp;base64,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',
  crab: 'data:image/webp;base64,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',
  eel: 'data:image/webp;base64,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',
  rat: 'data:image/webp;base64,UklGRpQRAABXRUJQVlA4IIgRAACwRwCdASqWAJYAPpE+l0glo6IhsPb8QLASCU2RSz7hvWe4M2zkJ20vTJuHuej85vfa96FnzvROG/cN2WP7/vt4ATue0OwL8Jf4fXB6AHlF99r9vRYBjLUcI8HJX3ktb+ga//xo2wS+iPVN2U+U4u04P8jLk14NSY2w9YxwIXL/SCulU12xqW48S/UmCdK04JZiNDnNMnfxEt6mktsJTPrP8GBR8olWHjUkmXiWuIZdXvD5FdO5PyM6eiySp3jA0ZZOJXIcxlmCPI2s7WbofE6Lqy7/oF2ItT4HTNG8uTzfpIt8gcMAIwf+Hr79qX/qaoTl0zXj+c5s73Hs/44d61dnW9I/g7S28NrMKgZyTjvLYntqfsE1MrvFKe5XvSo+dXp8FSg3aQ/jgAiMi2k6dLoOfwSFnJe4oIjYiwjsGUcSu29gx5+ZbdlQwPX30ttE0Xskl11GjqoS4P43kAQKoC8llSMDYbBSjJrMToDHXS346Om15ruHvUsF9pDcHbKi2XCHzWE05UlSnuLBUdLeVW6qCR2EgN1wWwphLoKaFGdYXweL1zzX32IdrUAajdc1yzjd+bhmjfywXADV91tzaTXwn8dhLbYpm7K9if/bM3qbURM3OUBypTjfj2fgxznv15+O2Cm1M1wZuNhSOcWtfGIhVGJEhrONJUFatiirodjRfxqyCY/rPt+fPmAyVy3guPBlMPJPVGzy0/UsJ9+BSY1PkrNM7XWL5EePbUns4St+VsGS/tVS+wauw+nYC9V+gtj6u0dU1JgA/vnDA4YaKGaj0T8H+9mHslOgocQxIT4EhiIQWJSwJ8FQaPShbZ8/RwXEb/Aku7QKsishT78UTPd1t6NLnJq8A026cmCLU+4sf2zT2105M39/nj50uYAKKo4ujvU35ilwCEvXga7GEB2aPeRznsAlbLnCVWPDesSFCgxmRUKOwbgw68WbR8YVfxWYUz5tm7oRRH0fofSplcR1E0wrlFN8/WhY4yLudp4lEa3HZNi0zW5RvJHEPcxUHDE8Jwg8+HdpeyKRNJJUlvzb7MvHx9j9apa1z2vk898qtHXpscoRycyJUVNfOLJjleihQv4qoqhqQCNB/F+piC8qVRjPBhgN2MShXSJpndsYdlBRl4CTI0dzzWN2mgXq2VVvCmNUXnJdanCdJUjWj2MuXSc/SGMvzQQFUrXmQs0U0ydl8s5iRZLYUJhg2OQt+WgsBuMVv0pFeVOPdF75pbRlfWW4BrmefprEuwMIYRELNiXhytuXZckrtaVwkUUougZOgiZXGRga7IiwZwMwXaxjW+SiV9vL26H6hh06CaGxI3f5q86qR3iDZBi4rt5a4eMakzBhxxf2wI5aGDEHvxy9Q+3yw2k7sUEaP6w8oLwuC95/G25f32vCeId1058VCIwn9J8njbXnxYs3pEbkDhcs3QvQn9Gh2HCJ4fqXgTAKwuO7AWQ9tS9ChZFJ0Nnm8nifTpGoEjoGj/PRhinNgkEt+nttZdvmiFrOAvkNp7ScmERMiWf1oFqtWJLy6zAId8bKc08ej9tjcPD58MevWa8297vXMcMK5HF3SaeaDdJMjmz1O4A7bqNbbaseWB4t9NmjkFfcBxCnGz1qtoPg26FEMjLmPS/3bjj0qaUl+SV7L/EefBoi8P3wl8j7a7wQhTAvYm4YNftpDWGr7Wsj66gxxRoFME9xgPQCR0xeB4540mUzn53hw6jTFh7Yyw+xGvfh7Wt6dkpM4ZEerF9DZOkQCTXJ48nPK+fWIXkQcMFVvqFk9xQb/fUgE/lUgXZ3gbf65an5hy3R7Beo7DzhtBn3oRlsDNAZGntqlkrDbkqENISDNxL22XJ7xoS6E0GnEemK9DfGfnOy7o1V8ZoIS60hbuSfAZpNABVOnC74suLn6lnVio7gQUHevXeUu883B6hcCie5D32qGmyNsTQxs9peiScs3Ed/Rhok/VR+LwmYZQfpE7zJomnEf+ALNEkKCZ8neT71/iiEXt0Lp25ktIqpSsCe6A3JkbK9fEkh06YJ0fbToUK0EzUDKJ0uR9nXW7hBC6JqWaAoNhxqXi8eA+3bDNiD4eG+nA4hA6UomVv8Beusk0vMxVeeomHETcsbsaixkYOVz5bNuA28Ot8oij28HX3HfycV/s1F/nxf0pJL7gTxOV5fvIor7PjpKS4M1YQFKuIf5kAmN+lrbFGRLGk9pHeNQ2yeo5+AydmSGG08tbzoQsQx7Y0XdmymwcpfR0241jbK1IaUk6IfiuSiTU0JIYdoZNXB1seVd3ZlQGsnZLuwY4clufo7jRPLV14as8fEA6RyEvJGfCbR0HYEjATnJgqelXzo6eQ1fLvKBA+4ZbLHAbmptIY4vHKrOMSn3E7VHjYRGVXFjmM7QqS3OMbNlkn5Kon/WYGQ/hP6EIPk+1Q2aVJ1f3Dios5NcejLlFZE91FZoyT3CNakC4vtfEsaOeu042kgwGs4YTRfUo9XHCDkjBpTHQQzNUmypw8xKVvKjVVwnajIadRCNc+KqxbA0ImAlV3yqSJbava7unF+KuaaDwc/4ChP5789eSkgkEAheiIt6c1Xq3GFvZC6tJXLVMciRZ56F6EOxYVpYbIP8fZalbuhGu5LzXRbGzkeNrWblRp4KtB8ruG1wX2BmnP1MH7gTF6uvjx0yS9QzW/nv0VAqTIJIiKsR4QYfcfMFUSLsyRqflw36uQEplED0NCOxJFcw/UOtN5GX/Iy3WqdzadrPF+eGdElqHbNCC7Q6wyKIgaCalkIuQPUyKwkEuA3IsetFOC3U/eYBqD17oRlelHTTVCrVZ9LHokjdLTaY7uJn1SGCAZpl7s2AJOsNc+yfP7HzVvKzNkxu1cJ93D2xxc4AxXD1t9XgxG6+4pJsUddXe33fwGU4WUwYsG39zS022XNYksZd/sUjQ10iMbWq6JwbDYBdyvXdPgGlxyZP29VtWcUATZAKV4ukh4qIOXvwTnUltDA5HF1SFfX+jhR2sGPGxqA1eMs6gkuReBaidziXNj42PPliavdVVOBD+2ESMy+WXLp8X+sNjbjdzWJzN2zPtgAAFrRU05k+vwNQ+tNkJo6D0REtG6DbzQM/c/KSOaA6MYsEUhbTIf3x6VbK3xPvZ+opVWh2dFNaU5tpNgcHDh68bqJidxXWESO9PxMmg0eQKGBjSNFh6mHXU9u7IckH9vy8ORU/IAqOp7OqO4kay3DenFg7pYRPVzvDGsc+2XRafhdwbugaHMEMpq0Ank7C+SWdAki3F5ZCRWgp0f8ygNeV28Q70CiA9kupCp9fOfy4Jjt+SkQekU7pCcVPEMop0ygM4MaQ+LeNphfNky19Q8ACkWsfjpx44oM4wsciZq1zqOifqh9OA+zTh7Bc1WeroEMPHN1PCbzEy4RpJ9yJtifXwdXKFjW0UCySHrFFkope/BGe6fva4QYce7JBh0cZgBvVz0+1syrPwf+R7NRqzITg5RXEhzpBtg7q85q45LQyMJE/gFVDLICYbEiRxRWU/k920ZVEb7IWwUujx1BW2gAh5dYatYCor2sIYWXGUdPbn329Px2JA+yMbtdRRXUwiTZuHVFGbhxeVqq6+rjyec/qGZ0xaYNFSFzm06+6WKQfH2MpmTIABKEqBtFb8EHHn/VaSRScOUhq97kCp5Eaez70zhdni4LzHopm+SJv/dVoj1QnXBpJMhS4M7zPvpgokvfWavnCSUmMU+IQqqjK4Y1TzKj0HE/HXxdTCkAbAuND8XgKL0diFpBbUmtudco0yaFM9P/LZUnDJA/AiI6phr95Etwh6bYJkqXkpYlhVsk/PzAlxOwzTEbcMfQO8mQQHJSAuM3IlDP7DyaXlah4WmmwdGyJ+7zL+iXzkSjDe2Cw7Eg38syiPAZ82G8pZZ8WTNZMzaVsZ94W8Nvs+LEIdZsPhG+Aoxlyzaj8QzQVxHLBunt+S+kQj6MzVuzaDpA71ktWAML6Ed+4WKP1um2tLAe+BxnpwsFMYuVGe89y6WuQI3/mQyoGTrKwU9LySIa5LtznGeFJcigGc35bzqBXMin/bfnbRuSZM/Xh2ZDN7DJbAtwjvsMPcyOUv83RMZNhOS67MEBkwL0Fu+FEteLhz+m1xe6you+fUr4HHACFcJAg7PW7Uqj4B6jD06Xqm0mVZfYAhSMipcgPiU9ZtWy5ThO5O87d+3BzQSrwe+8fpE5y2ZjfiZBpdRjSBr8/sfd59WucVwJeK9KSDY9/H3lbDz93qdtDKszn3GX04p2Q2Bw3AqnbbUVX5pCQmQVkNrE7XxSjjQYlXf2C91K5VetuuUIY7ZWyxEzJ/A1x14ZZSFjjMz3AS1U2K2Px/3i1cGUkp5yMCgg3Qz6uXasUxmegblnMgkw6ta3VBkUbfENyZrhRRq5JcNLjTuoXfV4f9a7bDkXo26dCRzQD/pbuebJcKyovy8v0oxfL+wobRMRodA25jwJnPuEo3ltpSHAWPHD/bOuRVt3XW5DTg8sqICm1n+9pfK3VegHKHhHk0JZh9Dod19Vx+cxqNRZHkKmml7lX2i8mSx/tdAvJ1//ZWfA6ZrH/5fyTIfuJ4G+K9Hi0Z82ufGBHNvdg6tyar1U/JoUpT6tW1lRemFSw5kx31friHusHSNrHlN/1c2f0/kIkTiVcjPC6CxXrpaErMNTevgllfkCY/gth59b4knGJPwybycwdg3NwGuzo/hey2Ucy4bUYGgCSaOLdFYrMJZvCmBOEsTEhrmsUpzXZuQ6lJ7iIFZ/6/2Si1OWQld4aQlQEIOx8syBDOzdXndMxZ6xotm0QDMzCMyAtBohr56IZbeBsZOb9/1ApQC2ppRwSAhBo/OTgJ9Rp4Bwx9R5oJzWjSbLTiMF77TDRaMma+KLNu44eTPHTlN+6i5QJqlaKKNzXkqmyNIdwcCmNhElnVB3X4VHk5tqX7xm13ZXX4rM3eIDHMF8t25eSlwFQ2C4u/ino7LBhxx1bKWO9qKCTALXmGYz2RR2dx1knvPu/HVjGdhau+StbbiJ027vjLqWC1myHfat2N63O9XEjVcfbLC+174PKm3Arl0X8Rxi1P0WaOORrmFIqpDjB0T1PCMueV/ozIIwSsqLN1RSOjHxjm/0JmFg5kQHtgyYp6LwaH3jkKWIfvO1MEls9PvuQ7l2hdaUzLT75UPVwnuPsp1C0kVr+cYEETO6zOSChB7sSJF2yQsDxIf/ofG3hQYCkr7HgmivWSJdrD7lJMjWi4lt5HWTK/bEqN1UuNrjruB25sUABsFl8codXkKPFycdJIMBbz7j5xWavpcxfZBBFmS78jwAyIiL9d23ntMcs8vtj/OwltWteMpdDbTQCuKDraXWTEnubQ7Ay1a8LIQG6xw5X+3B6EkyDGzI/oUocMp58JAVwJh6cDHO4Htu/uTF6B0wDOw4llB6l8CWOuo2b+xCjqGGzF0YrI8HdWEJ/nFVRXw6BJqmskQpXISkE3OEZ6QEnVH9I234XjU7IGoEWAuLJ3QUql2jeAk2xY5CjeFwgm2f5+lNvCmn/C8i1C+8Bg5LPVj1YcKR0sTuCXIr4+YkFQHZlIhge7f7RcvHytPFf5/lDIF9e4G+XfKUzE7xgqwH8WxOm3PP0bNO8DuS8RddzF8yccAJB+niI/EAOxWmANE9OGeXDoGpi8WFh3Ky/EaMqwuGP177eZqKesBldvB5AOCxzfNXRcgNDt+dd8zEEn3ok4AA0Q2ys0reQmPLemSNoUK1N/Royst4kXVrq8MN18SHE8DpyrkUtfvgm76v5AAxaadTjLQhf6RRTwuZSClKzaj22YcrPVMUD9Xwn+fMbM32nuKQVMdw7kkVmXjgE7NgaJcBw8WzBHCQaX+MGGiKISLYYDhETOBmsxtgkVux3btviUyBWDlcq3Up4C0ZR0blbX/1Lx3c/TXAircTRSYuei4Byzz7pC5mfa828Gb14SVDmtyEYjwmRPZRpl6lsjObgct8gIj47QKgG62Af/wmflpNgGxNF0JcAAA=',
  snail: 'data:image/webp;base64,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',
  sailor: 'data:image/webp;base64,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',
  gull: 'data:image/webp;base64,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',
  lamp: 'data:image/webp;base64,UklGRsASAABXRUJQVlA4ILQSAACwSQCdASqWAJYAPpU+l0glo6Ihr7ksELASiWQAyB5PWz6m5y/XTquNxB7sn+kHb9+ZLzgPUB/l99t9Cvpev8JQNeo0U/xL1JrDnKtgEPP7RS/PwZ0xmgB5RHfU/bfUL6ZqZgxtmrsNSMtmvFHsYCKUaSFZR+F0dhzE7if7ws4JD35XqnuXbnq0wX9fGsjo92IRjjNGaAuScIjC0zQfsQ1id8KgyyEKMrTWGq9sR6BKUJtiZyltwPO2kF51cma/qCG2v8LxauWznQbT6bf3ZCatqKYDkdIpfS+DaIKx/XR+4WXs8PYptRqatKb8aZHaqcgnO+fn77+uBCpcR3BQSnFgQsnnxA2Zwu6f67ROpht0xkSmHYSNCm1HwgIDqCZ69cbU9wvebXh0ZGpxRanidEsWyunWsbNg81qtWOI/+hFfDhZALntV23yCEveAjlR0SqP7hE4Sti2aK9mmrgOsX/Jbp+UHggOTtUqKWWrepI7WXcUQjSa3ewL0GJp2QbKZlK49qWrkZW3oTl5xutq//hzY0LTp9BEcKn3zq+Y0ZzuZZVouwqwQvvQT59PfekkD+g69POgyEPeamJxmKLEv3ZCzakDAK5+06Fa9H0AXtHEeD87Y1msR4uBGkN4DUVhU3kw/ByOQ5uaijSXeDRsN4CoSnno0e31VgOp4Pa9TtcvRclVQlht82vOkN2ROoFgzah+o6f/FtREZco+ZmvPDZD/Q7PZMjRIfppAcsiXshHYJooPPEt0shuE54ZBed+b8x6ZSFdmFHosYmLxElhm7IGXqqT0UCvcAAP74BUWKIamHzd1D3ZwFEtwMV/4of89OdW9oQy01QGx/9fgV6mgOPbm/OKnp7ZN9zBwVtG0eaIbUk8zn7ytwG11CdZcTWg+Me+Tzt3cGJU8NQ7ms6/m2CI2ZYf+FTAX9sYoZ6vPdBYd6t0oI2Jr0e8kVWX4w+5w9NH8envOB44+6ff5gONx2IVpSXfHuc9QX53olorUWxm8XEF4e9WRpNCMe+j06qzRDZQCcFnrLl5VUBoxxTntchuNQFSlEVeH3GYKmRugfBbNaHYTLj0F51NPm8Y5FBc1CabptoZ0uxWuDjxwrnpHbhSET+Y9Da7UfjNsnxwcJ/0NrXrUDcY/riCvE0J2x/831C3nguSbdhV8IM7vStqlsBpS0ShfCZcP9xK9AUYdbNlfo0oBCsO96kFlEaOvsqBEIG36hw63PDZJ9dLMdltNtskt0bgzSP2bORX14FCGGgZgKFPipOkxGygAWR0rhhMwCfgZdsGdzQru1gwbYyz0fs07Kxd8ciS4kjpjRKnuBy6+Gj4qFRGo4VzHzjUwTRFYeayQiFrA1cwGkiWsepr5n4paJtCrkRkLoJt/w+aJIJrhYNfL6OWS1WwEZn21LVVl+Oc21B/cmFNKYZ5OU7Upc3l5+2E6BYChXVNLv97mq1QG77ARKZXR3QwaNi7FStbUPv2OnKL+4zVgFDtvjIHbjMtC5kmwwG3jiuJtw6JaaYHjzGv3DVPDhGXYAXgN/cTBHBPkkhyad8kaodKcq8FWlZBaWEQsEH9Lz8hxbhbx5bqc8S/rJa2PorSNaoFSOg0+OI5QZ8uc5YhBmuwO6YudLp86tk7MZFtSvLDnQlD5kuLEw8kCLgrZAmwmlJ5qBdhCutcnNfyDSrHshe9RnDov88DujEXNdIBOVDP4BMa4s6IIzghwodtW8mmxnJ7CbF73cAv5SbNFS+KR/VhzexOhJBFp4+sTl/rPu6VXWsMHwTvHURcUqgFBtha1NSzSDA1e4KzXni7ea/1GSDQmeL0sqT40NAQyY8PJ4UOicNPzBsC1ZTqX4A2kFd+yXYKL9zq9tEIhnOEtzbjW5xF4lEK+XT2boODK0nVRryckvgJ6Ej1Hqlq6UO5JGQjvwwU/SJ8vXa411EeECDOREa1S/aIHroKqYNKg0B/hrMwTEHQNcfg72M8b1eLAW3qb1A/BnvhQB0HSFiJSHbOrfQ1g1hAeut2MVQCSZtFfZ9sCMBnWnUkFZbjMaunWZRIW/zGgOIYLz/dK3t6khzRoGxYEfFgUf9yA1TNsPYbsemLfIQtPXoNdS1x/HDCgGwFatxc7s6WGJSxdcCOs3CikkQfu1cXyCWWFA5xXkadZ4O5CAfDUKZa31V7srENX5tP0T/FiuMtSwtVAaWrKehKWQvI72b7VGjI1bNKPCoHjfjxP8SjGIR/2gotfCtyLk/mrDmYdw1i+US7N0G0Dvxa+7WTirM1Mby+wsijxe10N/jbY932okm+Hs+nk1bjHv9dvyPu21u2e+fyA2kiL/Ey/+3O4Xc99XuBB5iyqjz0RCiLLIhCPcTnzbNoF5n3UW9iA7yNF19N3yalS4llqwOypGYNpdtWYWZ41rMxUmSoBLgyomnp+Q+ZDPMettPh9/eM4Bm0bwWCuXGle2f87PlYL9k920cKN79ewBSYomip/8eDxkYL4345D6tbsZwSFbQEvEDoriyihsPasB1U1yLcuAcm1nCfBUcF9Qc+0R68wk8w6brZk/djuswOyQ0+ykF4+I3IEeKJ0CbXVRihARvM2/guhI3FyBBfFhGsdyGj2yVg8kRh+ud06AWzx1PrYXr5xlazYU/8SpKVdbKbGoAberc1EGZ2vSFX9p4qdZ5Tvu9qqGxSUpN2uOH+DN3UNkU0Avi6Yc+OAIr7fxS2xVT3greeQhzXgDKaT7339vNWwBouLku/oF4KmopMgb+r+YmnT9ZuSDzw7od2UzXmYb8pms73vXUYQ8/F4FRidTKMLaPTCuXlfZA8DHGi5AwbFBxKo0dF65K1otFYavL16lr+Ew/NY4WszaMNd+ft2kw6LilkMy87ErByUliijcygn2hUIWpDwLKlU/5zGDljCFgSOF1FHM2ETnjmhkRbf5CdZ+qRIca6ZZ1FXqkpOfXhYBQOdAWrgdPtVURscLdNbolf2knN3LZ2LQiWMZSGSa/TPN0BUvq6mvwHurC8gKuq6Okpe1WqWZ4UF8f1Zmm2JtkdHnwIhGlLMA4Us9wnrOETG9afZcSh9A+PdSnKGyYM9Jvch7eDMoWI+ZlumhyamjcdassjgaXN1Yv9IJPxFIMB4OjCelMVSgROiDtL/pMookJxSc6J1Q5xhlvRxPsg4oB0O561NbRiDjSsMtn4TzYJnlwuuK8/KJlKKSxCVRYGAN5lmgKnWj92F4ApW1ygdUOhFfp7dyPRh8pSBcEG71wYy8WURjMEAc1MVXzCXUKC+MrjFJKpOVWUykT6dMMKy+TjfMuF34H9/3bHuuI4ufluB5lybKJEp4P6N+Ndy3Dv/Y9WUK2nRCA4hNVJeOX5AiJo+qhQ4qXLDgCxZhWwQyEUGzVLZOvk47WBaf/O5BnO1CwEvwX0y19TYtsjuGXexE2tpBn8CR7fvmHnlStBzvkwrvjlYL4+enAO138QM1q6EgmkBeuiY3Rzsn7AbFIoiWNad1kXs5qeoWFx/OaQFt+Yst09a9szReybZwWa4kxlpex++X+aPGo0kr2cv4fQtUbxjiQL1c/5k/mllAQ+J0PWN7c+S0LRyLgZeZMgDAuC6wRB4eJVijcrJEsn/Po6QJX4TsfK1dNyYi+xwvBjUeHvVgC/YAncu1KqqdPxpOvA79Eg/ZeEq/1tV5jbGp3IP36y9wj3GyCChnBRteWqwHIOjfo1hT1htS/zeHsTAC5h1yBj+AiV5YyEVu0s+0QltipatJ0jaEHzz2JvO2JWR9ai2A/a2zjLC0AQkC/WSFIVecXAIkO6ZEufFZ5F/b3BPhV6aHAvCGVSkdhwRSrDkK8DsvZD10MVNbU9v3BjUV4tOSfrEsddgqRuZFJuTFKpy9urFyzCmMdfa2y6sc6/Xr80uE+5qLljWG80G5LuAyoexpHXu+8iWcq+9SkFhVPMo0BKrWfWzSOPSrbL4k8+uY8QyYEM03ZJT54Jm9KZo1Ju2UbsK31nJXbW9gRd07RFadGjYfjk+hpkptufGhfQVa8/U4az6bMbLxP8ODO+XUnaPECJX7x2/pJQx2t0U4q5jdvhp0HB6dQGCVSFhMUbhob+H/twhSjjnnLX/gWClIPKOXkl0rN82TlmvKH/yQQ1GDtnuEqx2M7JVNbS564MPQve1gNYD0Sba/+bd5kCC02XY1Q6vN6z00xwHa6u0BK57guKO8ySCpjIZZXK9F0TkS98Mn2o6LHltNTnDVZADiXoMe2S2S2XH78B/9NW1lePkGsU6xM3YWy7jTCUiBJQ71+jP3dVjCswHwDOxgr0MVv++mRIoNqIX1xDpI71KpgsI7t8dmGFKivKT35x3Hb7u4vaqG46MdtkfZqBeRTUT6OFgrTMYDrmiQ8W7HL+ArCwOLkgENf3VdwmJkKdEY6eFv2wrlay9xI9fOnY3VxtkEYtW7fxS2rMT+cFP2zLi6LbRMs4nrDUc9poXnHJDVBdC5ryrPaulTYpzCI0YB2bLNC5+K3ZpqxXo0l8PM07stqPTE3yaGTvvq4L8fzcCIEEBD6CzUG4+o8d7GaaKjQT8yfc+v4/sq+mLTPWnr5TqyoCuTjqX1hV3qjhmCZE3IUmlBFDwCeey/e29aNYWHabCxVYnXc9Mg6NANVdw/bR/xBTmLzhxdOaYZ2QI8ifn6FtZuC5aqr1su3WDj8cPUesj5M1UWZy4n6Xmyh8s6F80XI+59NLJF1gpHC9FHqYs6WbMnRyOkPETor8T+g0yHFKlBlf0uPp2DoX3wewABb+W59isYQsS/oSUES66l6qePdx7RrTvuyOSCqVyeOL6dgveomPdCT+QRa0Nxog36XZgDVv7G0LVCOO5SmnS/vrKjOc5a3P4kDnKbYGQmLv8aJG6D40l9+EarGb37SgLWZfQdxilSl05H0Xow6UnplWd7kk09F8Cl+puboqy2Q7BzGPwEBokJ/24CCao2X0XkPpacIRIY7bKDhCJf4xFWh528xH8AsYmK7p5b2aoSUKzn78UxUc3lZtTzn+RvswGx1KUkWQYreUZrUBhpaHrtzzGMlxOf1b4E0RRwFlp7NmWqXL5DNINLoKZL2lFD78fvidROPbwst0THHMffCvujsN3rmbGUtEf45IMZSErDgvKB/GmpmXigCER0lpyrQCqnZSOfURw9AXmd0IVVICyvum1WumtWmCWd6K7Zj8ICFD+fr91tV5PVcjVSX5H+3o+7Anh7UYkuYdwRQHx6m29iDS6S/t8R27uGjiAPCLziX1HipTj5HB0Kfekb6f/QcYTHtigupLj8Gzt7/lD71FAHtGVVbIk915CSuLPbTmG06aHjPuI6r/4paDogLZ533mPICIbUMk/kb2w2qgUW7/qn98NDWEVoUQOqjO3PZPAfSfij/UW0b4Q39FkYlh6KabUJDZFE+t7DVrMRSjtB5kr/1HAi/gOeXennmy+jHLdLyYV+7P6jKiJ07tGwL2Qa2GbfY3BqbHwEsMdzW8v2Zc0Qe28Bu7GA3gd8/cJPk2jOPrp9OFWupJOocpd7Ls639NQG6q1ZKZgfDcKyen5phcMz8YQXRHD6X8ftPESm3RL097+ct4S9v7hXiYC9QxPDoUaBx2a6K2CjnB0VLBnKHmGCBRyLdjOTOJWHyL9Xt7skdE56BrGoNpOzs2Axk1Wzr4NWf85XjOCZnlRz+RPW5Tu0Xl+kD5yPZIp1HRR4gkqwAzmKpPEtvZmmvNenx0rDTRech1eW5eETvoTxxhvyt4a60HUrr6zDOnS0r550SOrFSMM5F3FclKPknpQJ4zodrnNa6ey7w3MDfSZGy5bx9ixd2GTZR86PiyDIyUYD0Tm8LdZ6CQsK1A0E0WYAImNNJcUDXBX6pwNYVr65HIcvvUBstJQNb66lbowrR63wnbxKjkO+9w5z1C4f+2e5WL0xwLcaHUjkrFegzdkknoHzYmBlc3X6f/On0a32YOwKSrfGMtwRpI1jmz14IXPjRlOI54KYdKsUmTmdcMqdGyuK0qq4b2WIKQLvj5tfTq9DjEwlbQLQb8z7rF8VP0gyNmp/qpQxtgercVRSvoByhrkr+wXfrGm3ETfsfoaE2FVM6OexnjWMaqkLV4CYRmEzVtyNXA0KwCHPgLcD5HyMA8rLyJvyyoR5L6ZrdSJk5vqy9E6rJMDF2J1e12sv1TsreIW6MgguH/zjYelIIDV6piO3oceE9K6tvYehw73Ks30aBHMUjONRkJw16lrGvYp5meu2S/s/p8SJQXUWCECQWNA+9qLNxVBTDOy/c0mxTW4jUfwYWOTiEEBRTVT8kH2DtUEWRJYkmOjAX16sdvCOrkCvLO17ouczPT4roCNTaqDkDXcnvfTrlA2gPVwr67Jojv3uI/1NuXNKDcBQCbmrPgGAjQ/FPp0tFDpwKBKahdy9JiBgVAC+97wAAAA=',
  priest: 'data:image/webp;base64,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',
  captain: 'data:image/webp;base64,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',
  abbot: 'data:image/webp;base64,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',
  conch: 'data:image/webp;base64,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',
  bell: 'data:image/webp;base64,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',
  stone: 'data:image/webp;base64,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',
};
