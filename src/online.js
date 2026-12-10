// 실시간 방: Supabase에 방·자리·수를 저장하고, 바뀌면 방에 있는 폰들에 바로 알려 줘요.
// 서버는 "누가 몇 번째로 무슨 수를 뒀는지"만 기억하고, 규칙 계산은 각 폰이 똑같이 해요.
// (공용 파일이에요. 저장소 주인이 요청할 때만 고쳐요.)
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

let sb = null;
async function client() {
  if (sb) return sb;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  return sb;
}

// 이 기기의 id: 로그인 대신 이걸로 "내 자리"를 알아봐요
export function clientId() {
  let id = localStorage.getItem('bg_client');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('bg_client', id);
  }
  return id;
}

const fail = (error, msg) => { if (error) { console.error(error); throw new Error(msg); } };

// 방 만들기: 안 쓰는 4자리 번호를 찾아 만들고 0번 자리에 앉아요
export async function createRoom(game, name) {
  const db = await client();
  for (let tries = 0; tries < 8; tries++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    const { error } = await db.from('rooms').insert({ code, game, host: clientId() });
    if (error && error.code === '23505') continue; // 이미 있는 번호
    fail(error, '방을 만들지 못했어요');
    const s = await db.from('seats').insert({ room: code, seat: 0, client: clientId(), name });
    fail(s.error, '방에 앉지 못했어요');
    return code;
  }
  throw new Error('방 번호를 고르지 못했어요. 다시 해 볼래요?');
}

export async function getRoom(code) {
  const db = await client();
  const { data, error } = await db.from('rooms').select('*').eq('code', code).maybeSingle();
  fail(error, '방을 불러오지 못했어요');
  return data;
}

// 같은 멤버로 다시 하기: 방장이 since 뒤에 새로 연(아직 시작 전인) 같은 게임 방
export async function findNewRoom(host, game, since, notCode) {
  const db = await client();
  const { data, error } = await db.from('rooms').select('code,status').eq('host', host).eq('game', game).eq('status', 'wait')
    .neq('code', notCode).gt('created_at', since).order('created_at', { ascending: false }).limit(1);
  fail(error, '방을 찾지 못했어요');
  return data && data[0] || null;
}

export async function getSeats(code) {
  const db = await client();
  const { data, error } = await db.from('seats').select('*').eq('room', code).order('seat');
  fail(error, '자리를 불러오지 못했어요');
  return data || [];
}

// 들어가기: 이미 앉아 있으면 그 자리로, 아니면 빈자리 중 가장 앞 번호에 앉아요
export async function joinRoom(code, name, maxSeats) {
  const db = await client();
  const room = await getRoom(code);
  if (!room) throw new Error('그런 방이 없어요. 번호를 다시 봐 줘요');
  const seats = await getSeats(code);
  if (seats.some((s) => s.client === clientId())) return room;
  if (room.status !== 'wait') throw new Error('이미 시작했거나 끝난 방이에요');
  for (let seat = 0; seat < maxSeats; seat++) {
    if (seats.some((s) => s.seat === seat)) continue;
    const { error } = await db.from('seats').insert({ room: code, seat, client: clientId(), name });
    if (error && error.code === '23505') continue; // 그사이 누가 앉았어요
    fail(error, '방에 들어가지 못했어요');
    return room;
  }
  throw new Error('방이 꽉 찼어요');
}

export async function leaveRoom(code) {
  const db = await client();
  await db.from('seats').delete().eq('room', code).eq('client', clientId());
}

export async function updateRoom(code, fields) {
  const db = await client();
  const { error } = await db.from('rooms').update(fields).eq('code', code);
  fail(error, '방을 바꾸지 못했어요');
}

export async function getMoves(code) {
  const db = await client();
  const { data, error } = await db.from('moves').select('seq,seat,action').eq('room', code).order('seq');
  fail(error, '수를 불러오지 못했어요');
  return data || [];
}

// 수 보내기. 같은 번호를 누가 먼저 보냈으면 false를 돌려줘요
export async function sendMove(code, seq, seat, action) {
  const db = await client();
  const { error } = await db.from('moves').insert({ room: code, seq, seat, action });
  if (error && error.code === '23505') return false;
  fail(error, '수를 보내지 못했어요');
  return true;
}

// 방 소식 듣기: on.room(방), on.seats(), on.move(수), on.peek(잠깐 알림). 끊었다 다시 붙으면 on.reconnect()
export async function listen(code, on) {
  const db = await client();
  const ch = db.channel('room-' + code)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: 'code=eq.' + code }, (p) => on.room && on.room(p.new))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: 'room=eq.' + code }, () => on.seats && on.seats())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moves', filter: 'room=eq.' + code }, (p) => on.move && on.move(p.new))
    .on('broadcast', { event: 'peek' }, (m) => on.peek && on.peek(m.payload))
    .on('broadcast', { event: 'chat' }, (m) => on.chat && on.chat(m.payload))
    .on('broadcast', { event: 'again' }, (m) => on.again && on.again(m.payload));
  let first = true;
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') { if (!first && on.reconnect) on.reconnect(); first = false; if (on.ready) on.ready(); }
  });
  const stop = () => db.removeChannel(ch);
  // 저장하지 않고 방에 잠깐 알리기 (만드는 중인 꼬치 같은 것)
  stop.broadcast = (payload) => ch.send({ type: 'broadcast', event: 'peek', payload });
  stop.chat = (payload) => ch.send({ type: 'broadcast', event: 'chat', payload });
  // 같은 멤버로 다시 하기: 새 방 번호를 알려요
  stop.again = (payload) => ch.send({ type: 'broadcast', event: 'again', payload });
  return stop;
}
