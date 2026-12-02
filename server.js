// Mente en Equipo: entrega la página y maneja las salas online con Socket.IO.
const express = require('express'), http = require('http'), path = require('path');
const { Server } = require('socket.io');
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);
const io = new Server(server);

const N = 15, CHEST = [5, 10], BASE = [10, 20, 30], FRAC = [.4, .65, .85], MAX_PLAYERS = 6;
// Desempate del torneo (ronda i >= 5): la 1.ª es de dificultad media y 10 s; después, dificultad máxima y menos tiempo (mínimo 4 s).
// Solo salen áreas rápidas (Atención, Orientación, Funciones ejecutivas) para que se puedan jugar con cronómetro.
const TB_AREAS = [1, 3, 4];
const tbInfo = (r, i) => ({ i, lv: i === 5 ? Math.max(r.lv, 1) : 2, secs: Math.max(4, 10 - 2 * (i - 5)) });
const rooms = new Map();

const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (rooms.has(c)); return c; };
const cleanName = s => String(s || '').replace(/[<>]/g, '').trim().slice(0, 16) || 'Jugador';
const current = r => r.order[r.t % r.order.length];
const roomOf = pid => [...rooms.values()].find(r => r.players.some(p => p.id === pid && !p.left));
const connected = (pid, exceptId) => [...io.sockets.sockets.values()].some(s => s.id !== exceptId && s.handshake.auth && s.handshake.auth.pid === pid);
const push = r => {
  r.touched = Date.now();
  io.to(r.code).emit('state', { code: r.code, host: r.host, phase: r.phase, lv: r.lv, players: r.players.map(p => ({ id: p.id, name: p.name })), order: r.order, pos: r.pos, t: r.t, pts: r.pts, max: r.max, pp: r.pp, st: r.st, got: r.got, th: r.th, mode: r.mode, tn: r.tn || null,
    // Para la pantalla de espera: si el turno ya terminó, cuántos puntos sacó, y cuánto lleva jugando (ms) si ya empezó.
    done: !!r.done, lg: r.lg == null ? null : r.lg, act: r.playing && r.ts ? Date.now() - r.ts : null });
};
const advance = r => { r.pos++; r.t++; r.done = false; r.playing = false; r.ts = 0; r.lg = null; if (r.pos >= N) r.phase = 'end'; };
const REACTS = ['👏', '🔥', '💪', '🤔'];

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
    if (r.mode === 'torneo' && r.phase === 'torneo' && r.tn) settleTn(r);
    if (r.players.every(x => x.left)) { rooms.delete(r.code); return; }
  }
  push(r);
}

// ---------- Torneo relámpago (4 o 5 jugadores, 1 contra 1) ----------
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mkMatch = (id, label, p) => ({ id, label, p: p || [null, null], state: 'wait', ready: {}, seq: [], res: {}, score: {}, win: null, lose: null, forfeit: false });
function startTorneo(r) {
  const ids = shuffle(r.players.map(p => p.id)), five = ids.length === 5, names = {};
  r.players.forEach(p => { names[p.id] = p.name; });
  const M = { S1: mkMatch('S1', 'Semifinal 1', [ids[0], ids[1]]), S2: mkMatch('S2', 'Semifinal 2', [ids[2], ids[3]]), F: mkMatch('F', 'Final'), R: mkMatch('R', five ? 'Repechaje' : 'Duelo por el 3.er puesto') };
  if (five) M.T = mkMatch('T', 'Duelo por el 3.er puesto', [null, ids[4]]);
  M.S1.state = 'ready'; M.S2.state = 'ready';
  r.tn = { names, five, reserve: five ? ids[4] : null, matches: M, order: Object.keys(M), places: [], done: false, draw: Date.now() };
  r.phase = 'torneo';
}
// Rellena los rivales que ya se conocen y deja "listo" lo que ya tiene a los dos jugadores.
function linkTn(tn) {
  const M = tn.matches, g = (id, k) => (M[id].state === 'done' ? M[id][k] : null), set = (id, i, v) => { if (v && !M[id].p[i]) M[id].p[i] = v; };
  set('F', 0, g('S1', 'win')); set('F', 1, g('S2', 'win')); set('R', 0, g('S1', 'lose')); set('R', 1, g('S2', 'lose'));
  if (M.T) set('T', 0, g('R', 'win'));
  for (const m of Object.values(M)) if (m.state === 'wait' && m.p[0] && m.p[1]) m.state = 'ready';
}
function finishMatch(r, m, w, forfeit) {
  const tn = r.tn; m.state = 'done'; m.win = w; m.lose = w === m.p[0] ? m.p[1] : m.p[0]; m.forfeit = !!forfeit;
  linkTn(tn);
  if (Object.values(tn.matches).every(x => x.state === 'done')) {
    const M = tn.matches, pl = [M.F.win, M.F.lose];
    if (M.T) pl.push(M.T.win, M.T.lose, M.R.lose); else pl.push(M.R.win, M.R.lose);
    tn.places = pl; tn.done = true;
  }
}
const gone = (r, id, now) => { const p = r.players.find(x => x.id === id); return !p || p.left || (p.off && now - p.off > 20000); };
// Quien abandona o se desconecta más de 20 s pierde su partido; el rival avanza.
function settleTn(r) {
  const now = Date.now(); let changed = false;
  for (let k = 0; k < 6; k++) {
    let any = false;
    for (const m of Object.values(r.tn.matches)) {
      if (m.state !== 'ready' && m.state !== 'play') continue;
      const ga = gone(r, m.p[0], now), gb = gone(r, m.p[1], now);
      if (!ga && !gb) continue;
      finishMatch(r, m, ga && !gb ? m.p[1] : m.p[0], true); any = changed = true;
    }
    if (!any) break;
  }
  return changed;
}

