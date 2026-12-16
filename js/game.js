"use strict";
/* Reel Suspects — the TV runs the game; phones join with a room code and act as the controllers.
   Nothing is saved anywhere except optional photos, which stay in this browser. */

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const letters = s => Object.fromEntries([...s].map(c => [c, true]));
const ALL = SUSPECTS.map(([id, n, actor, title, year, kind, lv, f, g]) => ({ id, n, actor, title, year, kind, lv, f: letters(f), g: letters(g) }));
const BYID = Object.fromEntries(ALL.map(s => [s.id, s]));
const QBYID = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const QGROUPS = [...new Set(QUESTIONS.map(q => q.g))];

/* ---------- sound (TV) ---------- */
let ac;
const tone = (f, d, type = "sine", v = .15, when = 0) => { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d) } catch (e) { } };
const stampSnd = () => { tone(90, .25, "square", .12); tone(60, .35, "sine", .25) };
const yesSnd = () => { tone(660, .15, "triangle", .18); tone(990, .3, "triangle", .14, .1) };
const noSnd = () => { tone(220, .3, "sawtooth", .1); tone(165, .4, "sawtooth", .08, .12) };
const buzz = () => { tone(110, .7, "sawtooth", .18); tone(116, .7, "square", .08) };
const fanfare = () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .4, "triangle", .14, i * .13));
const blip = () => tone(660, .08, "square", .05);

/* ---------- screens ---------- */
const SCREENS = ["setup", "lobby", "game", "end", "photos", "join", "phone"];
let view = "setup";
function show(id) {
  view = id; document.body.dataset.view = id;
  SCREENS.forEach(s => $(s).classList.toggle("hide", s != id));
  document.querySelectorAll(".tvonly").forEach(e => e.classList.toggle("hide", id == "join" || id == "phone"));
  if (id != "game") $("reveal").classList.add("hide");
  if (typeof Music !== "undefined") Music.sync();
  broadcast();
}
$("fsBtn").onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }) } catch (e) { } };

/* ---------- music (TV): an original bouncy 60s-sitcom-style theme ----------
   Swinging walking bass, vibraphone melody, muted brass stabs and finger snaps.
   The 8-bar loop and the case-closed sting are rendered once into audio clips, then looped,
   so the beat stays steady even when the TV's browser is busy.
   Full volume on the menus, quieter under the game, silent on phones. */
