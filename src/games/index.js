// 게임 목록. 새 게임을 만들면 여기에 파일 이름을 한 줄 추가해요. (자세한 방법: docs/게임-만들기.md)
// 게임 파일 하나에 오류가 있어도 다른 게임은 그대로 돌아가도록, 파일마다 따로 불러와요.
export const GAME_FILES = [
'./flip.js',
  './dice-road.js',
  './updown.js',
  './kushi.js',
  './sand-party.js',
  './deguri-yut.js',
  './nunchi.js',
  './deguri-team.js',
  './dangle.js',
  './yacht.js',
  './multtae.js',
  './jar-moon.js',
  './deguri-code.js',
  './deguri-mask.js',
  './seven-days.js',
  './blood-moon-7.js',
  './world-marble.js',
  './storage-auction.js',
  './night-train.js',
  './limit-line.js',
  './last-inn.js',
  './bang-roulette.js',
];

// 각 파일을 불러와서 게임 목록을 돌려줘요. 불러오지 못한 게임은 "오류로 쉬는 중"으로 남겨요.
export async function loadGames(files = GAME_FILES) {
  const results = await Promise.allSettled(files.map((f) => import(f)));
  return results.map((r, i) => {
    const g = r.status === 'fulfilled' && r.value && r.value.default;
    if (g && g.id && (typeof g.start === 'function' || typeof g.setup === 'function')) return g;
    console.error('게임을 불러오지 못했어요:', files[i], r.reason || '(export default나 start/setup이 없어요)');
    return { id: 'broken-' + i, name: files[i].replace('./', ''), desc: '오류가 있어서 잠시 쉬어요', broken: true };
  });
}