io.on('connection', socket => {
  const pid = String((socket.handshake.auth && socket.handshake.auth.pid) || socket.id).slice(0, 40);
  const mine = () => roomOf(pid);
  const ack = cb => (typeof cb === 'function' ? cb : () => {});

  socket.on('room:create', (d, cb) => {
    cb = ack(cb); d = d || {};
    leave(pid, socket);
    const r = { code: newCode(), host: pid, mode: d.mode === 'torneo' ? 'torneo' : 'team', lv: [0, 1, 2].includes(d.lv) ? d.lv : 0, phase: 'lobby', players: [{ id: pid, name: cleanName(d.name) }], order: [], pos: 0, t: 0, pts: 0, max: 0, pp: [], st: [], got: [], th: [], done: false, touched: Date.now() };
    rooms.set(r.code, r); socket.join(r.code); cb({ ok: 1, code: r.code }); push(r);
  });

  socket.on('room:join', (d, cb) => {
    cb = ack(cb); d = d || {};
    const code = String(d.code || '').toUpperCase().slice(0, 4), r = rooms.get(code);
    if (!r) return cb({ error: 'No existe esa sala.' });
    if (r.phase !== 'lobby') return cb({ error: 'Esa partida ya empezó.' });
    const already = r.players.some(p => p.id === pid);
    if (!already && r.players.length >= (r.mode === 'torneo' ? 5 : MAX_PLAYERS)) return cb({ error: 'La sala está llena.' });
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
    if (r.mode === 'torneo' && r.phase === 'lobby') { const n = r.players.length; if (n < 4 || n > 5) return cb({ error: 'El torneo necesita 4 o 5 jugadores.' }); startTorneo(r); cb({ ok: 1 }); return push(r); }
    if (r.phase !== 'lobby') return cb({ error: 'Esa partida ya empezó.' });
    r.order = r.players.map(p => ({ id: p.id, name: p.name }));
    r.max = (N - CHEST.length) * BASE[r.lv] + CHEST.length * 10;
    r.th = FRAC.map(f => Math.round(r.max * f / 5) * 5);
    r.pp = r.order.map(() => 0); r.st = [0, 1, 2, 3, 4].map(() => ({ ok: 0, n: 0 }));
    r.pos = 0; r.t = 0; r.pts = 0; r.got = []; r.done = false; r.playing = false; r.ts = 0; r.lg = null; r.phase = 'play'; cb({ ok: 1 }); push(r);
  });

  // Quien tiene el turno avisa cuando toca "Jugar reto", para que los demás vean cuánto lleva.
  socket.on('turn:begin', () => {
    const r = mine();
    if (!r || r.phase !== 'play' || r.done || r.playing || current(r).id !== pid) return;
    r.playing = true; r.ts = Date.now(); push(r);
  });

  // Reacciones rápidas del equipo (👏 🔥 💪 🤔): se reenvían a toda la sala, máximo una cada 0,6 s por jugador.
  socket.on('react', d => {
    const r = mine(); d = d || {};
    if (!r || r.mode !== 'team' || r.phase !== 'play' || !REACTS.includes(d.e)) return;
    const now = Date.now(); r.rx = r.rx || {};
    if (now - (r.rx[pid] || 0) < 600) return;
    r.rx[pid] = now;
    const p = r.players.find(x => x.id === pid);
    io.to(r.code).emit('react', { e: d.e, n: p ? p.name : '' });
  });

  // Solo quien tiene el turno puede reportar, una vez por turno. El servidor calcula los puntos.
  socket.on('turn:result', d => {
    const r = mine(); d = d || {};
    if (!r || r.phase !== 'play' || r.done || current(r).id !== pid) return;
    r.done = true; r.playing = false; let g;
    if (CHEST.includes(r.pos)) g = 10;
    else {
      const a = r.pos % 5, ratio = Math.max(0, Math.min(1, Number(d.r) || 0));
      g = Math.round(BASE[r.lv] * ratio); r.st[a].n++; if (ratio >= .6) r.st[a].ok++;
    }
    r.lg = g; r.pts += g; r.pp[r.t % r.order.length] += g;
    FRAC.forEach((_, i) => { if (!r.got.includes(i) && r.pts >= r.th[i]) r.got.push(i); });
    push(r);
  });

  socket.on('turn:next', () => {
    const r = mine(); if (!r || r.phase !== 'play' || !r.done || current(r).id !== pid) return;
    advance(r); push(r);
  });

  // Torneo: cada jugador toca ¡Listo!; cuando los dos del partido están listos, empieza.
  socket.on('tn:ready', () => {
    const r = mine(); if (!r || r.phase !== 'torneo' || !r.tn) return;
    const m = Object.values(r.tn.matches).find(x => x.state === 'ready' && x.p.includes(pid)); if (!m) return;
    m.ready[pid] = 1;
    if (m.p.every(id => m.ready[id])) { m.state = 'play'; m.seq = shuffle([0, 1, 2, 3, 4]); m.res = { [m.p[0]]: [], [m.p[1]]: [] }; m.score = { [m.p[0]]: 0, [m.p[1]]: 0 }; m.tb = null; m.t0 = {}; m.tt = {}; m.tAt = null; }
    push(r);
  });

  // Desempate: el jugador avisa cuándo empieza su reto, para medir su tiempo en el servidor.
  socket.on('tn:start', () => {
    const r = mine(); if (!r || r.phase !== 'torneo' || !r.tn) return;
    const m = Object.values(r.tn.matches).find(x => x.state === 'play' && x.p.includes(pid)); if (!m || !m.t0) return;
    const i = (m.res[pid] || []).length; if (i < 5 || i >= m.seq.length || m.t0[pid]) return;
    m.t0[pid] = Date.now();
  });

  // Cada jugador reporta su reto; el servidor calcula los puntos. Si empatan al final, se agrega un reto de desempate.
  socket.on('tn:result', d => {
    const r = mine(); d = d || {}; if (!r || r.phase !== 'torneo' || !r.tn) return;
    const m = Object.values(r.tn.matches).find(x => x.state === 'play' && x.p.includes(pid)); if (!m) return;
    const mine_ = m.res[pid]; if (!mine_ || mine_.length >= m.seq.length) return;
    const i = mine_.length, tb = i >= 5 && m.tb && m.tb.i === i ? m.tb : null;
    let ratio = Math.max(0, Math.min(1, Number(d.r) || 0));
    if (tb) {
      // Tiempo del jugador en esta ronda de desempate; si se pasó del límite (con margen), no suma.
      const raw = Date.now() - (m.t0[pid] || m.tAt || Date.now());
      if (m.t0[pid] && raw > (tb.secs + 2.5) * 1000) ratio = 0;
      m.tt[pid] = Math.min(raw, tb.secs * 1000);
    }
    mine_.push(Math.round(BASE[tb ? tb.lv : r.lv] * ratio));
    m.score[pid] = mine_.reduce((a, b) => a + b, 0);
    const [a, b] = m.p;
    if (m.res[a].length >= m.seq.length && m.res[b].length >= m.seq.length) {
      const last = m.seq.length - 1;
      if (m.score[a] !== m.score[b]) finishMatch(r, m, m.score[a] > m.score[b] ? a : b, false);
      else if (last >= 11) finishMatch(r, m, Math.random() < .5 ? a : b, false); // seguro: nunca queda en bucle
      else if (last >= 6 && m.tt[a] != null && m.tt[b] != null && m.tt[a] !== m.tt[b]) finishMatch(r, m, m.tt[a] < m.tt[b] ? a : b, false); // empate de nuevo: gana el más rápido
      else {
        const k = m.seq.length;
        m.seq.push(TB_AREAS[Math.floor(Math.random() * TB_AREAS.length)]);
        m.tb = tbInfo(r, k); m.t0 = {}; m.tt = {}; m.tAt = Date.now();
      }
    }
    push(r);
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
    } else if (r.phase === 'torneo') {
      if (r.tn && settleTn(r)) push(r);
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