const Music = (() => {
  let on = true; try { on = localStorage.getItem("reelsuspects-music") !== "0" } catch (e) { }
  const BPM = 138, BEAT = 60 / BPM, BAR = BEAT * 4, BARS = 8, LOOP = BAR * BARS, LOUD = .45, SOFT = .14;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // swung eighths: the off-beat lands two-thirds of the way through the beat
  const at = (bar, e) => bar * BAR + Math.floor(e / 2) * BEAT + (e % 2 ? BEAT * .64 : 0);
  const MEL = [ // eighth notes; 0 = rest, -1 = hold
    [76, 79, 81, 79, 76, -1, 72, -1], [69, 72, 76, -1, 74, 72, 69, -1],
    [74, 77, 81, -1, 79, 77, 74, -1], [79, -1, 77, 76, 74, -1, 71, -1],
    [76, 79, 84, -1, 83, 81, 79, -1], [81, -1, 79, 76, 73, -1, 76, -1],
    [77, 74, 77, 81, 79, 77, 74, 71], [72, -1, -1, -1, 0, 79, 72, 0]];
  const CH = [[60, 64, 67], [57, 60, 64], [62, 65, 69], [55, 59, 65], [60, 64, 67], [57, 61, 67], [62, 65, 69], [60, 64, 67]];
  const CH7b = [55, 59, 65]; // G7 for the second half of bar 7
  const BASS = [[36, 40, 43, 45], [45, 48, 52, 48], [38, 41, 45, 41], [43, 47, 50, 47], [36, 40, 43, 45], [45, 49, 52, 49], [38, 41, 43, 47], [36, 43, 36, 0]];
  function kit(c, out) {
    const nb = c.createBuffer(1, c.sampleRate * .2, c.sampleRate), a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    return {
      vibes(m, t, d, v) {
        const g = c.createGain(), trem = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 5.5; lg.gain.value = .25; lfo.connect(lg).connect(trem.gain); trem.gain.value = .75;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + d + .5);
        g.connect(trem).connect(out);
        [[1, 1], [4, .18], [2.76, .08]].forEach(([mul, amp]) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = hz(m) * mul; og.gain.value = amp; o.connect(og).connect(g); o.start(t); o.stop(t + d + .55) });
        lfo.start(t); lfo.stop(t + d + .55);
      },
      brass(notes, t, d, v) {
        const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 3;
        f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1800, t + .03); f.frequency.exponentialRampToValueAtTime(600, t + d);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d + .05);
        f.connect(g).connect(out);
        notes.forEach(m => [-6, 6].forEach(det => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(m + 12); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + d + .08) }));
      },
      bass(m, t, d) {
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700;
        o.type = "triangle"; o.frequency.value = hz(m);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .01); g.gain.exponentialRampToValueAtTime(.05, t + d * .9); g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d);
      },
      snap(t, v) {
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = 1.5;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .08); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .1);
      },
      brush(t, v) {
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; f.type = "highpass"; f.frequency.value = 6000;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .07);
      }
    };
  }
  function theme(c, out) {
    const k = kit(c, out);
    for (let bar = 0; bar < BARS; bar++) {
      // melody
      const mel = MEL[bar];
      mel.forEach((n, e) => { if (n > 0) { let len = 1; while (e + len < 8 && mel[e + len] === -1) len++; k.vibes(n, at(bar, e), BEAT * .5 * len, .3) } });
      // walking bass on the beats
      BASS[bar].forEach((m, b) => { if (m) k.bass(m, bar * BAR + b * BEAT, BEAT * .92) });
      // Charleston brass stabs: beat 1 and the "and" of 2
      const ch = CH[bar];
      k.brass(ch, at(bar, 0), BEAT * .3, .1);
      k.brass(bar == 6 ? CH7b : ch, at(bar, 3), BEAT * .35, .12);
      if (bar == 7) k.brass(ch, at(bar, 4), BEAT * 1.2, .14);
      // finger snaps on 2 and 4, swung brushes on the eighths
      k.snap(bar * BAR + BEAT, .5); k.snap(bar * BAR + 3 * BEAT, .5);
      for (let e = 0; e < 8; e++) k.brush(at(bar, e), e % 2 ? .05 : .09);
    }
  }
  function stingNotes(c, out) {
    const k = kit(c, out), t = .02;
    [72, 76, 79, 84].forEach((m, i) => k.vibes(m, t + i * .11, .3, .35));
    k.brass([60, 64, 67, 71], t + .46, .9, .2); k.bass(36, t + .46, .8); k.snap(t + .46, .6);
  }
  let ctx = null, clips = null, src = null, gain = null, want = 0, loading = null;
  function init() { if (ctx) return true; try { ctx = ac = ac || new AudioContext(); return true } catch (e) { return false } }
  async function render(len, fn, loop) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = ctx.sampleRate;
    const oc = new OAC(2, Math.ceil((len + 1.5) * sr), sr), o = oc.createGain(); o.connect(oc.destination); fn(oc, o);
    const r = await oc.startRendering(), n = Math.ceil(len * sr), b = ctx.createBuffer(2, loop ? n : r.length, sr);
    let peak = 0; const chans = [0, 1].map(ch => { const s = r.getChannelData(ch), d = b.getChannelData(ch); d.set(s.subarray(0, d.length)); if (loop) for (let i = n; i < s.length; i++) d[i - n] += s[i]; for (const x of d) peak = Math.max(peak, Math.abs(x)); return d });
    if (peak > 0) chans.forEach(d => { for (let i = 0; i < d.length; i++) d[i] *= .9 / peak });
    return b;
  }
  function ready() {
    if (!init()) return Promise.resolve(false);
    if (!loading) loading = Promise.all([render(LOOP, theme, true), render(1.6, stingNotes, false)]).then(([t, s]) => { clips = { t, s }; return true }).catch(() => false);
    return loading;
  }
  // Fade to the volume this screen wants: loud on menus, soft in the game, off on phones.
  function level(v) {
    want = on ? v : 0;
    if (!want) { if (src) { const s = src, g = gain, t = ctx.currentTime; src = gain = null; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .4); s.stop(t + .45) } catch (e) { } } return }
    ready().then(ok => {
      if (!ok || !want) return; try { ctx.resume() } catch (e) { }
      const t = ctx.currentTime;
      if (!src) { src = ctx.createBufferSource(); src.buffer = clips.t; src.loop = true; gain = ctx.createGain(); gain.gain.setValueAtTime(0, t); src.connect(gain).connect(ctx.destination); src.start(t + .05) }
      gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(want, t + .5);
    });
  }
  const forView = v => ["setup", "lobby", "end", "photos"].includes(v) ? LOUD : v == "game" ? SOFT : 0;
  function sync() { level(forView(view)) }
  function sting() {
    if (!on) return;
    ready().then(ok => { if (!ok) return; try { ctx.resume() } catch (e) { } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips.s; g.gain.value = .5; s.connect(g).connect(ctx.destination); s.start() });
  }
  function set(v) { on = v; try { localStorage.setItem("reelsuspects-music", v ? "1" : "0") } catch (e) { } sync(); label() }
  function label() { const b = $("musicBtn"); if (b) { b.textContent = on ? "♪ Music on" : "♪ Music off"; b.setAttribute("aria-pressed", on) } }
  return { sync, sting, set, label, ready, get on() { return on }, get clips() { return clips } };
})();
$("musicBtn").onclick = () => Music.set(!Music.on);
Music.label();
// Browsers only allow sound after a tap or click, so the theme starts on the first one.
document.addEventListener("pointerdown", () => Music.sync());
document.addEventListener("keydown", () => Music.sync());


/* ---------- photos ----------
   A photo for a character can come from this browser (added on the Photos screen)
   or from the repo (img/suspects/<id>.jpg). Otherwise the cartoon face shows. */
const PKEY = "reelsuspects-photos";
let PHOTOS = {}; try { PHOTOS = JSON.parse(localStorage.getItem(PKEY) || "{}") || {} } catch (e) { PHOTOS = {} }
function savePhotos() { try { localStorage.setItem(PKEY, JSON.stringify(PHOTOS)); return true } catch (e) { return false } }
const photoSrc = (id, local = true) => (local && PHOTOS[id]) || `img/suspects/${id}.jpg`;
// Cartoon face with the photo layered on top; if the photo can't load it's removed and the cartoon shows.
const mug = (id, num, local = true) => `<div class="mug">${Faces.svg(id)}<img class="photo" alt="" loading="lazy" src="${esc(photoSrc(id, local))}">${num ? `<span class="no">No. ${String(num).padStart(2, "0")}</span>` : ""}</div>`;
const wirePhotos = el => el.querySelectorAll("img.photo").forEach(img => { if (img.complete && !img.naturalWidth) img.remove(); else img.addEventListener("error", () => img.remove(), { once: true }) });

