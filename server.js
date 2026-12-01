// Mente en Equipo: entrega la página y maneja las salas online con Socket.IO.
const express = require('express'), http = require('http'), path = require('path');
const { Server } = require('socket.io');
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);
const io = new Server(server);

const N = 15, CHEST = [5, 10], BASE = [10, 20, 30], FRAC = [.4, .65, .85], MAX_PLAYERS = 6;
const rooms = new Map();

const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (rooms.has(c)); return c; };
const cleanName = s => String(s || '').replace(/[<>]/g, '').trim().slice(0, 16) || 'Jugador';
const current = r => r.order[r.t % r.order.length];
const roomOf = pid => [...rooms.values()].find(r => r.players.some(p => p.id === pid && !p.left));
const connected = (pid, exceptId) => [...io.sockets.sockets.values()].some(s => s.id !== exceptId && s.handshake.auth && s.handshake.auth.pid === pid);
const push = r => {
  r.touched = Date.now();
  io.to(r.code).emit('state', { code: r.code, host: r.host, phase: r.phase, lv: r.lv, players: r.players.map(p => ({ id: p.id, name: p.name })), order: r.order, pos: r.pos, t: r.t, pts: r.pts, max: r.max, pp: r.pp, st: r.st, got: r.got, th: r.th });
};
const advance = r => { r.pos++; r.t++; r.done = false; if (r.pos >= N) r.phase = 'end'; };

function leave(pid, socket) {
  const r = roomOf(pid); if (!r) return;
  if (socket) socket.leave(r.code);
  if (r.phase === 'lobby') {
    r.players = r.players.filter(p => p.id !== pid);
    if (!r.players.length) { rooms.delete(r.code); return; }
    if (r.host === pid) r.host = r.players[0].id;
  } else {
    // Salida voluntaria en partida o al terminar: el jugador queda marcado como ausente (left),
    // para que roomOf no lo siga encontrando en esta sala cuando cree o se una a otra.
    const p = r.players.find(x => x.id === pid && !x.left);
    if (p) { p.left = true; p.off = Date.now(); }
    if (r.players.every(x => x.left)) { rooms.delete(r.code); return; }
  }
  push(r);
}

io.on('connection', socket => {
  const pid = String((socket.handshake.auth && socket.handshake.auth.pid) || socket.id).slice(0, 40);
  const mine = () => roomOf(pid);
  const ack = cb => (typeof cb === 'function' ? cb : () => {});

  socket.on('room:create', (d, cb) => {
    cb = ack(cb); d = d || {};
    leave(pid, socket);
    const r = { code: newCode(), host: pid, lv: [0, 1, 2].includes(d.lv) ? d.lv : 0, phase: 'lobby', players: [{ id: pid, name: cleanName(d.name) }], order: [], pos: 0, t: 0, pts: 0, max: 0, pp: [], st: [], got: [], th: [], done: false, touched: Date.now() };
    rooms.set(r.code, r); socket.join(r.code); cb({ ok: 1, code: r.code }); push(r);
  });

  socket.on('room:join', (d, cb) => {
    cb = ack(cb); d = d || {};
    const code = String(d.code || '').toUpperCase().slice(0, 4), r = rooms.get(code);
    if (!r) return cb({ error: 'No existe esa sala.' });
    if (r.phase !== 'lobby') return cb({ error: 'Esa partida ya empezó.' });
    const already = r.players.some(p => p.id === pid);
    if (!already && r.players.length >= MAX_PLAYERS) return cb({ error: 'La sala está llena.' });
    const cur = mine(); if (cur && cur.code !== code) leave(pid, socket);
    if (!already) r.players.push({ id: pid, name: cleanName(d.name) });
    socket.join(code); cb({ ok: 1 }); push(r);
  });

  socket.on('room:rejoin', (d, cb) => {
    cb = ack(cb);
    const r = rooms.get(String((d || {}).code || '')), p = r && r.players.find(x => x.id === pid);
    if (!p || p.left) return cb({ error: 'La sala ya no existe.' });
    p.off = 0; socket.join(r.code); cb({ ok: 1 }); push(r);
  });

  socket.on('game:start', (d, cb) => {
    cb = ack(cb);
    const r = mine();
    if (!r) return cb({ error: 'No estás en ninguna sala. Crea una nueva.' });
    if (r.host !== pid) return cb({ error: 'Solo el anfitrión puede empezar.' });
    if (r.phase !== 'lobby') return cb({ error: 'Esa partida ya empezó.' });
    r.order = r.players.map(p => ({ id: p.id, name: p.name }));
    r.max = (N - CHEST.length) * BASE[r.lv] + CHEST.length * 10;
    r.th = FRAC.map(f => Math.round(r.max * f / 5) * 5);
    r.pp = r.order.map(() => 0); r.st = [0, 1, 2, 3, 4].map(() => ({ ok: 0, n: 0 }));
    r.pos = 0; r.t = 0; r.pts = 0; r.got = []; r.done = false; r.phase = 'play'; cb({ ok: 1 }); push(r);
  });

  // Solo quien tiene el turno puede reportar, una vez por turno. El servidor calcula los puntos.
  socket.on('turn:result', d => {
    const r = mine(); d = d || {};
    if (!r || r.phase !== 'play' || r.done || current(r).id !== pid) return;
    r.done = true; let g;
    if (CHEST.includes(r.pos)) g = 10;
    else {
      const a = r.pos % 5, ratio = Math.max(0, Math.min(1, Number(d.r) || 0));
      g = Math.round(BASE[r.lv] * ratio); r.st[a].n++; if (ratio >= .6) r.st[a].ok++;
    }
    r.pts += g; r.pp[r.t % r.order.length] += g;
    FRAC.forEach((_, i) => { if (!r.got.includes(i) && r.pts >= r.th[i]) r.got.push(i); });
    push(r);
  });

  socket.on('turn:next', () => {
    const r = mine(); if (!r || r.phase !== 'play' || !r.done || current(r).id !== pid) return;
    advance(r); push(r);
  });

  socket.on('room:leave', () => leave(pid, socket));

  socket.on('disconnect', () => {
    if (connected(pid, socket.id)) return;
    const r = mine(); const p = r && r.players.find(x => x.id === pid);
    if (p) p.off = Date.now();
  });
});

// Limpieza: salta turnos de quien se desconectó, saca ausentes del lobby y borra salas viejas.
setInterval(() => {
  const now = Date.now();
  for (const r of [...rooms.values()]) {
    if (now - r.touched > 3600000) { rooms.delete(r.code); continue; }
    if (r.phase === 'play') {
      const p = r.players.find(x => x.id === current(r).id);
      if (p && p.off && now - p.off > 20000) { advance(r); push(r); }
    } else if (r.phase === 'lobby') {
      const n = r.players.length;
      r.players = r.players.filter(p => !p.off || now - p.off < 30000);
      if (r.players.length !== n) {
        if (!r.players.length) { rooms.delete(r.code); continue; }
        if (!r.players.some(p => p.id === r.host)) r.host = r.players[0].id;
        push(r);
      }
    }
  }
}, 5000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Mente en Equipo en http://localhost:' + PORT));