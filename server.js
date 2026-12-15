// 문도 피구 서버: 게임 페이지를 내려주고, 같은 방 사람들끼리 실시간 상태를 중계한다.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const INDEX = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
const NAME = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const MAX_ROOMS_PER_CLIENT = 6;

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
    res.end(INDEX);
  } else if (url === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('ok');
  } else {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8 * 1024, perMessageDeflate: false });
const rooms = new Map(); // 방 이름 -> Map(접속 id -> { ws, p: presence })
let seq = 0;

const FAKE_LAG = Number(process.env.FAKE_LAG || 0); // 테스트용 인위적 지연(ms). 실제 운영에서는 쓰지 마세요.
const send = (ws, msg) => {
  const go = () => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
  if (FAKE_LAG) setTimeout(go, FAKE_LAG); else go();
};
const members = (name) => { if (!rooms.has(name)) rooms.set(name, new Map()); return rooms.get(name); };

function join(c, name) {
  const m = members(name);
  if (m.has(c.id)) return;
  for (const [id, x] of m) send(c.ws, { t: 'p', room: name, peer: id, data: x.p });
  m.set(c.id, { ws: c.ws, p: {} });
  c.rooms.add(name);
}

function leave(c, name) {
  const m = rooms.get(name);
  if (!m || !m.delete(c.id)) return;
  c.rooms.delete(name);
  for (const [, x] of m) send(x.ws, { t: 'left', room: name, peer: c.id });
  if (!m.size && name !== '') rooms.delete(name);
}

wss.on('connection', (ws, req) => {
  try { req.socket.setNoDelay(true); } catch {}
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  const c = { id: (++seq).toString(36) + Math.random().toString(36).slice(2, 8), ws, rooms: new Set(), tokens: 160, last: Date.now() };
  send(ws, { t: 'hello', id: c.id });
  join(c, ''); // 로비

  ws.on('message', (raw) => {
    // 초당 약 120개까지만 받는다 (위치 갱신은 초당 60번 정도)
    const now = Date.now();
    c.tokens = Math.min(160, c.tokens + (now - c.last) * 0.12);
    c.last = now;
    if (c.tokens < 1) return;
    c.tokens--;

    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m && m.t === 'ping' && typeof m.c === 'number') { send(ws, { t: 'pong', c: m.c }); return; }
    if (!m || typeof m.room !== 'string') return;
    const name = m.room;

    if (m.t === 'join' && NAME.test(name) && c.rooms.size < MAX_ROOMS_PER_CLIENT) join(c, name);
    else if (m.t === 'leave' && name !== '') leave(c, name);
    else if (m.t === 'pres' && c.rooms.has(name) && m.data && typeof m.data === 'object' && !Array.isArray(m.data)) {
      const room = rooms.get(name);
      room.get(c.id).p = m.data;
      for (const [id, x] of room) if (id !== c.id) send(x.ws, { t: 'p', room: name, peer: c.id, data: m.data });
    }
  });

  ws.on('close', () => { for (const name of [...c.rooms]) leave(c, name); });
});

// 끊긴 연결 정리
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 30000);

server.listen(PORT, () => console.log(`문도 피구 서버 실행 중: http://localhost:${PORT}`));