/* ---------- setup ---------- */
const DIFF = {
  Easy: { lv: 1, n: 16, t: 0, note: "16 suspects everyone knows. No clock." },
  Medium: { lv: 2, n: 24, t: 0, note: "24 suspects, a few less obvious. No clock." },
  Hard: { lv: 3, n: 24, t: 25, note: "24 suspects including deep cuts, and 25 seconds to pick a question." },
};
const cfg = { diff: "Medium", rounds: 5 };
function chips(el, list, key, label = x => x) {
  $(el).innerHTML = list.map(v => `<button type="button" data-v="${esc(v)}" aria-pressed="${cfg[key] == v}">${esc(label(v))}</button>`).join("");
  $(el).onclick = e => { const b = e.target.closest("button"); if (!b) return; cfg[key] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; chips(el, list, key, label); $("diffNote").textContent = DIFF[cfg.diff].note };
}
chips("diffs", Object.keys(DIFF), "diff");
chips("rcount", [3, 5, 7], "rounds", v => v + " cases");
$("diffNote").textContent = DIFF[cfg.diff].note;
try { const s = JSON.parse(localStorage.getItem("reelsuspects-teams") || "null"); if (Array.isArray(s)) { $("tA").value = s[0] || $("tA").value; $("tB").value = s[1] || $("tB").value } } catch (e) { }
const teamNames = () => { const n = [$("tA").value.trim() || "Team 1", $("tB").value.trim() || "Team 2"]; try { localStorage.setItem("reelsuspects-teams", JSON.stringify(n)) } catch (e) { } return n };

/* ---------- peer-to-peer link (PeerJS), same approach as Reel Smart ----------
   The free PeerJS service only introduces phones to the TV; after that they talk directly.
   Self-hosted broker or local testing: ?peerhost=HOST&peerport=PORT&peerpath=/&peersecure=0 */
function peerOpts() {
  const u = new URLSearchParams(location.search), o = { debug: 0 };
  if (u.get("peerhost")) { o.host = u.get("peerhost"); o.port = +(u.get("peerport") || 443); o.path = u.get("peerpath") || "/"; o.secure = u.get("peersecure") !== "0" }
  return o;
}
const PEERPFX = "reelsuspects-tv-";
const peerOK = () => typeof window.Peer === "function";
const myKey = (() => { try { let k = localStorage.getItem("reelsuspects-k"); if (!k) { k = Math.random().toString(36).slice(2, 12); localStorage.setItem("reelsuspects-k", k) } return k } catch (e) { return Math.random().toString(36).slice(2, 12) } })();
const joinLink = code => location.origin + location.pathname + "?join=" + code;

/* ---------- TV: room ---------- */
let H = null;   // room: { code, peer, conns: Map(key→conn), players: Map(key→{k,n,team,on}) }
const CODECH = "ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 4 }, () => CODECH[Math.random() * CODECH.length | 0]).join("");
const pname = k => (H && H.players.get(k) || {}).n || "";
const members = t => H ? [...H.players.values()].filter(p => p.team === t && p.on).map(p => p.k) : [];
function closeRoom() {
  const h = H; H = null; if (!h) return;
  for (const c of h.conns.values()) { try { c.send({ t: "state", st: { phase: "closed" } }) } catch (e) { } }
  setTimeout(() => { try { h.peer.destroy() } catch (e) { } }, 400);
}
addEventListener("pagehide", () => { if (H) closeRoom() });
function setupWarn(t) { const w = $("setupWarn"); w.textContent = t; w.classList.toggle("hide", !t) }

$("startPhones").onclick = () => {
  setupWarn("");
  if (H) { show("lobby"); renderLobby(); return }
  if (!peerOK()) { setupWarn("Couldn't load the phone connection. Check your internet connection and reload."); return }
  const btn = $("startPhones"), label = btn.innerHTML; btn.disabled = true; btn.textContent = "Opening the lobby…";
  let tries = 0;
  const attempt = () => {
    const code = newCode(), peer = new window.Peer(PEERPFX + code.toLowerCase(), peerOpts());
    let opened = false;
    peer.on("open", () => {
      opened = true; btn.disabled = false; btn.innerHTML = label;
      H = { code, peer, conns: new Map(), players: new Map() };
      $("roomCode").textContent = code; $("siteUrl").textContent = (location.host + location.pathname).replace(/index\.html$/, "");
      try { const qr = qrcode(0, "M"); qr.addData(joinLink(code)); qr.make(); $("joinQR").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }) } catch (e) { }
      show("lobby"); renderLobby();
    });
    peer.on("connection", conn => {
      conn.on("data", d => onPhoneMsg(conn, d));
      conn.on("close", () => { if (!H || H.peer !== peer) return; for (const [k, c] of H.conns) if (c === conn) { H.conns.delete(k); syncPlayers() } });
    });
    peer.on("disconnected", () => { if (H && H.peer === peer) { try { peer.reconnect() } catch (e) { } } });
    peer.on("error", err => {
      if (!opened && err && err.type === "unavailable-id" && tries++ < 5) { peer.destroy(); attempt(); return }
      if (!opened) { btn.disabled = false; btn.innerHTML = label; peer.destroy(); setupWarn("Couldn't open a lobby. Check your internet connection and try again.") }
    });
  };
  attempt();
};
function syncPlayers() {
  if (!H) return;
  for (const p of H.players.values()) p.on = H.conns.has(p.k) && H.conns.get(p.k).open !== false;
  if (view == "lobby") renderLobby();
  if (view == "game" && S && S.phase != "solved" && S.actor && !H.conns.has(S.actor)) { S.actor = nextOf(S.turn); S.aid++; render(); return }
  broadcast();
}
function renderLobby() {
  if (!H) return;
  const [a, b] = teamNames(); $("rnA").textContent = a; $("rnB").textContent = b;
  const list = t => [...H.players.values()].filter(p => p.team === t).map(p => `<span class="chip${p.on ? "" : " off"}">${esc(p.n)}</span>`).join("") || '<span class="note">No one yet</span>';
  $("rlA").innerHTML = list(0); $("rlB").innerHTML = list(1);
  const nA = members(0).length, nB = members(1).length;
  $("lobbyNote").textContent = !nA && !nB ? "Waiting for players… pick a team on your phone." : !nA || !nB ? "Each team needs at least one player." : `${nA + nB} detectives in. Start when everyone's here.`;
  $("hostGo").disabled = !(nA && nB);
}
$("shuffleBtn").onclick = () => { if (!H) return; shuffle([...H.players.values()].filter(p => p.on)).forEach((p, i) => p.team = i % 2); renderLobby(); broadcast() };
$("lobbyExit").onclick = () => { closeRoom(); show("setup") };
$("hostGo").onclick = () => startGame("phones");
$("startSolo").onclick = () => { if (H) closeRoom(); startGame("solo") };

