// 일곱 밤의 약속 (세븐데이즈 스타일): 죽음의 문턱에서 주어진 7일간의 시련을 메신저 대화와 선택지로 헤쳐 나가는
// 미스터리 어드벤처 게임이에요. (이름·이야기·그림 모두 새로 만들었어요)
//  - 최근 게임들(물때·눈치 데구리)의 구조를 참고해 단일 파일 안에 규칙·스토리·SVG 초상화·사진 카드·타임라인을 모두 담았어요.
//  - 사자의 나침반, 4명 동료의 호감도/생사 분기, 7일 타임라인 되돌아가기, 5가지 멀티 엔딩 수집을 지원해요.

const STORE_KEY = 'bg_seven_days_save_v1';

// ---------- 등장인물 ----------
const CHARS = {
  guide: { id: 'guide', name: '나루', role: '경계의 안내자', color: '#f5b942', desc: '7일간의 시련을 내린 검은 등불의 사신이에요.' },
  seoyun: { id: 'seoyun', name: '서윤', role: '차가운 전략가', color: '#60a5fa', desc: '감정보다 생존 확률을 믿지만, 믿음을 주면 끝까지 지켜 줘요.' },
  dojin: { id: 'dojin', name: '도진', role: '의리파 행동파', color: '#fb923c', desc: '동료를 먼저 챙기는 성격이에요. 위험한 일에 앞장서요.' },
  harin: { id: 'harin', name: '하린', role: '기억의 기록자', color: '#c084fc', desc: '이 세계의 규칙과 사라진 기록들을 조용히 파헤치고 있어요.' },
  taeo: { id: 'taeo', name: '태오', role: '위험한 승부사', color: '#f87171', desc: '살아남기 위해서라면 누구든 이용할 수 있다고 말해요.' },
};
const ALLIES = ['seoyun', 'dojin', 'harin', 'taeo'];

const ENDINGS = {
  dawn: {
    id: 'dawn', title: '새벽의 귀환', tag: '진 엔딩', win: true, bonus: 500, color: '#38bdf8',
    desc: '숨겨진 진실을 밝혀내고 살아남은 동료들과 함께 현실의 새벽으로 돌아왔어요.',
  },
  peace: {
    id: 'peace', title: '편히 잠드소서', tag: '구원 엔딩', win: true, bonus: 380, color: '#a78bfa',
    desc: '미련과 원한을 내려놓고 서로를 용서하며 고요한 안식에 들었어요.',
  },
  revenge: {
    id: 'revenge', title: '복수의 화신', tag: '어둠 엔딩', win: true, bonus: 320, color: '#f87171',
    desc: '차가운 선택 끝에 홀로 시련을 돌파했지만, 그 대가로 어둠의 그림자가 남았어요.',
  },
  heir: {
    id: 'heir', title: '안내자의 후계자', tag: '비밀 엔딩', win: true, bonus: 460, color: '#fbbf24',
    desc: '나루의 시험을 모두 꿰뚫어 보고, 경계의 등불을 이어받는 새로운 안내자가 되었어요.',
  },
  fog: {
    id: 'fog', title: '안개 속으로', tag: '실패 엔딩', win: false, bonus: 0, color: '#94a3b8',
    desc: '신뢰가 무너지고 나침반이 멈춰 서면서 7일째 밤을 넘기지 못했어요.',
  },
};

// ---------- 저장된 수집 기록 (엔딩·해금된 일차) ----------
function loadMeta() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        endings: Array.isArray(raw.endings) ? raw.endings : [],
        unlockedDay: Number.isInteger(raw.unlockedDay) ? raw.unlockedDay : 1,
        bestScore: Number.isFinite(raw.bestScore) ? raw.bestScore : 0,
      };
    }
  } catch {}
  return { endings: [], unlockedDay: 1, bestScore: 0 };
}
function saveMeta(meta) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(meta)); } catch {}
}