function onPhoneMsg(conn, d) {
  if (!H || !d || typeof d !== "object") return;
  const k = String(d.k || "").slice(0, 20); if (!k) return;
  if (d.t === "hello") {
    const n = String(d.name || "Player").trim().slice(0, 18) || "Player";
    const old = H.conns.get(k); if (old && old !== conn) { try { old.close() } catch (e) { } }
    H.conns.set(k, conn);
    const pl = H.players.get(k);
    if (pl) pl.n = n; else { const a = [...H.players.values()].filter(p => p.team === 0).length, b = [...H.players.values()].filter(p => p.team === 1).length; H.players.set(k, { k, n, team: a <= b ? 0 : 1, on: true }) }
    syncPlayers(); return;
  }
  const pl = H.players.get(k); if (!pl || H.conns.get(k) !== conn) return;
  if (d.t === "team" && (d.team === 0 || d.team === 1) && (view == "lobby" || view == "setup")) { pl.team = d.team; syncPlayers(); return }
  if (view == "game" && S && d.aid === S.aid && S.actor === k) {
    if (d.t === "ask" && S.phase == "ask") ask(String(d.q || ""));
    else if (d.t === "accuseMode" && (S.phase == "ask" || S.phase == "decide")) accuseMode();
    else if (d.t === "end" && S.phase == "decide") endTurn();
    else if (d.t === "cancel" && S.phase == "accuse") cancelAccuse();
    else if (d.t === "accuse" && S.phase == "accuse") { const i = S.board.findIndex(s => s.id === d.id); if (i >= 0) accuse(i) }
  }
}

/* ---------- TV: the game ---------- */
let S = null, timer = null, clockAid = -1;
function startGame(mode) {
  const names = teamNames(), old = S && S.mode == mode ? S.teams : null;
  S = { mode, teams: names.map((n, i) => ({ n, s: 0, r: old ? old[i].r : 0 })), rounds: cfg.rounds, ri: -1, aid: 0, used: new Set() };
  $("nA").textContent = names[0]; $("nB").textContent = names[1]; $("sA").textContent = 0; $("sB").textContent = 0;
  show("game"); nextRound();
}
const phones = () => S && S.mode == "phones" && H;
// Rotate through each team's players so everyone gets a turn.
function nextOf(t) { if (!phones()) return null; const m = members(t); if (!m.length) return null; const k = m[S.teams[t].r % m.length]; S.teams[t].r++; return k }
// A lineup of distinct characters where no two give exactly the same answers to every question.
function buildBoard() {
  const D = DIFF[cfg.diff], pool = ALL.filter(s => s.lv <= D.lv);
  let best = null;
  for (let tries = 0; tries < 300; tries++) {
    const b = shuffle(pool).slice(0, D.n), sig = b.map(s => QUESTIONS.map(q => q.t(s, b) ? 1 : 0).join(""));
    if (new Set(sig).size == b.length) return b;
    best = b;
  }
  return best;
}
const left = () => S.board.length - S.cleared.size;
const worth = () => 4 + left();     // 5 points plus one for every other suspect still standing
function setPhase(p, actor = S.actor, note = "") { S.phase = p; S.actor = actor; S.note = note; S.aid++; render() }
function nextRound() {
  S.ri++; if (S.ri >= S.rounds) return endGame();
  S.board = buildBoard();
  const fresh = S.board.map((s, i) => i).filter(i => !S.used.has(S.board[i].id));
  S.cul = (fresh.length ? fresh : S.board.map((s, i) => i))[Math.random() * (fresh.length || S.board.length) | 0];
  S.used.add(S.board[S.cul].id);
  S.cleared = new Set(); S.asked = []; S.last = null; S.turn = S.ri % 2; S.solver = null;
  $("reveal").classList.add("hide");
  $("board").innerHTML = S.board.map((s, i) => `<button type="button" class="card" data-i="${i}" aria-label="${esc(s.n + ", played by " + s.actor + ", " + s.title)}">${mug(s.id, i + 1)}<span class="plate"><b>${esc(s.n)}</b><small>${esc(s.actor)}</small><small class="ttl">${esc(s.title)} (${s.year})</small></span><span class="stampx" aria-hidden="true">Cleared</span></button>`).join("");
  $("board").dataset.n = S.board.length;
  wirePhotos($("board"));
  setPhase("ask", nextOf(S.turn), `Case ${S.ri + 1}: a new lineup.`);
}
function ask(qid) {
  const q = QBYID[qid]; if (!q || S.phase != "ask" || S.asked.some(a => a.id == qid)) return;
  const cul = S.board[S.cul], yes = !!q.t(cul, S.board), cut = [];
  S.board.forEach((s, i) => { if (!S.cleared.has(i) && !!q.t(s, S.board) !== yes) { S.cleared.add(i); cut.push(i) } });
  S.asked.push({ id: qid, yes, cut: cut.length, team: S.turn });
  S.last = { q: q.q, yes, cut: cut.length, team: S.turn };
  yes ? yesSnd() : noSnd(); if (cut.length) setTimeout(stampSnd, 250);
  setPhase("decide", S.actor);
}
function accuseMode() { if (S.phase == "ask" || S.phase == "decide") { S.prevPhase = S.phase; setPhase("accuse", S.actor) } }
function cancelAccuse() { if (S.phase == "accuse") setPhase(S.prevPhase || "ask", S.actor) }
function endTurn(note = "") { S.turn = 1 - S.turn; setPhase("ask", nextOf(S.turn), note) }
function accuse(i) {
  if (S.phase != "accuse" || S.cleared.has(i)) return;
  const t = S.teams[S.turn], s = S.board[i];
  if (i === S.cul) { const pts = worth(); t.s += pts; S.solver = { team: S.turn, pts, who: S.actor ? pname(S.actor) : "" }; Music.sting(); setPhase("solved", null); showReveal(); return }
  S.cleared.add(i); t.s = Math.max(0, t.s - 5); buzz(); setTimeout(stampSnd, 200);
  S.last = { q: `Accused ${s.n}`, yes: false, cut: 1, team: S.turn, wrong: true };
  endTurn(`Wrong! ${s.n} didn't do it. ${t.n} lose 5 points.`);
}
function giveUp() { S.solver = { team: null, pts: 0 }; setPhase("solved", null); showReveal() }
function showReveal() {
  const s = S.board[S.cul], sv = S.solver;
  $("revCard").innerHTML = `<div class="card big">${mug(s.id, S.cul + 1)}<span class="plate"><b>${esc(s.n)}</b><small>${esc(s.actor)}</small><small class="ttl">${esc(s.title)} (${s.year})</small></span></div>`;
  wirePhotos($("revCard"));
  $("revKicker").textContent = sv.team == null ? "Case unsolved" : "Case closed";
  $("revT").textContent = sv.team == null ? `It was ${s.n}.` : `${S.teams[sv.team].n} cracked it!`;
  $("revP").textContent = sv.team == null ? `Played by ${s.actor} in ${s.title}.` : `${sv.who ? sv.who + " named " : "It was "}${s.n}, played by ${s.actor}. +${sv.pts} points with ${S.board.length - S.cleared.size - 1} other suspect${S.board.length - S.cleared.size - 1 == 1 ? "" : "s"} still in the lineup.`;
  $("revCtrls").innerHTML = `<button type="button" data-a="next">${S.ri + 1 < S.rounds ? "Next case" : "Final scores →"}</button>`;
  $("reveal").classList.remove("hide");
  setTimeout(() => { const b = $("revCtrls").querySelector("button"); b && b.focus() }, 50);
}
$("revCtrls").onclick = e => { if (e.target.closest("[data-a=next]")) nextRound() };

function render() {
  if (!S || view != "game") return;
  const P = S.phase, t = S.teams, ph = phones(), who = S.actor ? pname(S.actor) : "";
  $("sA").textContent = t[0].s; $("sB").textContent = t[1].s;
  $("teamA").classList.toggle("on", P != "solved" && S.turn === 0); $("teamB").classList.toggle("on", P != "solved" && S.turn === 1);
  $("caseNo").textContent = `Case ${S.ri + 1} of ${S.rounds}`; $("leftN").textContent = left();
  [...$("board").children].forEach((c, i) => { c.classList.toggle("out", S.cleared.has(i)); c.disabled = P != "accuse" || S.cleared.has(i); c.classList.toggle("pick", P == "accuse" && !S.cleared.has(i)) });
  $("board").classList.toggle("accusing", P == "accuse");
  const tn = t[S.turn].n;
  let turn = "";
  if (P == "ask") turn = `<b>${esc(tn)}</b>${who ? `<span>${esc(who)}, ask a question on your phone</span>` : "<span>Ask a question</span>"}`;
  else if (P == "decide") turn = `<b>${esc(tn)}</b><span>${who ? esc(who) + ": a" : "A"}ccuse someone (worth ${worth()}) or end your turn</span>`;
  else if (P == "accuse") turn = `<b>${esc(tn)}</b><span>${who ? esc(who) + " is choosing a suspect" : "Tap the suspect you're accusing"}…</span>`;
  else turn = "<b>Case closed</b>";
  $("turn").innerHTML = (S.note ? `<em>${esc(S.note)}</em>` : "") + turn;
  const L = S.last;
  $("lastq").classList.toggle("hide", !L);
  if (L) {
    $("lastQText").textContent = L.wrong ? L.q : `${t[L.team].n}: ${L.q}`;
    $("lastAns").textContent = L.wrong ? "Wrong" : L.yes ? "Yes" : "No"; $("lastAns").className = "ans " + (L.yes ? "yes" : "no");
    $("lastCut").textContent = L.wrong ? "" : L.cut ? `${L.cut} suspect${L.cut == 1 ? "" : "s"} cleared` : "Nobody cleared that time";
  }
  const btn = (id, txt, cls = "") => `<button type="button" class="${cls}" data-a="${id}">${esc(txt)}</button>`;
  $("ctrls").innerHTML = P == "ask" ? btn("accuse", `Accuse now (worth ${worth()})`, "red")
    : P == "decide" ? btn("accuse", `Accuse (worth ${worth()})`, "red") + btn("end", "End turn", "alt")
    : P == "accuse" ? btn("cancel", "Cancel", "alt") : "";
  if (P != "solved") $("ctrls").innerHTML += btn("giveup", "Reveal & skip case", "ghost");
  const asked = Object.fromEntries(S.asked.map(a => [a.id, a]));
  $("qlist").innerHTML = (P == "ask" && !ph ? "" : `<p class="note qhint">${ph ? "Questions (players pick on their phones; tap here to ask for them)" : "Questions asked"}</p>`) +
    QGROUPS.map(g => `<div class="qg"><h4>${esc(g)}</h4>${QUESTIONS.filter(q => q.g == g).map(q => { const a = asked[q.id]; return `<button type="button" class="qb${a ? " done " + (a.yes ? "y" : "n") : ""}" data-q="${q.id}" ${a || P != "ask" ? "disabled" : ""}><span>${esc(q.q)}</span>${a ? `<i>${a.yes ? "Yes" : "No"}</i>` : ""}</button>` }).join("")}</div>`).join("");
  if (P == "ask" && DIFF[cfg.diff].t) { if (clockAid != S.aid) startClock() } else stopClock();
  broadcast();
}
$("ctrls").onclick = e => {
  const a = (e.target.closest("[data-a]") || {}).dataset?.a; if (!a || !S) return;
  if (a == "accuse") accuseMode()
  else if (a == "end") endTurn();
  else if (a == "cancel") cancelAccuse();
  else if (a == "giveup") giveUp();
};
$("qlist").onclick = e => { const b = e.target.closest("[data-q]"); if (b && !b.disabled) ask(b.dataset.q) };
$("board").onclick = e => { const c = e.target.closest(".card"); if (c && S && S.phase == "accuse") accuse(+c.dataset.i) };
function stopClock() { clearInterval(timer); timer = null; clockAid = -1; $("clock").classList.add("hide") }
function startClock() {
  stopClock(); clockAid = S.aid; let n = DIFF[cfg.diff].t; const c = $("clock"), aid = S.aid;
  c.classList.remove("hide", "low"); c.textContent = n; S.clockEnd = Date.now() + n * 1000;
  timer = setInterval(() => { if (S.aid != aid) return stopClock(); n--; c.textContent = n; c.classList.toggle("low", n <= 5); if (n <= 5 && n > 0) blip(); if (n <= 0) { stopClock(); buzz(); endTurn(`Time's up for ${S.teams[S.turn].n}.`) } }, 1000);
}
function endGame() {
  stopClock(); $("reveal").classList.add("hide");
  const [a, b] = S.teams; S.win = a.s == b.s ? null : a.s > b.s ? 0 : 1;
  $("endT").textContent = S.win == null ? "It's a tie!" : `${S.teams[S.win].n} win!`;
  $("endP").textContent = `${a.n} ${a.s} · ${b.n} ${b.s}`;
  $("endCtrls").innerHTML = '<button type="button" data-a="again">Play again</button><button type="button" class="alt" data-a="home">Change settings</button>';
  Music.sting(); show("end");
}
$("endCtrls").onclick = e => {
  const a = (e.target.closest("[data-a]") || {}).dataset?.a;
  if (a == "again") { if (phones()) { show("lobby"); renderLobby() } else startGame("solo") }
  else if (a == "home") show("setup");
};