// ---------- 7일간 스토리 스크립트 ----------
// 각 일차(day 1~7)는 노드 목록으로 구성돼요. 선택지가 상태를 바꾸고 다음 노드로 분기해요.
function buildScript(playerName) {
  const me = playerName || '나';
  return {
    d1_start: {
      day: 1, title: '첫째 날 · 깨어진 시간',
      msgs: [
        { sys: 'DAY 1 — 낯선 안개 정거장' },
        { who: 'guide', text: `눈을 떴군, ${me}. 여긴 삶과 죽음 사이의 경계야.` },
        { who: 'guide', text: '네게 주어진 시간은 딱 7일. 일곱 번의 밤이 지나기 전에 과제를 마치면 현실로 돌아갈 수 있어.' },
        { photo: 'compass', cap: '📎 [첨부] 사자의 나침반 — 바늘이 아직 굳어 있다.' },
        { who: 'guide', text: '이 나침반을 챙겨. 누군가가 쓰러지거나 숨겨진 진실에 닿을 때만 바늘이 움직일 거야.' },
        { sys: '서윤, 도진, 하린, 태오 님이 단체 대화방에 들어왔어요.' },
        { who: 'dojin', text: '어, 저기… 다들 괜찮아요? 갑자기 스마트폰에 이 방이 떴는데!' },
        { who: 'seoyun', text: '진정해요. 방금 안내자가 말한 "과제"가 뭔지부터 확인해야 해요. 함부로 믿지 마요.' },
        { who: 'taeo', text: '하하, 재밌어졌네. 7일 안에 살아남는 게임이라는 거잖아? 먼저 움직이는 쪽이 유리하겠지.' },
        { who: 'harin', text: '잠깐만요… 다들 손에 똑같은 나침반이 들려 있나요? 제 건 살짝 떨리고 있어요.' },
      ],
      choices: [
        {
          label: '“다 같이 힘을 합쳐야 살아남을 수 있어요.”',
          effect: { trust: { dojin: 2, harin: 1, taeo: -1 }, flag: 'coop1' },
          next: 'd1_coop',
        },
        {
          label: '“서윤 씨 말이 맞아요. 먼저 규칙과 주변부터 조사하죠.”',
          effect: { trust: { seoyun: 2, harin: 1 }, clue: '정거장 시간표', compass: '북쪽 (단서)' },
          next: 'd1_invest',
        },
        {
          label: '“각자 살 길을 찾는 게 빠르지 않을까요?”',
          effect: { trust: { taeo: 2, dojin: -1, seoyun: -1 }, dark: 1 },
          next: 'd1_solo',
        },
      ],
    },
    d1_coop: {
      day: 1,
      msgs: [
        { who: 'dojin', text: '맞아요! 혼자는 무섭지만 같이 있으면 버틸 수 있어요. 제가 앞장설게요!' },
        { who: 'harin', text: '고마워요… 사실 플랫폼 끝에 찢어진 메모가 떨어져 있는 걸 봤어요.' },
        { who: 'seoyun', text: '착한 말만으론 못 버텨요. 그래도 일단 같은 방향인 건 알겠네요.' },
      ],
      next: 'd2_start',
    },
    d1_invest: {
      day: 1,
      msgs: [
        { who: 'seoyun', text: '냉정하게 판단하네요. 좋아요, 저랑 같이 정거장 시간표를 살펴봐요.' },
        { who: 'harin', text: '어! 시간표 뒤에 "7번째 종이 울리면 가짜가 드러난다"고 적혀 있어요!' },
        { sys: '🔍 진실 단서 [정거장 시간표]를 확보했어요! 나침반이 미세하게 떨려요.' },
      ],
      next: 'd2_start',
    },
    d1_solo: {
      day: 1,
      msgs: [
        { who: 'taeo', text: '오, 현실 감각이 있네? 마음에 들어. 나중에 나랑 따로 얘기 좀 하자고.' },
        { who: 'dojin', text: '에이… 그래도 위험할 땐 서로 도와야죠. 너무 차갑게 굴지 마요.' },
      ],
      next: 'd2_start',
    },

    // ---------- DAY 2 ----------
    d2_start: {
      day: 2, title: '둘째 날 · 잠긴 기록실',
      msgs: [
        { sys: 'DAY 2 — 안개 속 폐건물' },
        { who: 'guide', text: '둘째 날이야. 건물 3층 기록실에 첫 번째 열쇠가 숨겨져 있어.' },
        { who: 'guide', text: '하지만 문은 두 개. 하나는 안전한 길, 하나는 누군가의 기억을 갉아먹는 함정이야.' },
        { photo: 'station', cap: '📎 [첨부] 3층 복도 사진 — 왼쪽 문엔 붉은 낙서, 오른쪽 문엔 자물쇠가 걸려 있다.' },
        { who: 'seoyun', text: '오른쪽 자물쇠는 시간을 끌어요. 왼쪽 문으로 빠르게 치고 들어가죠.' },
        { who: 'harin', text: '아니요! 왼쪽 문 쪽에서 이상한 종소리가 들려요… 오른쪽 자물쇠에 적힌 숫자가 어제 시간표랑 비슷해요.' },
        { who: 'taeo', text: '난 왼쪽이 좋아 보여. 어차피 누군가 먼저 들어가 봐야 알잖아?' },
      ],
      choices: [
        {
          label: '하린의 말을 믿고 오른쪽 자물쇠를 함께 푼다',
          effect: { trust: { harin: 2, seoyun: 1 }, clue: '붉은 열쇠의 각인', compass: '북쪽 (진실)' },
          next: 'd2_right',
        },
        {
          label: '서윤과 함께 왼쪽 문으로 빠르게 진입한다',
          effect: { trust: { seoyun: 2, dojin: 1 }, flag: 'leftDoor' },
          next: 'd2_left',
        },
        {
          label: '태오에게 먼저 정찰해 보라고 떠민다',
          effect: { trust: { taeo: -2, harin: -1 }, dark: 1, compass: '붉은 바늘 (불안)' },
          next: 'd2_push',
        },
      ],
    },
    d2_right: {
      day: 2,
      msgs: [
        { who: 'harin', text: '풀렸어요!! 안에 열쇠랑… 오래된 명부가 있어요!' },
        { who: 'seoyun', text: '…내 판단이 틀렸네요. 하린 씨, 그리고 당신 덕에 살았어요.' },
        { sys: '🔍 진실 단서 [붉은 열쇠의 각인]을 확보했어요!' },
      ],
      next: 'd3_start',
    },
    d2_left: {
      day: 2,
      msgs: [
        { who: 'seoyun', text: '함정이었지만 도진 씨가 문을 붙잡아 줘서 빠져나왔어요. 다친 데 없죠?' },
        { who: 'dojin', text: '휴, 겨우 열쇠는 챙겼네요! 다음엔 하린 씨 말도 귀담아들어야겠어요.' },
      ],
      next: 'd3_start',
    },
    d2_push: {
      day: 2,
      msgs: [
        { who: 'taeo', text: '…너, 생각보다 독하네? 함정 걸려서 팔 다쳤잖아. 이거 기억해 둘게.' },
        { who: 'guide', text: '흥미롭군. 두려움이 커질수록 나침반은 더 붉게 물들어.' },
      ],
      next: 'd3_start',
    },

    // ---------- DAY 3 (첫 생사 분기!) ----------
    d3_start: {
      day: 3, title: '셋째 날 · 무너지는 다리',
      msgs: [
        { sys: 'DAY 3 — 검은 강 위의 현수교' },
        { who: 'dojin', text: '큰일 났어요!! 다리 중앙이 무너지면서 안개 괴물이 쫓아와요!' },
        { who: 'seoyun', text: '하린 씨가 발을 접질렸어요! 도진 씨가 막아 서고 있는데 둘 다 버티기 힘들어요!' },
        { who: 'taeo', text: `야 ${me}! 지금 건너편 문이 닫히고 있어! 내 손 잡고 먼저 넘어가자, 안 그러면 다 죽어!` },
        { who: 'guide', text: '선택의 시간이야. 한쪽을 잡으면 다른 한쪽은 놓치게 돼.' },
      ],
      choices: [
        {
          label: '뒤돌아가 도진과 함께 하린을 부축해 데려온다',
          effect: { trust: { dojin: 2, harin: 2, taeo: -1 }, flag: 'savedDay3' },
          next: 'd3_save',
        },
        {
          label: '서윤에게 문 버팀목을 맡기고 도진만 급히 끌어올린다',
          effect: { trust: { seoyun: 1, dojin: 1, harin: -2 }, kill: 'harin', compass: '붉은 바늘 (상실)' },
          next: 'd3_lose_harin',
        },
        {
          label: '태오의 손을 잡고 건너편으로 먼저 탈출한다',
          effect: { trust: { taeo: 2, dojin: -3, seoyun: -2 }, kill: 'dojin', dark: 2, compass: '붉은 바늘 (배신)' },
          next: 'd3_lose_dojin',
        },
      ],
    },
    d3_save: {
      day: 3,
      msgs: [
        { who: 'dojin', text: '으아악— 잡았어!! 진짜 돌아와 줄 줄 알았어요! 고마워요!' },
        { who: 'harin', text: '저 때문에 위험하셨잖아요… 절대 잊지 않을게요.' },
        { who: 'seoyun', text: '무모했지만… 다 같이 건넜네요. 대단해요.' },
      ],
      next: 'd4_start',
    },
    d3_lose_harin: {
      day: 3,
      msgs: [
        { who: 'harin', text: '괜찮아요… 제 노트는 꼭 챙겨 가세요… 진실은 시계탑에…' },
        { sys: '⚠️ 하린 님이 안개 너머로 사라졌어요. 사자의 나침반이 강하게 회전해요!' },
        { who: 'guide', text: '나침반이 깨어났군. 누군가의 희생이 길을 열어 줬어.' },
      ],
      next: 'd4_start',
    },
    d3_lose_dojin: {
      day: 3,
      msgs: [
        { who: 'dojin', text: '…하린 씨라도 먼저 보내야 해! 어서 가요!!' },
        { sys: '⚠️ 도진 님이 다리와 함께 사라졌어요. 사자의 나침반이 붉게 빛나요!' },
        { who: 'seoyun', text: '…당신, 방금 도진 씨를 버리고 도망친 거예요? 믿을 수가 없네요.' },
        { who: 'taeo', text: '잘했어. 살아남은 사람이 옳은 거야.' },
      ],
      next: 'd4_start',
    },

    // ---------- DAY 4 ----------
    d4_start: {
      day: 4, title: '넷째 날 · 개인 메시지',
      msgs: [
        { sys: 'DAY 4 — 폭우가 내리는 여관' },
        { who: 'guide', text: '어느덧 절반이 지났어. 오늘 밤엔 누군가가 네게 비밀을 속삭일 거야.' },
        { photo: 'note', cap: '📎 [첨부] 문틈으로 밀려 들어온 쪽지 — "안내자 나루는 사실 첫 번째 참가자였다."' },
        { who: 'seoyun', text: `[비밀 톡] ${me}, 방금 쪽지 봤어요? 나루가 우리와 같은 참가자였다면, 이 시련 자체에 숨겨진 탈출구가 있을지도 몰라요.` },
        { who: 'taeo', text: '[비밀 톡] 야, 나루가 나한테 따로 제안을 했어. 7일째까지 혼자 남으면 무조건 살려 준대. 우리 둘이 손잡을까?' },
      ],
      choices: [
        {
          label: '서윤과 단서를 공유하고 나루의 과거를 추궁한다',
          effect: { trust: { seoyun: 2, harin: 1 }, clue: '나루의 진짜 이름', guideQ: 1, compass: '황금 바늘 (진실)' },
          next: 'd4_truth',
        },
        {
          label: '나루에게 직접 “당신의 진짜 목적은 뭐죠?”라고 묻는다',
          effect: { guideQ: 2, clue: '등불의 계약', compass: '황금 바늘 (계승)' },
          next: 'd4_guide',
        },
        {
          label: '태오의 비밀 동맹 제안을 받아들인다',
          effect: { trust: { taeo: 2, seoyun: -2 }, dark: 2, flag: 'allyTaeo' },
          next: 'd4_taeo',
        },
      ],
    },
    d4_truth: {
      day: 4,
      msgs: [
        { who: 'seoyun', text: '이 기록을 봐요… 나루도 옛날에 동료를 잃고 혼자 남아 안내자가 된 거였어요.' },
        { who: 'guide', text: '…날카롭군. 쓸데없는 걸 들춰냈어.' },
        { sys: '🔍 진실 단서 [나루의 진짜 이름]을 확보했어요!' },
      ],
      next: 'd5_start',
    },
    d4_guide: {
      day: 4,
      msgs: [
        { who: 'guide', text: '후후… 감히 안내자에게 질문하는 참가자는 오랜만이군.' },
        { who: 'guide', text: '내 등불은 영원히 혼자 들 수 없어. 언젠가 누군가에게 넘겨줘야 하지.' },
        { sys: '🔍 진실 단서 [등불의 계약]을 확보했어요!' },
      ],
      next: 'd5_start',
    },
    d4_taeo: {
      day: 4,
      msgs: [
        { who: 'taeo', text: '좋아, 현명해. 내일 시계탑에서 내가 신호를 보내면 그대로 움직여.' },
        { who: 'guide', text: '욕망이 선명해졌군. 바늘이 흔들림 없이 붉은 쪽을 가리켜.' },
      ],
      next: 'd5_start',
    },

    // ---------- DAY 5 (두 번째 생사 분기!) ----------
    d5_start: {
      day: 5, title: '다섯째 날 · 붉은 달의 시계탑',
      msgs: [
        { sys: 'DAY 5 — 시계탑 정상' },
        { photo: 'tower', cap: '📎 [첨부] 붉은 달이 걸린 시계탑 — 거대한 시곗바늘이 11시 59분을 가리킨다.' },
        { who: 'taeo', text: '이제 본색을 드러낼 시간이네! 여기 봉인 장치를 깨면 나 혼자 나갈 열쇠가 나온대!' },
        { who: 'seoyun', text: '미쳤어요?! 그걸 깨면 시계탑이 무너져서 여기 있는 사람들이 다 갇힌다고요!' },
        { who: 'dojin', text: '태오 씨, 당장 멈춰요! 같이 나갈 방법이 분명히 있을 거예요!' },
      ],
      choices: [
        {
          label: '서윤·도진과 함께 태오를 설득해 봉인을 지켜 낸다',
          effect: { trust: { seoyun: 2, dojin: 2, harin: 1, taeo: -1 }, flag: 'stopTaeo' },
          next: 'd5_stop',
        },
        {
          label: '태오를 막으려다 위험해진 서윤을 구하고 태오를 놓친다',
          effect: { trust: { seoyun: 3, taeo: -3 }, kill: 'taeo', compass: '황금 바늘 (결의)' },
          next: 'd5_lose_taeo',
        },
        {
          label: '태오의 편에 서서 봉인 장치를 함께 부순다',
          effect: { trust: { taeo: 3, seoyun: -3, dojin: -2 }, kill: 'seoyun', dark: 2, compass: '붉은 바늘 (파멸)' },
          next: 'd5_break',
        },
      ],
    },
    d5_stop: {
      day: 5,
      msgs: [
        { who: 'taeo', text: '칫… 다들 왜 이렇게 바보같이 착한 거야? 알았어, 이번만 물러나 줄게.' },
        { who: 'seoyun', text: '고마워요. 덕분에 시계탑이 무너지지 않았어요.' },
      ],
      next: 'd6_start',
    },
    d5_lose_taeo: {
      day: 5,
      msgs: [
        { who: 'taeo', text: '으악— 발판이!! 결국 내가 먼저 떨어지는 건가… 재밌었어, 다들…' },
        { sys: '⚠️ 태오 님이 시계탑 아래 안개로 사라졌어요. 나침반이 서서히 마지막 문을 가리켜요.' },
        { who: 'seoyun', text: '날 구해 줘서 고마워요… 태오 씨 몫까지 꼭 돌아가요.' },
      ],
      next: 'd6_start',
    },
    d5_break: {
      day: 5,
      msgs: [
        { who: 'seoyun', text: '결국 그런 선택을 했군요… 후회하지 말아요…' },
        { sys: '⚠️ 서윤 님이 무너진 탑 속에 남았어요. 사자의 나침반이 검붉게 빛나요!' },
        { who: 'taeo', text: '하하! 드디어 열쇠를 손에 넣었어! 이제 마지막 문뿐이야.' },
      ],
      next: 'd6_start',
    },

    // ---------- DAY 6 ----------
    d6_start: {
      day: 6, title: '여섯째 날 · 진실의 밤',
      msgs: [
        { sys: 'DAY 6 — 폭풍 전야의 광장' },
        { who: 'guide', text: '내일이면 일곱 번째 밤이야. 이제 마지막 질문 하나를 던지지.' },
        { who: 'guide', text: '이곳에 온 진짜 이유를 기억해? 사실 너희는 사고 현장에서 서로를 구하려다 이곳에 떨어진 거야.' },
        { who: 'harin', text: '…기억났어요! 그날 밤, 우리가 끝까지 손을 놓지 않았기 때문에 이 방에 함께 묶인 거였어요!' },
        { who: 'guide', text: '내일 문이 열리면 단 하나의 결말만 남는다. 넌 무엇을 선택할 거지?' },
      ],
      choices: [
        {
          label: '“남은 모두가 함께 현실로 돌아갈 방법을 찾겠어요.”',
          effect: { trust: { seoyun: 1, dojin: 1, harin: 1 }, clue: '마지막 열쇠의 진실', flag: 'vowReturn' },
          next: 'd7_start',
        },
        {
          label: '“억지로 싸우기보다 모두의 마음이 편해지길 바라요.”',
          effect: { trust: { dojin: 2, harin: 2 }, flag: 'vowPeace' },
          next: 'd7_start',
        },
        {
          label: '“나루, 당신 대신 내가 이 등불을 들 수 있나요?”',
          effect: { guideQ: 2, flag: 'vowHeir' },
          next: 'd7_start',
        },
        {
          label: '“누가 어떻게 되든 나만 살아나가면 돼.”',
          effect: { dark: 2, trust: { taeo: 1, dojin: -2, seoyun: -2 }, flag: 'vowDark' },
          next: 'd7_start',
        },
      ],
    },

    // ---------- DAY 7 (최종 결말 분기) ----------
    d7_start: {
      day: 7, title: '일곱째 날 · 마지막 문',
      msgs: [
        { sys: 'DAY 7 — 새벽이 오기 직전, 경계의 문' },
        { photo: 'gate', cap: '📎 [첨부] 경계의 문 — 일곱 번째 종소리가 울려 퍼진다.' },
        { who: 'guide', text: '일곱 번의 밤이 끝났다. 사자의 나침반을 문에 대고, 네 마지막 대답을 들려줘.' },
      ],
      choices: [
        {
          label: '🧭 나침반과 진실의 단서로 숨겨진 출구를 연다',
          effect: { finalChoice: 'dawn' },
          next: 'END',
        },
        {
          label: '🕯️ 동료들의 손을 잡고 평온한 안식을 선택한다',
          effect: { finalChoice: 'peace' },
          next: 'END',
        },
        {
          label: '🔥 나루의 검은 등불을 넘겨받아 경계의 안내자가 된다',
          effect: { finalChoice: 'heir' },
          next: 'END',
        },
        {
          label: '⚔️ 모든 걸 뿌리치고 혼자서 문을 돌파한다',
          effect: { finalChoice: 'revenge' },
          next: 'END',
        },
      ],
    },
  };
}

// ---------- 엔딩 판정 ----------
function resolveEnding(st) {
  const aliveCount = ALLIES.filter((id) => st.alive[id]).length;
  const totalTrust = ALLIES.reduce((a, id) => a + (st.trust[id] || 0), 0);
  const fc = st.finalChoice;

  // 안내자의 후계자 (비밀 엔딩): 나루와의 대화/질문(guideQ >= 2) + 등불 선택
  if (fc === 'heir' && st.guideQ >= 2) return ENDINGS.heir;
  // 새벽의 귀환 (진 엔딩): 단서 2개 이상 + 생존자 3명 이상 + 신뢰 양호
  if (fc === 'dawn' && st.clues.length >= 2 && aliveCount >= 3 && totalTrust >= 2) return ENDINGS.dawn;
  // 복수의 화신 (어둠 엔딩): 어둠 수치 높거나 혼자 돌파 선택
  if (fc === 'revenge' && (st.dark >= 2 || aliveCount <= 2)) return ENDINGS.revenge;
  // 편히 잠드소서 (구원 엔딩): 안식 선택 + 신뢰가 너무 바닥이 아닐 때
  if (fc === 'peace' && totalTrust >= 0) return ENDINGS.peace;

  // 조건이 조금 부족할 때 보조 판정
  if (aliveCount >= 3 && totalTrust >= 3) return ENDINGS.peace;
  if (st.dark >= 3) return ENDINGS.revenge;
  return ENDINGS.fog;
}