/* ---------- TV → phones ---------- */
function broadcast() { if (!H) return; for (const [k, c] of H.conns) { try { c.send({ t: "state", st: stateFor(k) }) } catch (e) { } } }
function stateFor(k) {
  const pl = H.players.get(k), my = pl ? pl.team : null, inGame = S && (view == "game" || view == "end");
  const names = inGame ? S.teams.map(t => t.n) : teamNames();
  const st = { phase: view == "photos" ? "setup" : view, my, teams: names.map((n, i) => ({ n, s: inGame ? S.teams[i].s : 0 })), note: "" };
  if (view == "game" && S) {
    const P = S.phase;
    st.gp = P; st.aid = S.aid; st.caseNo = `Case ${S.ri + 1} of ${S.rounds}`; st.left = left(); st.worth = worth(); st.turn = S.turn;
    st.board = S.board.map((s, i) => [s.id, S.cleared.has(i) ? 1 : 0]);
    st.asked = S.asked.map(a => [a.id, a.yes ? 1 : 0]);
    st.last = S.last; st.extra = S.note;
    if (S.actor === k && P == "ask") st.act = "ask";
    if (S.actor === k && P == "decide") st.act = "decide";
    if (S.actor === k && P == "accuse") st.act = "accuse";
    if (S.actor === k && P == "ask" && S.clockEnd && DIFF[cfg.diff].t) st.clock = DIFF[cfg.diff].t;
    const tn = S.teams[S.turn].n, who = S.actor ? pname(S.actor) : tn;
    st.note = P == "solved" ? "" : P == "ask" ? `${who} is asking for ${tn}.` : P == "decide" ? `${who} is deciding whether to accuse.` : `${who} is making an accusation!`;
    if (P == "solved") { const s = S.board[S.cul], sv = S.solver; st.culprit = s.id; st.note = sv.team == null ? "Nobody solved it." : sv.team === my ? `Your team solved it! +${sv.pts}` : `${S.teams[sv.team].n} solved it.` }
  }
  if (view == "end" && S) st.note = S.win == null ? "It's a tie!" : my === S.win ? "Your team wins!" : `${S.teams[S.win].n} win.`;
  return st;
}

/* ---------- photos screen (TV) ---------- */
let phoTarget = null;
$("photosTop").onclick = () => { show("photos"); renderPhotos() };
$("phoBack").onclick = () => show("setup");
$("phoFind").oninput = () => renderPhotos();
function phoWarn(t) { const w = $("phoWarn"); w.textContent = t; w.classList.toggle("hide", !t) }
function renderPhotos() {
  const f = $("phoFind").value.trim().toLowerCase();
  const list = ALL.filter(s => !f || (s.n + " " + s.actor + " " + s.title).toLowerCase().includes(f));
  $("phoGrid").innerHTML = list.map(s => `<div class="pho" data-id="${s.id}">${mug(s.id)}<div class="phoinfo"><b>${esc(s.n)}</b><small>${esc(s.actor)} · ${esc(s.title)}</small>
    <div class="row"><button type="button" class="alt sm" data-p="up">Upload</button>${PHOTOS[s.id] ? '<button type="button" class="alt sm" data-p="rm">Remove</button>' : ""}</div>
    <form class="row link" data-p="link"><input placeholder="Paste image link" aria-label="Image link for ${esc(s.n)}" inputmode="url"><button class="sm">Save</button></form></div></div>`).join("") || '<p class="note">No characters match.</p>';
  wirePhotos($("phoGrid"));
}
$("phoGrid").addEventListener("click", e => {
  const b = e.target.closest("[data-p]"), box = e.target.closest(".pho"); if (!b || !box || b.tagName == "FORM") return;
  const id = box.dataset.id;
  if (b.dataset.p == "up") { phoTarget = id; $("phoFile").value = ""; $("phoFile").click() }
  if (b.dataset.p == "rm") { delete PHOTOS[id]; savePhotos(); renderPhotos() }
});
$("phoGrid").addEventListener("submit", e => {
  e.preventDefault(); const box = e.target.closest(".pho"), v = e.target.querySelector("input").value.trim();
  if (!box || !v) return;
  if (!/^https?:\/\//i.test(v)) { phoWarn("That doesn't look like a web link. It should start with https://"); return }
  phoWarn(""); PHOTOS[box.dataset.id] = v; if (!savePhotos()) phoWarn("Couldn't save. This browser's storage is full."); renderPhotos();
});
$("phoFile").onchange = () => {
  const file = $("phoFile").files[0], id = phoTarget; if (!file || !id) return;
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    // Square-crop to 320px so dozens of photos fit in the browser's storage.
    const c = document.createElement("canvas"), N = 320, s = Math.min(img.width, img.height);
    c.width = c.height = N; c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 3, s, s, 0, 0, N, N);
    URL.revokeObjectURL(url); const prev = PHOTOS[id]; PHOTOS[id] = c.toDataURL("image/jpeg", .82);
    if (!savePhotos()) { if (prev) PHOTOS[id] = prev; else delete PHOTOS[id]; phoWarn("Couldn't save. This browser's storage is full; remove a few photos first.") } else phoWarn("");
    renderPhotos();
  };
  img.onerror = () => { URL.revokeObjectURL(url); phoWarn("That file couldn't be read as an image.") };
  img.src = url;
};