function calcScore(st, ending, unlockedEndingsCount) {
  const aliveCount = ALLIES.filter((id) => st.alive[id]).length;
  const totalTrust = Math.max(0, ALLIES.reduce((a, id) => a + Math.max(0, st.trust[id] || 0), 0));
  return aliveCount * 120 + st.clues.length * 150 + totalTrust * 30 + ending.bonus + unlockedEndingsCount * 80;
}

function makeFreshState() {
  return {
    day: 1,
    nodeId: 'd1_start',
    trust: { seoyun: 0, dojin: 0, harin: 0, taeo: 0 },
    alive: { seoyun: true, dojin: true, harin: true, taeo: true },
    clues: [],
    flags: {},
    dark: 0,
    guideQ: 0,
    compass: '침묵 (멈춤)',
    finalChoice: '',
    log: [],          // 타임라인 기록 [{ day, title, choice }]
    snapshots: {},    // day -> 그 일차 시작 시점의 state 스냅샷 (타임라인 점프용!)
  };
}

const clone = (x) => JSON.parse(JSON.stringify(x));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 메인 게임 객체 ----------
export default {
  id: 'seven-days',
  name: '일곱 밤의 약속',
  desc: '죽음의 경계에서 주어진 7일간의 시련! 메신저 대화와 선택지로 동료의 운명과 5가지 결말을 결정하는 미스터리 어드벤처예요.',
  author: '탐험대',
  mode: '스토리 어드벤처',
  minutes: '5~10분',
  solo: false,
  rules: [
    '죽음의 문턱에서 안내자 나루가 내린 7일간의 시련을 메신저 대화로 진행해요.',
    '선택지에 따라 4명의 동료(서윤·도진·하린·태오)의 호감도와 생사가 실시간으로 달라져요.',
    '사자의 나침반과 진실 단서를 모으면 숨겨진 진 엔딩과 비밀 엔딩에 도달할 수 있어요.',
    '상단의 [타임라인] 버튼으로 지나온 날로 되돌아가 다른 선택지를 고르며 5가지 엔딩을 모두 수집해 보세요!',
  ],
  score: { label: '운명 점수', order: 'high', format: (v) => v + '점' },
  thumb() { return thumbSvg(); },

  start(ctx) {
    ctx.theme({
      '--bg': '#d7dce8',
      '--check': 'rgba(255,255,255,0.28)',
      '--card': '#ffffff',
      '--ink': '#1e2436',
      '--soft': '#64708c',
      '--shade': '#9aa5be',
      '--chip': '#fde68a',
      '--line': '#cbd5e1',
      '--accent': '#6366f1',
      '--on': '#e0e7ff',
    });

    const script = buildScript(ctx.player);
    let meta = loadMeta();
    let st = makeFreshState();
    let fast = false;
    let alive = true;
    let finished = false;
    let runSeq = 0;

    ctx.board.innerHTML = `<style>${CSS}</style>
      <div class="sd-app">
        <header class="sd-top">
          <div class="sd-day"><b data-day>DAY 1 / 7</b><span data-compass>🧭 침묵 (멈춤)</span></div>
          <div class="sd-tools">
            <button type="button" class="sd-tbtn" data-fast title="대화 속도">⚡ 보통</button>
            <button type="button" class="sd-tbtn" data-chars>👥 인물</button>
            <button type="button" class="sd-tbtn" data-time>🗺️ 타임라인</button>
          </div>
        </header>
        <div class="sd-chat" data-chat></div>
        <div class="sd-dock" data-dock></div>
        <div class="sd-ov" data-ov hidden></div>
      </div>`;

    const elDay = ctx.board.querySelector('[data-day]');
    const elCompass = ctx.board.querySelector('[data-compass]');
    const elChat = ctx.board.querySelector('[data-chat]');
    const elDock = ctx.board.querySelector('[data-dock]');
    const elOv = ctx.board.querySelector('[data-ov]');
    const btnFast = ctx.board.querySelector('[data-fast]');

    btnFast.onclick = () => {
      fast = !fast;
      btnFast.textContent = fast ? '⚡ 빠름' : '⚡ 보통';
      btnFast.classList.toggle('on', fast);
      ctx.sound('tap');
    };
    ctx.board.querySelector('[data-chars]').onclick = () => { ctx.sound('tap'); openChars(); };
    ctx.board.querySelector('[data-time]').onclick = () => { ctx.sound('tap'); openTimeline(); };

    function updateHud() {
      elDay.textContent = `DAY ${st.day} / 7`;
      elCompass.textContent = `🧭 ${st.compass}`;
      const aliveCount = ALLIES.filter((id) => st.alive[id]).length;
      ctx.say(`DAY ${st.day} · 생존자 ${aliveCount}/4`, `수집한 엔딩 ${meta.endings.length}/5 · 단서 ${st.clues.length}개`, aliveCount >= 3 ? 'smile' : 'sad');
    }

    function scrollBottom() {
      elChat.scrollTop = elChat.scrollHeight;
    }

    function appendNode(html) {
      const div = document.createElement('div');
      div.innerHTML = html.trim();
      const el = div.firstElementChild;
      elChat.appendChild(el);
      scrollBottom();
      return el;
    }

    function showToastBar(text, kind = '') {
      appendNode(`<div class="sd-sys ${kind}">${esc(text)}</div>`);
    }

    // 메시지 한 줄씩 타자/입력 중 연출로 출력해요
    async function playNode(nodeId) {
      const mySeq = ++runSeq;
      const node = script[nodeId];
      if (!node || !alive) return;

      // 새 일차 시작이면 스냅샷 저장 (타임라인 점프용)
      if (node.title && !st.snapshots[node.day]) {
        st.day = node.day;
        if (node.day > meta.unlockedDay) {
          meta.unlockedDay = node.day;
          saveMeta(meta);
        }
        const snap = clone(st);
        snap.snapshots = {};
        st.snapshots[node.day] = snap;
      } else {
        st.day = node.day;
      }
      st.nodeId = nodeId;
      updateHud();

      elDock.innerHTML = `<div class="sd-wait">대화 수신 중…</div>`;

      for (const m of node.msgs) {
        if (!alive || mySeq !== runSeq) return;
        // 사망한 캐릭터가 일반 대사를 하려 하면 건너뛰어요 (단, 사망 직전 대사는 그대로 출력)
        if (m.who && m.who !== 'guide' && !st.alive[m.who] && !nodeId.includes('lose') && !nodeId.includes('break')) continue;

        if (m.sys) {
          await ctx.wait(fast ? 120 : 320);
          if (!alive || mySeq !== runSeq) return;
          appendNode(`<div class="sd-sys">${esc(m.sys)}</div>`);
          continue;
        }
        if (m.photo) {
          await ctx.wait(fast ? 150 : 420);
          if (!alive || mySeq !== runSeq) return;
          ctx.sound('flip');
          appendNode(`<div class="sd-photo-card">${photoSvg(m.photo)}<span>${esc(m.cap)}</span></div>`);
          continue;
        }
        if (m.who) {
          const c = CHARS[m.who];
          const typ = appendNode(`<div class="sd-row"><div class="sd-av" style="border-color:${c.color}">${portraitSvg(c.id)}</div><div class="sd-bwrap"><b style="color:${c.color}">${c.name}</b><div class="sd-bub sd-typing"><i></i><i></i><i></i></div></div></div>`);
          await ctx.wait(fast ? 160 : Math.min(720, 260 + m.text.length * 12));
          if (!alive || mySeq !== runSeq) return;
          typ.remove();
          ctx.sound('tap');
          appendNode(`<div class="sd-row"><div class="sd-av" style="border-color:${c.color}">${portraitSvg(c.id)}</div><div class="sd-bwrap"><b style="color:${c.color}">${c.name}</b><div class="sd-bub">${esc(m.text)}</div></div></div>`);
        }
      }

      if (!alive || mySeq !== runSeq) return;

      // 선택지가 없고 다음 노드로 자동 이동
      if (!node.choices && node.next) {
        elDock.innerHTML = `<button type="button" class="sd-next" data-go>다음 날로 넘어가기 ▶</button>`;
        elDock.querySelector('[data-go]').onclick = () => {
          ctx.sound('step');
          playNode(node.next);
        };
        return;
      }

      // 선택지 표시
      if (node.choices) {
        elDock.innerHTML = `<div class="sd-choices">${node.choices.map((ch, idx) =>
          `<button type="button" class="sd-ch" data-ci="${idx}">${esc(ch.label)}</button>`
        ).join('')}</div>`;
        elDock.querySelectorAll('[data-ci]').forEach((btn) => {
          btn.onclick = () => pickChoice(node, node.choices[+btn.dataset.ci]);
        });
      }
    }

    function pickChoice(node, ch) {
      ctx.sound('tap');
      // 내 말풍선 추가
      appendNode(`<div class="sd-row me"><div class="sd-bub me">${esc(ch.label)}</div></div>`);

      // 타임라인 기록
      st.log.push({ day: st.day, title: node.title || `DAY ${st.day}`, choice: ch.label });

      // 효과 적용
      const ef = ch.effect || {};
      if (ef.trust) {
        const notes = [];
        for (const [id, d] of Object.entries(ef.trust)) {
          if (!st.alive[id]) continue;
          st.trust[id] = Math.max(-4, Math.min(8, (st.trust[id] || 0) + d));
          notes.push(`${CHARS[id].name} ${d > 0 ? '▲' : '▼'}`);
        }
        if (notes.length) showToastBar(`호감도 변화: ${notes.join(' · ')}`, 'good');
      }
      if (ef.clue && !st.clues.includes(ef.clue)) {
        st.clues.push(ef.clue);
        ctx.sound('good');
      }
      if (ef.compass) st.compass = ef.compass;
      if (ef.dark) st.dark += ef.dark;
      if (ef.guideQ) st.guideQ += ef.guideQ;
      if (ef.flag) st.flags[ef.flag] = true;
      if (ef.kill) {
        st.alive[ef.kill] = false;
        ctx.sound('bad');
      }
      if (ef.finalChoice) st.finalChoice = ef.finalChoice;

      updateHud();

      if (ch.next === 'END') {
        finishStory();
      } else {
        playNode(ch.next);
      }
    }

    function finishStory() {
      const ending = resolveEnding(st);
      if (!meta.endings.includes(ending.id)) {
        meta.endings.push(ending.id);
      }
      const totalScore = calcScore(st, ending, meta.endings.length);
      if (totalScore > meta.bestScore) meta.bestScore = totalScore;
      saveMeta(meta);

      ctx.sound(ending.win ? 'win' : 'lose');
      appendNode(`<div class="sd-endcard" style="border-color:${ending.color}">
        <span class="sd-etag" style="background:${ending.color}">${esc(ending.tag)}</span>
        <h3>${esc(ending.title)}</h3>
        <p>${esc(ending.desc)}</p>
        <div class="sd-estat">운명 점수 <b>${totalScore}점</b> · 수집한 엔딩 <b>${meta.endings.length} / 5</b></div>
      </div>`);

      elDock.innerHTML = `<div class="sd-endbtns">
        <button type="button" class="sd-next" data-tl>🗺️ 타임라인에서 다른 결말 찾기</button>
        <button type="button" class="sd-fin" data-done>결과 기록하기</button>
      </div>`;
      elDock.querySelector('[data-tl]').onclick = () => { ctx.sound('tap'); openTimeline(); };
      elDock.querySelector('[data-done]').onclick = () => {
        if (finished) return;
        finished = true;
        ctx.finish({
          win: ending.win,
          score: totalScore,
          text: `[${ending.tag}] ${ending.title} · 운명 점수 ${totalScore}점 (엔딩 ${meta.endings.length}/5)`,
        });
      };
    }

    // ---------- 인물 & 단서 오버레이 ----------
    function openChars() {
      elOv.hidden = false;
      elOv.innerHTML = `<div class="sd-sheet">
        <div class="sd-sh-head"><h3>👥 동료 관계 & 단서</h3><button type="button" data-x>닫기 ✕</button></div>
        <div class="sd-clist">
          ${ALLIES.map((id) => {
            const c = CHARS[id];
            const tr = st.trust[id] || 0;
            const pct = Math.round(((tr + 4) / 12) * 100);
            const ok = st.alive[id];
            return `<div class="sd-citem ${ok ? '' : 'dead'}">
              <div class="sd-av lg" style="border-color:${c.color}">${portraitSvg(c.id)}</div>
              <div class="sd-ci">
                <div class="sd-ctop"><b style="color:${c.color}">${c.name}</b><small>${c.role}</small><span class="sd-st ${ok ? 'ok' : 'no'}">${ok ? '생존' : '실종'}</span></div>
                <p>${c.desc}</p>
                <div class="sd-gauge"><div style="width:${pct}%;background:${c.color}"></div><span>신뢰도 ${tr >= 0 ? '+' + tr : tr}</span></div>
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="sd-clues">
          <b>🔍 확보한 진실 단서 (${st.clues.length})</b>
          <p>${st.clues.length ? st.clues.map((x) => `<span class="sd-chip">${esc(x)}</span>`).join('') : '<small>아직 확보한 단서가 없어요.</small>'}</p>
        </div>
      </div>`;
      elOv.querySelector('[data-x]').onclick = () => { elOv.hidden = true; };
    }

    // ---------- 타임라인 & 멀티 엔딩 도감 오버레이 ----------
    function openTimeline() {
      elOv.hidden = false;
      const days = [1, 2, 3, 4, 5, 6, 7];
      elOv.innerHTML = `<div class="sd-sheet">
        <div class="sd-sh-head"><h3>🗺️ 7일 타임라인 & 엔딩 도감</h3><button type="button" data-x>닫기 ✕</button></div>
        <p class="sd-sdesc">지나온 날을 누르면 그날 아침으로 되돌아가 다른 선택을 해 볼 수 있어요.</p>
        <div class="sd-tlist">
          ${days.map((d) => {
            const snap = st.snapshots[d];
            const entry = st.log.find((x) => x.day === d);
            const cur = st.day === d;
            return `<div class="sd-trow ${cur ? 'cur' : ''} ${snap ? '' : 'lock'}">
              <b>DAY ${d}</b>
              <div class="sd-tmid">
                <span>${esc(script[`d${d}_start`].title)}</span>
                <small>${entry ? '선택: ' + esc(entry.choice) : snap ? '진행 중' : '아직 도달하지 않았어요'}</small>
              </div>
              ${snap ? `<button type="button" class="sd-jump" data-jd="${d}">되돌아가기</button>` : ''}
            </div>`;
          }).join('')}
        </div>
        <div class="sd-endbook">
          <b>📖 수집한 엔딩 (${meta.endings.length} / 5)</b>
          <div class="sd-egrid">
            ${Object.values(ENDINGS).map((e) => {
              const got = meta.endings.includes(e.id);
              return `<div class="sd-eb ${got ? 'got' : ''}" style="--ec:${e.color}">
                <small>${got ? e.tag : '???'}</small>
                <b>${got ? e.title : '미발견 엔딩'}</b>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
      elOv.querySelector('[data-x]').onclick = () => { elOv.hidden = true; };
      elOv.querySelectorAll('[data-jd]').forEach((btn) => {
        btn.onclick = () => {
          const d = +btn.dataset.jd;
          const snap = st.snapshots[d];
          if (!snap) return;
          const keepSnaps = {};
          for (let i = 1; i <= d; i++) if (st.snapshots[i]) keepSnaps[i] = st.snapshots[i];
          st = clone(snap);
          st.snapshots = keepSnaps;
          elOv.hidden = true;
          elChat.innerHTML = '';
          ctx.sound('roll');
          showToastBar(`⏪ 타임라인 이동: DAY ${d} 시작으로 돌아왔어요!`, 'good');
          playNode(`d${d}_start`);
        };
      });
    }

    // 시작!
    playNode('d1_start');
    return {
      dispose() { alive = false; runSeq++; },
    };
  },
};

// ---------- 커스텀 SVG 일러스트 (초상화·사진·썸네일) ----------
function thumbSvg() {
  return `<svg viewBox="0 0 64 64" style="width:62px;height:62px;display:block">
    <rect width="64" height="64" rx="10" fill="#121622"/>
    <circle cx="32" cy="34" r="21" fill="#1e293b" stroke="#f5b942" stroke-width="2.5"/>
    <circle cx="32" cy="34" r="15" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
    <polygon points="32,16 36,34 32,39 28,34" fill="#ef4444"/>
    <polygon points="32,52 36,34 32,29 28,34" fill="#e2e8f0"/>
    <circle cx="32" cy="34" r="3" fill="#f5b942"/>
    <text x="32" y="12" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700">7 DAYS</text>
  </svg>`;
}

function portraitSvg(id) {
  if (id === 'guide') {
    return `<svg viewBox="0 0 48 48" width="38" height="38">
      <rect width="48" height="48" fill="#171b2c"/>
      <path d="M8 46 Q24 6 40 46 Z" fill="#0f172a" stroke="#f5b942" stroke-width="2"/>
      <circle cx="24" cy="24" r="9" fill="#020617"/>
      <circle cx="20" cy="24" r="2.2" fill="#fbbf24"/><circle cx="28" cy="24" r="2.2" fill="#fbbf24"/>
    </svg>`;
  }
  const skin = { seoyun: '#fde6d2', dojin: '#f7cfa9', harin: '#fff0e5', taeo: '#f3d2b3' }[id];
  const hair = { seoyun: '#1e3a5f', dojin: '#5c3317', harin: '#4c1d95', taeo: '#7f1d1d' }[id];
  const coat = { seoyun: '#3b82f6', dojin: '#ea580c', harin: '#9333ea', taeo: '#dc2626' }[id];
  return `<svg viewBox="0 0 48 48" width="38" height="38">
    <rect width="48" height="48" fill="#1e2438"/>
    <path d="M8 48 Q24 32 40 48 Z" fill="${coat}"/>
    <circle cx="24" cy="22" r="11" fill="${skin}"/>
    <path d="M12 22 Q14 8 24 9 Q34 8 36 22 Q30 15 24 16 Q18 15 12 22 Z" fill="${hair}"/>
    <circle cx="20" cy="23" r="1.8" fill="#1e2438"/><circle cx="28" cy="23" r="1.8" fill="#1e2438"/>
    <path d="M21 28 Q24 30 27 28" fill="none" stroke="#1e2438" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;
}

function photoSvg(kind) {
  if (kind === 'compass') {
    return `<svg viewBox="0 0 240 106" width="100%" height="96">
      <rect width="240" height="106" rx="8" fill="#0f172a"/>
      <circle cx="120" cy="53" r="38" fill="#1e293b" stroke="#f5b942" stroke-width="3"/>
      <circle cx="120" cy="53" r="30" fill="none" stroke="#475569" stroke-dasharray="4 4"/>
      <polygon points="120,22 126,53 120,60 114,53" fill="#ef4444"/>
      <polygon points="120,84 126,53 120,46 114,53" fill="#cbd5e1"/>
      <circle cx="120" cy="53" r="4.5" fill="#fbbf24"/>
    </svg>`;
  }
  if (kind === 'station') {
    return `<svg viewBox="0 0 240 106" width="100%" height="96">
      <rect width="240" height="106" rx="8" fill="#1e2436"/>
      <rect x="44" y="20" width="52" height="72" rx="4" fill="#3b1d2a" stroke="#f87171" stroke-width="2.5"/>
      <path d="M56 44 L84 68 M84 44 L56 68" stroke="#ef4444" stroke-width="3"/>
      <rect x="144" y="20" width="52" height="72" rx="4" fill="#1e3a5f" stroke="#60a5fa" stroke-width="2.5"/>
      <circle cx="170" cy="56" r="9" fill="#fbbf24" stroke="#1e2436" stroke-width="2"/>
    </svg>`;
  }
  if (kind === 'note') {
    return `<svg viewBox="0 0 240 106" width="100%" height="96">
      <rect width="240" height="106" rx="8" fill="#1c1917"/>
      <rect x="46" y="14" width="148" height="78" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <line x1="64" y1="36" x2="176" y2="36" stroke="#92400e" stroke-width="2.5"/>
      <line x1="64" y1="54" x2="164" y2="54" stroke="#92400e" stroke-width="2.5"/>
      <line x1="64" y1="72" x2="140" y2="72" stroke="#b91c1c" stroke-width="2.5"/>
    </svg>`;
  }
  if (kind === 'tower') {
    return `<svg viewBox="0 0 240 106" width="100%" height="96">
      <rect width="240" height="106" rx="8" fill="#1f1224"/>
      <circle cx="180" cy="34" r="20" fill="#ef4444" opacity="0.85"/>
      <rect x="96" y="18" width="48" height="88" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="120" cy="48" r="16" fill="#fef9c3" stroke="#1e2436" stroke-width="2.5"/>
      <line x1="120" y1="48" x2="120" y2="36" stroke="#1e2436" stroke-width="2.5"/>
      <line x1="120" y1="48" x2="129" y2="48" stroke="#dc2626" stroke-width="2"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 240 106" width="100%" height="96">
    <rect width="240" height="106" rx="8" fill="#0f172a"/>
    <path d="M84 100 L84 44 Q120 8 156 44 L156 100 Z" fill="#fef08a" stroke="#f59e0b" stroke-width="3"/>
    <circle cx="120" cy="54" r="14" fill="#fff" opacity="0.7"/>
  </svg>`;
}

// ---------- 전용 스타일 (.sd- 접두사, 이 게임이 열려 있을 때만 적용) ----------
const CSS = `
#play:has(.sd-app) .rec,#play:has(.sd-app) .foot{display:none!important}
#play:has(.sd-app) .boardwrap{margin:6px -6px 6px;padding:0;align-items:stretch}
#play:has(.sd-app) .board{width:100%;height:100%;aspect-ratio:auto;padding:0;background:transparent;box-shadow:none;margin:0}
.sd-app{position:relative;width:100%;height:100%;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;
  background:#121622;color:#e2e8f0;border:3px solid #1e2436;box-shadow:0 6px 0 #9aa5be;
  font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif}
.sd-top{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px;
  background:#1b2134;border-bottom:1px solid #2c3552}
.sd-day b{display:block;font-size:13.5px;color:#fde68a;letter-spacing:.3px}
.sd-day span{display:block;font-size:11px;color:#94a3b8}
.sd-tools{display:flex;gap:5px}
.sd-tbtn{padding:5px 8px;border-radius:8px;background:#262f49;border:1px solid #3c486b;color:#e2e8f0;font-size:11.5px;font-weight:700;cursor:pointer}
.sd-tbtn.on{background:#4f46e5;border-color:#818cf8;color:#fff}
.sd-chat{flex:1;min-height:0;overflow-y:auto;padding:12px 10px;display:flex;flex-direction:column;gap:9px;
  background:radial-gradient(circle at 50% 0%,#1b2238 0%,#101420 100%)}
.sd-sys{align-self:center;padding:4px 11px;border-radius:99px;background:rgba(148,163,184,.16);color:#cbd5e1;
  font-size:11.5px;font-weight:700;text-align:center;max-width:92%}
.sd-sys.good{background:rgba(99,102,241,.24);color:#c7d2fe}
.sd-row{display:flex;align-items:flex-start;gap:8px;max-width:92%;animation:sdIn .18s ease-out}
.sd-row.me{align-self:flex-end;flex-direction:row-reverse}
@keyframes sdIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.sd-av{flex:none;width:36px;height:36px;border-radius:50%;overflow:hidden;border:2px solid #64748b;background:#1e2438}
.sd-av.lg{width:46px;height:46px}
.sd-av svg{width:100%;height:100%;display:block}
.sd-bwrap{display:flex;flex-direction:column;gap:3px;min-width:0}
.sd-bwrap b{font-size:11.5px;font-weight:800}
.sd-bub{padding:9px 12px;border-radius:4px 14px 14px 14px;background:#222a40;color:#f1f5f9;font-size:13px;line-height:1.45;word-break:keep-all}
.sd-bub.me{border-radius:14px 4px 14px 14px;background:#4f46e5;color:#fff;font-weight:600}
.sd-typing{display:flex;gap:4px;align-items:center;padding:11px 14px}
.sd-typing i{width:6px;height:6px;border-radius:50%;background:#94a3b8;animation:sdDot 1s infinite}
.sd-typing i:nth-child(2){animation-delay:.18s}.sd-typing i:nth-child(3){animation-delay:.36s}
@keyframes sdDot{0%,80%,100%{opacity:.25;transform:scale(.8)}40%{opacity:1;transform:scale(1.15)}}
.sd-photo-card{align-self:center;width:min(250px,88%);padding:7px;border-radius:12px;background:#1e263b;border:1px solid #3c486b;
  display:flex;flex-direction:column;gap:5px;animation:sdIn .2s ease-out}
.sd-photo-card span{font-size:11px;color:#cbd5e1;text-align:center}

.sd-dock{flex:none;padding:9px 10px;background:#181e30;border-top:1px solid #2c3552}
.sd-wait{text-align:center;font-size:12px;color:#94a3b8;padding:8px 0}
.sd-choices{display:flex;flex-direction:column;gap:6px}
.sd-ch{width:100%;text-align:left;padding:10px 12px;border-radius:10px;background:#252f4a;border:1.5px solid #47557a;
  color:#f8fafc;font-size:12.5px;font-weight:700;line-height:1.35;cursor:pointer;transition:background .1s,border-color .1s}
.sd-ch:hover,.sd-ch:active{background:#3730a3;border-color:#818cf8}
.sd-next,.sd-fin{width:100%;padding:11px;border-radius:10px;font-size:13.5px;font-weight:800;cursor:pointer}
.sd-next{background:#4f46e5;color:#fff;border:1.5px solid #818cf8}
.sd-fin{background:#f59e0b;color:#1e1b18;border:1.5px solid #fde68a}
.sd-endbtns{display:flex;flex-direction:column;gap:6px}

.sd-endcard{align-self:center;width:92%;padding:14px;border-radius:14px;background:#1b2236;border:2px solid #6366f1;text-align:center;margin:6px 0}
.sd-etag{display:inline-block;padding:2px 9px;border-radius:99px;color:#0f172a;font-size:11px;font-weight:900;margin-bottom:5px}
.sd-endcard h3{margin:2px 0 6px;font-size:18px;color:#fff}
.sd-endcard p{margin:0 0 8px;font-size:12.5px;color:#cbd5e1;line-height:1.45}
.sd-estat{font-size:12px;color:#fde68a}

/* 오버레이 시트 (물때.js 벤치마킹) */
.sd-ov{position:absolute;inset:0;z-index:10;background:rgba(8,11,20,.82);display:grid;place-items:center;padding:12px}
.sd-sheet{width:100%;max-height:100%;overflow-y:auto;border-radius:14px;background:#1a2134;border:1.5px solid #3c486b;padding:12px;display:flex;flex-direction:column;gap:10px}
.sd-sh-head{display:flex;align-items:center;justify-content:space-between}
.sd-sh-head h3{font-size:15px;color:#fde68a}
.sd-sh-head button{padding:4px 9px;border-radius:7px;background:#2a3452;color:#e2e8f0;font-size:12px;font-weight:700}
.sd-sdesc{margin:0;font-size:11.5px;color:#94a3b8}
.sd-clist{display:flex;flex-direction:column;gap:8px}
.sd-citem{display:flex;gap:10px;padding:8px;border-radius:10px;background:#222b44;border:1px solid #334155}
.sd-citem.dead{opacity:.55;filter:grayscale(.7)}
.sd-ci{flex:1;min-width:0}
.sd-ctop{display:flex;align-items:center;gap:6px;margin-bottom:2px}
.sd-ctop small{font-size:11px;color:#94a3b8}
.sd-st{margin-left:auto;font-size:10.5px;font-weight:800;padding:1px 6px;border-radius:99px}
.sd-st.ok{background:#065f46;color:#6ee7b7}.sd-st.no{background:#7f1d1d;color:#fca5a5}
.sd-ci p{margin:0 0 5px;font-size:11.5px;color:#cbd5e1;line-height:1.35}
.sd-gauge{position:relative;height:16px;border-radius:99px;background:#0f172a;overflow:hidden}
.sd-gauge div{height:100%;transition:width .2s}
.sd-gauge span{position:absolute;inset:0;display:grid;place-items:center;font-size:10.5px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000}
.sd-clues{padding:8px;border-radius:10px;background:#141a2b;border:1px solid #2c3552}
.sd-clues b{display:block;font-size:12px;color:#fde68a;margin-bottom:4px}
.sd-clues p{margin:0;display:flex;flex-wrap:wrap;gap:5px}
.sd-chip{padding:3px 8px;border-radius:99px;background:#312e81;color:#c7d2fe;font-size:11px;font-weight:700}
.sd-tlist{display:flex;flex-direction:column;gap:6px}
.sd-trow{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:9px;background:#222b44;border:1px solid #334155}
.sd-trow.cur{border-color:#fbbf24;background:#293250}
.sd-trow.lock{opacity:.45}
.sd-trow b{font-size:12px;color:#fde68a;width:44px;flex:none}
.sd-tmid{flex:1;min-width:0}
.sd-tmid span{display:block;font-size:12px;font-weight:700;color:#f1f5f9}
.sd-tmid small{display:block;font-size:10.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sd-jump{flex:none;padding:4px 8px;border-radius:7px;background:#4f46e5;color:#fff;font-size:11px;font-weight:700}
.sd-endbook b{display:block;font-size:12px;color:#fde68a;margin-bottom:6px}
.sd-egrid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.sd-eb{padding:7px 8px;border-radius:9px;background:#141a2b;border:1px dashed #334155}
.sd-eb.got{border-style:solid;border-color:var(--ec);background:#1f2842}
.sd-eb small{display:block;font-size:10px;color:#94a3b8}
.sd-eb.got small{color:var(--ec);font-weight:800}
.sd-eb b{font-size:12px;color:#e2e8f0;margin:0}
`;