/* ---------- phone controller ---------- */
let P = null;
$("toJoin").onclick = () => { show("join"); try { $("jname").value = localStorage.getItem("reelsuspects-name") || "" } catch (e) { } $("jname").focus() };
$("joinTop").onclick = () => $("toJoin").click();
$("joinBack").onclick = () => show("setup");
$("jcode").oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "") };
$("joinForm").onsubmit = e => {
  e.preventDefault(); const w = $("joinWarn"); w.classList.add("hide");
  const fail = t => { w.textContent = t; w.classList.remove("hide") };
  const name = $("jname").value.trim().slice(0, 18), code = $("jcode").value.trim().toUpperCase();
  if (!name || code.length !== 4) return fail("Enter your name and the 4-letter code on the TV.");
  if (!peerOK()) return fail("Couldn't load the connection. Check your internet and reload.");
  try { localStorage.setItem("reelsuspects-name", name) } catch (e) { }
  const btn = $("joinBtn"); btn.disabled = true; btn.textContent = "Joining…";
  phoneConnect(name, code, ok => {
    btn.disabled = false; btn.textContent = "Join";
    if (!ok) return fail(`Can't find room ${code}. Check the code on the TV, and that the TV is on the lobby screen.`);
    $("phCode").textContent = "Room " + code; $("phName").textContent = name; show("phone"); renderPhone();
  });
};
function phoneConnect(name, code, done) {
  if (P && P.peer) { try { P.peer.destroy() } catch (e) { } }
  const peer = new window.Peer(peerOpts());
  P = { name, code, peer, conn: null, st: P && P.code === code ? P.st : null, sig: "", lost: false, pend: null };
  let settled = false; const settle = ok => { if (!settled) { settled = true; clearTimeout(to); done && done(ok) } };
  const to = setTimeout(() => { settle(false); try { peer.destroy() } catch (e) { } }, 12000);
  peer.on("open", () => {
    const conn = peer.connect(PEERPFX + code.toLowerCase(), { reliable: true }); P.conn = conn;
    conn.on("open", () => { conn.send({ t: "hello", k: myKey, name }); settle(true) });
    conn.on("data", d => { if (!P || P.conn !== conn || !d || d.t !== "state" || !d.st) return; const prevAct = P.st && P.st.act; P.st = d.st; P.lost = false; if (d.st.act && d.st.act !== prevAct) { try { navigator.vibrate && navigator.vibrate(80) } catch (e) { } } renderPhone() });
    conn.on("close", () => { if (P && P.conn === conn && (!P.st || P.st.phase !== "closed")) { P.lost = true; P.sig = ""; renderPhone() } });
  });
  peer.on("error", err => { if (err && err.type === "peer-unavailable") { settle(false); try { peer.destroy() } catch (e) { } } else if (!settled) settle(false); else if (P) { P.lost = true; P.sig = ""; renderPhone() } });
}
$("phLeave").onclick = () => { if (P) { try { P.conn && P.conn.close() } catch (e) { } try { P.peer.destroy() } catch (e) { } } P = null; show("setup") };
const send = m => { try { P.conn.send(Object.assign({ k: myKey, aid: P.st && P.st.aid }, m)); return true } catch (e) { return false } };
let phClock = null;
function renderPhone() {
  if (!P) return; const st = P.st, b = $("phBody");
  const msg = (t, s) => `<div class="pmsg">${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</div>`;
  const myT = st && st.my != null && st.teams ? st.teams[st.my] : null;
  $("phScore").textContent = myT ? `${myT.n}: ${myT.s}` : "";
  if (P.lost) { P.sig = ""; b.innerHTML = msg("Lost connection to the TV.", "Tap Reconnect. Your team keeps its points.") + '<button class="go" id="reconn">Reconnect</button>'; return }
  if (!st) { P.sig = ""; b.innerHTML = msg("Connecting…", "Looking for the game on the TV."); return }
  if (st.phase == "closed") { P.sig = ""; b.innerHTML = msg("The host closed the game.", "Tap Leave to join another."); return }
  const sig = [st.phase, st.gp || "", st.act || "", st.aid || 0, st.left || 0, st.my, P.pend || "", st.phase == "lobby" || st.phase == "setup" ? st.teams.map(t => t.n).join("|") : ""].join("~");
  if (sig === P.sig && b.children.length) { const n = $("pnote"); if (n) n.textContent = st.note || ""; return }
  P.sig = sig; clearInterval(phClock);
  if (st.phase == "lobby" || st.phase == "setup") {
    b.innerHTML = msg("You're in, detective!", "Pick your team, then watch the TV.") + `<div class="teampick">${st.teams.map((t, i) => `<button data-team="${i}" aria-pressed="${st.my === i}">${esc(t.n)}</button>`).join("")}</div>`;
    return;
  }
  if (st.phase == "end") { b.innerHTML = msg(st.note, st.teams.map(t => `${t.n} ${t.s}`).join(" · ")); return }
  if (st.phase != "game") { b.innerHTML = msg("Watch the TV.", ""); return }
  const head = `<div class="phhead"><span>${esc(st.caseNo)}</span><span><b>${st.left}</b> suspects left</span></div>`;
  const L = st.last, last = L ? `<div class="plast"><span>${esc(L.wrong ? L.q : (st.teams[L.team] ? st.teams[L.team].n + ": " : "") + L.q)}</span><b class="${L.yes ? "yes" : "no"}">${L.wrong ? "Wrong" : L.yes ? "Yes" : "No"}</b></div>` : "";
  const live = st.board.filter(x => !x[1]).map(x => BYID[x[0]]).filter(Boolean);
  const mini = (s, pick) => `<${pick ? 'button type="button"' : "div"} class="mcard${pick ? " pick" : ""}" data-id="${s.id}">${mug(s.id, 0, false)}<span><b>${esc(s.n)}</b><small>${esc(s.actor)} · ${esc(s.title)}</small></span></${pick ? "button" : "div"}>`;
  const lineup = pick => `<div class="mgrid">${live.map(s => mini(s, pick)).join("")}</div>`;
  if (st.gp == "solved") { const s = BYID[st.culprit]; b.innerHTML = head + `<div class="pmsg"><span id="pnote">${esc(st.note)}</span><small>It was…</small></div>` + (s ? `<div class="mgrid one">${mini(s)}</div>` : "") + msg("", "Next case starts on the TV."); wirePhotos(b); return }
  if (st.act == "ask") {
    const asked = Object.fromEntries(st.asked);
    b.innerHTML = head + `<p class="msg" id="pnote">Your turn! Pick a question.</p>` + (st.clock ? `<div class="clock pclock" id="pclock">${st.clock}</div>` : "") +
      QGROUPS.map(g => `<div class="qg"><h4>${esc(g)}</h4>${QUESTIONS.filter(q => q.g == g).map(q => `<button type="button" class="qb${q.id in asked ? " done " + (asked[q.id] ? "y" : "n") : ""}" data-q="${q.id}" ${q.id in asked ? "disabled" : ""}><span>${esc(q.q)}</span>${q.id in asked ? `<i>${asked[q.id] ? "Yes" : "No"}</i>` : ""}</button>`).join("")}</div>`).join("") +
      `<button type="button" class="red wide" data-act="accuseMode">Skip the question and accuse now (worth ${st.worth})</button>`;
    if (st.clock) { let n = st.clock; phClock = setInterval(() => { n--; const c = $("pclock"); if (!c || n < 0) return clearInterval(phClock); c.textContent = n; c.classList.toggle("low", n <= 5) }, 1000) }
    return;
  }
  if (st.act == "decide") {
    b.innerHTML = head + last + `<p class="msg" id="pnote">Know who did it?</p><div class="row"><button type="button" class="red" style="flex:1" data-act="accuseMode">Accuse (worth ${st.worth})</button><button type="button" class="alt" style="flex:1;min-height:56px" data-act="end">End turn</button></div><p class="note" style="text-align:center">A wrong accusation costs 5 points.</p>` + lineup(false);
    wirePhotos(b); return;
  }
  if (st.act == "accuse") {
    if (P.pend && BYID[P.pend]) { const s = BYID[P.pend]; b.innerHTML = head + `<p class="msg">Accuse ${esc(s.n)}?</p><div class="mgrid one">${mini(s)}</div><div class="row"><button type="button" class="red" style="flex:1" data-act="confirm">Yes, it was them</button><button type="button" class="alt" style="flex:1;min-height:56px" data-act="unpick">Back</button></div>`; wirePhotos(b); return }
    b.innerHTML = head + `<p class="msg" id="pnote">Tap your suspect.</p>` + lineup(true) + `<button type="button" class="alt wide" data-act="cancel">Cancel</button>`;
    wirePhotos(b); return;
  }
  b.innerHTML = head + last + `<div class="pmsg"><span id="pnote">${esc(st.note || "Watch the TV.")}</span><small>Talk it over with your team.</small></div>` + lineup(false);
  wirePhotos(b);
}
$("phBody").addEventListener("click", e => {
  if (!P) return;
  if (e.target.id == "reconn") { e.target.disabled = true; e.target.textContent = "Reconnecting…"; const { name, code } = P; phoneConnect(name, code, ok => { if (!ok && P) { P.lost = true; renderPhone() } }); return }
  const tb = e.target.closest("[data-team]"); if (tb) { send({ t: "team", team: +tb.dataset.team }); return }
  const q = e.target.closest("[data-q]"); if (q && !q.disabled) { send({ t: "ask", q: q.dataset.q }); $("phBody").innerHTML = '<div class="pmsg">Asked!<small>Watch the TV for the answer.</small></div>'; P.sig = ""; return }
  const m = e.target.closest(".mcard.pick"); if (m) { P.pend = m.dataset.id; renderPhone(); return }
  const a = (e.target.closest("[data-act]") || {}).dataset?.act; if (!a) return;
  if (a == "unpick") { P.pend = null; renderPhone() }
  else if (a == "confirm") { const id = P.pend; P.pend = null; send({ t: "accuse", id }); $("phBody").innerHTML = '<div class="pmsg">Accusation made!<small>Watch the TV…</small></div>'; P.sig = "" }
  else if (a == "cancel") { P.pend = null; send({ t: "cancel" }) }
  else send({ t: a });
});

/* ---------- start ---------- */
{
  const jc = (new URLSearchParams(location.search).get("join") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  if (jc) { $("toJoin").click(); $("jcode").value = jc; if ($("jname").value) $("joinBtn").focus(); else $("jname").focus() }
}
