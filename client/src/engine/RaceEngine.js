import * as THREE from 'three';
import { Track } from '@shared/track/Track.js';
import { TRACKS } from '@shared/track/trackDefs.js';
import { PHYSICS, RACE, SCORING, KART_COLORS } from '@shared/config/gameConfig.js';
import { createKartState, stepKart, resolveKartCollisions } from '@shared/physics/kartPhysics.js';
import { createBot, botInput } from '@shared/ai/botDriver.js';
import { ITEMS, QUIZ_BOOST, rollItem } from '@shared/items/itemDefs.js';
import { initEffects, updateEffects, addEffect, applyItem, hasEffect } from '@shared/items/effects.js';
import { CONGESTION, createCongestionEvent, phaseOf, inZone, laneOf, laneLat, densityAt } from '@shared/events/congestion.js';
import { QUESTIONS } from '@shared/content/questionBank.js';
import { createKartMesh } from './kartMesh.js';
import { buildTrack, buildGate } from './trackScene.js';
import { buildHbmLandmark } from './stackModel.js';
import { Pickups } from './pickups.js';
import { CongestionVisual } from './congestionVisual.js';
import { makeLabel } from './labels.js';
import { TiltController } from './tilt.js';

const FIXED = 1 / 120;
const PLAYER_SLOT = 3;
const GATES = RACE.quizGateSamples;
const QUIZ_TIME = 10;
const HBM_FACTS = [
  'HBM components collected. Each HBM stack holds 8 to 12 DRAM dies.',
  'HBM stacks sit right next to the GPU, so the wires are short and the bus is wide.',
  'Between the stacked dies, tiny micro-bumps and TSVs carry the signals.',
  'More layers means more capacity but also more heat to get out.',
];
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LANE_NAMES = ['LEFT', 'CENTER', 'RIGHT'];

export class RaceEngine {
  constructor(container, settings, bus) {
    this.container = container; this.bus = bus;
    this.laps = settings.laps; this.difficulty = settings.difficulty; this.autoGas = !!settings.autoGas;
    // Touch devices only (desktop is untouched): tilt steering, and the view is shifted so the kart sits above the centre item button.
    this.touch = !!settings.touchControls;
    this.viewShift = this.touch ? 0.14 : 0;
    this.steerMode = this.touch ? (settings.steerMode || 'tilt') : 'buttons';
    this.tilt = this.touch ? new TiltController() : null;
    if (this.tilt) { this.tilt.invertBrake = !!settings.invertBrake; this.tilt.setSensitivity(settings.tiltSensitivity); if (this.steerMode === 'tilt') this.tilt.start(); }
    this.sensorWait = 0;
    this.funMode = !!settings.funMode; // no quiz gates or questions anywhere
    this.track = new Track(TRACKS.interposerHighway);
    this.initRenderer();
    this.initWorld();
    this.initKarts();
    this.initState();
    this.bindInput();
    this.lastMs = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- setup ----------
  initRenderer() {
    const coarse = !!window.matchMedia?.('(pointer: coarse)').matches; // phones/tablets: keep the GPU load down
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    r.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault()); // lets three.js restore after the OS reclaims the GPU
    r.setClearColor(0x030712);
    r.domElement.style.display = 'block';
    this.container.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x030712, 1300, 5500);
    this.camera = new THREE.PerspectiveCamera(68, 1, 5, 9000);
    this.scene.add(new THREE.AmbientLight(0xaac4ff, 1.5), new THREE.DirectionalLight(0xffffff, 2.4));
    this.scene.children[1].position.set(600, 1200, 400);
    this.onResize = () => {
      const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
      r.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      if (this.viewShift) this.camera.setViewOffset(w, h, 0, Math.round(h * this.viewShift), w, h); else this.camera.clearViewOffset();
    };
    this.ro = new ResizeObserver(this.onResize); this.ro.observe(this.container); this.onResize();
  }

  initWorld() {
    buildTrack(this.scene, this.track);
    this.landmark = buildHbmLandmark(this.scene, this.track.world.width / 2, 850);
    this.pickups = new Pickups(this.scene, this.track);
    this.congestionVis = new CongestionVisual(this.scene, this.track);
    if (!this.funMode) GATES.forEach((s) => this.scene.add(buildGate(this.track, s, 'QUIZ GATE'))); // 'Just for fun': no gates at all
    this.fx = [];
  }

  initKarts() {
    this.karts = [];
    for (let slot = 0; slot < RACE.maxPlayers; slot++) {
      const isPlayer = slot === PLAYER_SLOT, color = KART_COLORS[slot].hex;
      const bot = createBot(this.difficulty);
      const k = {
        id: `kart-${slot}`, slot, isPlayer, color, bot,
        name: isPlayer ? 'You' : KART_COLORS[slot].name,
        state: createKartState(`kart-${slot}`, this.track, slot),
        mesh: createKartMesh(color),
        item: null, itemReadyAt: 0, useAt: 0,
        score: { quiz: 0, hbm: 0, congestion: 0 },
        stats: { quizTotal: 0, quizCorrect: 0, items: 0, hbm: 0, congestionClean: 0 },
        inZone: false, zoneHit: false,
      };
      initEffects(k, isPlayer ? 1 : bot.speedMul);
      this.scene.add(k.mesh);
      if (!isPlayer) { const l = makeLabel(k.name, { color: '#' + color.toString(16).padStart(6, '0'), font: 36, h: 16 }); l.position.y = 48; k.mesh.add(l); }
      this.karts.push(k);
    }
    this.player = this.karts[PLAYER_SLOT];
    this.order = [...this.karts];
  }

  initState() {
    this.status = 'countdown'; this.countdownLeft = RACE.countdownSeconds; this.lastCount = null;
    this.elapsed = 0; this.acc = 0; this.clockT = 0; this.endTimer = 0; this.hudTimer = 0;
    this.paused = false;
    this.event = null; this.nextEventAt = CONGESTION.firstDelay; this.eduShown = false;
    this.quiz = null; this.pendingQuiz = false; this.asked = new Set();
    this.keys = { up: false, down: false, left: false, right: false };
    const f = this.player.state;
    this.cam = { x: f.x, z: f.y, heading: f.heading, fov: 68 };
    this.camera.position.set(f.x - Math.cos(f.heading) * 130, 70, f.y - Math.sin(f.heading) * 130);
    this.emitHud();
  }

  bindInput() {
    const map = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    this.onKeyDown = (e) => {
      if (map[e.code]) { this.keys[map[e.code]] = true; e.preventDefault(); }
      else if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) { e.preventDefault(); if (!this.paused) this.useItem(this.player); }
      else if (/^Digit[1-4]$/.test(e.code) && !e.repeat) this.answerQuiz(Number(e.code.slice(5)) - 1);
    };
    this.onKeyUp = (e) => { if (map[e.code]) this.keys[map[e.code]] = false; };
    this.onBlur = () => { for (const k in this.keys) this.keys[k] = false; }; // no stuck keys after alt-tab / app switch
    window.addEventListener('keydown', this.onKeyDown); window.addEventListener('keyup', this.onKeyUp); window.addEventListener('blur', this.onBlur);
  }

  // Touch-control API (called by the on-screen buttons)
  setKey(name, down) { if (name in this.keys) this.keys[name] = !!down; }
  setAutoGas(v) { this.autoGas = !!v; }
  setSteerMode(m) { this.steerMode = m; if (!this.tilt) return; if (m === 'tilt') { this.tilt.start(); this.tilt.calibrate(); } else this.tilt.stop(); }
  setTiltSensitivity(level) { this.tilt?.setSensitivity(level); }
  setInvertBrake(v) { if (this.tilt) this.tilt.invertBrake = !!v; }
  recenter() { this.tilt?.calibrate(); }
  useItemNow() { if (!this.paused) this.useItem(this.player); }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.lastMs = performance.now(); this.tilt?.calibrate(); } // re-centre the tilt on whatever grip you resume with

  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect();
    window.removeEventListener('keydown', this.onKeyDown); window.removeEventListener('keyup', this.onKeyUp); window.removeEventListener('blur', this.onBlur); this.tilt?.stop();
    this.scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.map?.dispose?.(); x.dispose(); }); });
    this.renderer.dispose(); this.renderer.domElement.remove();
  }

  // ---------- loop ----------
  loop(ms) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min((ms - this.lastMs) / 1000, 0.1); this.lastMs = ms;
    if (!this.paused) this.tick(dt);
    this.render(dt);
  }

  tick(dt) {
    this.clockT += dt;
    if (this.tilt && this.steerMode === 'tilt') {
      if (this.status === 'countdown') this.tilt.calibrate();
      // No sensor data (permission refused, or the page isn't HTTPS): fall back to on-screen buttons.
      if (!this.tilt.gotData && (this.sensorWait += dt) > 2.5) { this.setSteerMode('buttons'); this.bus.emit('tilt:unavailable'); }
    }
    if (this.status === 'countdown') {
      this.countdownLeft -= dt;
      const v = Math.max(Math.ceil(this.countdownLeft), 0);
      if (v !== this.lastCount) { this.lastCount = v; this.bus.emit('race:countdown', { value: v }); }
      if (this.countdownLeft <= 0) this.status = 'racing';
    }
    if (this.quiz) {
      // FROZEN: while a question is open nothing in the simulation advances (karts, bots, race clock, congestion
      // events, item timers and cooldowns all stand still). Only the answer countdown runs, on its own clock.
      this.acc = 0;
      this.quiz.left -= dt;
      if (this.quiz.left <= 0) this.resolveQuiz(-1);
    } else if (this.status === 'racing' || this.status === 'ending') {
      this.acc += dt;
      while (this.acc >= FIXED && !this.quiz) { this.fixedStep(FIXED); this.acc -= FIXED; }
      if (this.quiz) this.acc = 0; // a gate was just crossed: drop leftover time so nothing "catches up" on resume
    }
    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) { this.hudTimer = 0; this.emitHud(); }
  }

  fixedStep(dt) {
    const T = this.track, now = (this.elapsed += dt);
    this.updateEvent(now);
    for (const k of this.karts) {
      const st = k.state;
      // congestion check
      const q = T.nearest(st.x, st.y, st.s);
      const ev = this.event, active = ev && phaseOf(ev, now) === 'active';
      const zone = active && inZone(ev, st.s, T.n);
      k.congested = !!(zone && ev.lanes.includes(laneOf(T.lateral(st.x, st.y, q), T.width)));
      this.trackZone(k, zone, active);
      updateEffects(k, now);

      const input = k.isPlayer && !st.finished ? this.playerInput() : botInput(st, T, k.bot);
      const prev = st.progress;
      stepKart(st, input, dt, T);
      if (!st.finished && st.progress >= this.laps * T.n) { st.finished = true; st.finishTime = now; }

      for (const type of this.pickups.collect(st.x, st.y, now, !k.item)) this.onPickup(k, type, now);
      if (!k.isPlayer && k.item && now >= k.useAt && now >= k.itemReadyAt) this.useItem(k);
      if (k.isPlayer) this.checkGates(prev, st.progress);
    }
    resolveKartCollisions(this.karts.map((k) => k.state));
    this.order = [...this.karts].sort(this.compare);
    if (this.pendingQuiz) { this.pendingQuiz = false; this.openQuiz(); } // opened between steps so every kart froze on the same tick
    this.checkEnd(dt);
  }

  compare = (a, b) => {
    const A = a.state, B = b.state;
    if (A.finished && B.finished) return A.finishTime - B.finishTime;
    if (A.finished) return -1; if (B.finished) return 1;
    return B.progress - A.progress;
  };

  playerInput() {
    const k = this.keys;
    const t = this.tilt && this.steerMode === 'tilt' ? this.tilt.read() : null;
    const brake = k.down || !!t?.brake;
    let throttle = this.autoGas ? (brake ? -1 : 1) : (k.up ? 1 : 0) - (brake ? 1 : 0);
    // Braking by tilt only slows you to a stop; reversing stays on the BRAKE button / S key.
    if (t?.brake && !k.down && this.player.state.speed <= 5) throttle = 0;
    return { throttle, steer: clamp((k.right ? 1 : 0) - (k.left ? 1 : 0) + (t ? t.steer : 0), -1, 1) };
  }

  // ---------- congestion ----------
  updateEvent(now) {
    const ev = this.event, phase = phaseOf(ev, now);
    if (!ev && now >= this.nextEventAt && this.status === 'racing') {
      this.event = createCongestionEvent(mod(Math.floor(this.player.state.s) + CONGESTION.leadSamples, this.track.n), now);
      this.congestionVis.show(this.event);
      this.karts.forEach((k) => {
        if (k.isPlayer) return;
        k.bot.aware = Math.random() < 0.55;
        k.bot.laneOffset = k.bot.aware ? laneLat(this.event.free, this.track.width) : k.bot.baseLane;
      });
      this.bus.emit('toast', { icon: '⚠️', title: 'Interposer congestion ahead', text: `Switch to the ${LANE_NAMES[this.event.free]} lane: the silicon bridge bypass.`, tone: 'bad' });
      if (!this.eduShown) {
        this.eduShown = true; this.pause();
        this.bus.emit('popup', {
          title: 'Interposer congestion',
          body: ['An interposer has only a limited number of wiring tracks to connect the GPU to its HBM stacks. When too many signals compete for the same tracks, routes get longer, slower and costlier. That is routing congestion.',
            'In the race it is a traffic jam: congested lanes cut your speed by 55%. Steer into the free lane (the silicon bridge bypass) or use Signal Optimization to reduce the penalty.'],
        });
      }
    } else if (ev && phase === 'done') {
      this.event = null; this.congestionVis.hide();
      this.nextEventAt = now + CONGESTION.gapMin + Math.random() * (CONGESTION.gapMax - CONGESTION.gapMin);
      this.karts.forEach((k) => { k.bot.laneOffset = k.bot.baseLane; k.inZone = false; });
    }
  }

  trackZone(k, zone, active) {
    if (zone && !k.inZone) { k.inZone = true; k.zoneHit = false; }
    if (zone && k.congested) k.zoneHit = true;
    if (!zone && k.inZone) {
      k.inZone = false;
      if (active && !k.zoneHit) {
        k.score.congestion += SCORING.congestionNavigated; k.stats.congestionClean++;
        if (k.isPlayer) this.bus.emit('toast', { icon: '🌉', title: `Congestion cleared +${SCORING.congestionNavigated}`, text: 'You got through the jam without a penalty.', tone: 'good' });
      }
    }
  }

  // ---------- items ----------
  onPickup(k, type, now) {
    if (type === 'hbm') {
      k.score.hbm += SCORING.hbmComponent; k.stats.hbm++;
      if (k.isPlayer) this.bus.emit('toast', { icon: '🧩', title: `HBM component +${SCORING.hbmComponent}`, text: HBM_FACTS[k.stats.hbm % HBM_FACTS.length], tone: 'good' });
      return;
    }
    const id = rollItem(this.order.indexOf(k) + 1);
    k.item = id; k.stats.items++; k.useAt = now + 1.2 + Math.random() * 3;
    if (k.isPlayer) this.bus.emit('toast', { icon: ITEMS[id].icon, title: ITEMS[id].name, text: ITEMS[id].desc, tone: ITEMS[id].kind === 'buff' ? 'good' : 'bad', hold: true });
  }

  rivalOf(k) { const i = this.order.indexOf(k); return this.order[i - 1] || this.order[i + 1] || null; }

  useItem(k) {
    if (!k.item || this.quiz || this.status === 'countdown' || this.status === 'finished') return; // no item use while frozen
    const def = ITEMS[k.item];
    if (this.elapsed < k.itemReadyAt) { if (k.isPlayer) this.bus.emit('toast', { icon: '⏳', title: 'Cooling down', text: 'Wait for the item cooldown.', tone: 'bad' }); return; }
    const target = def.kind === 'debuff' ? this.rivalOf(k) : null;
    if (def.kind === 'debuff' && !target) return;
    const res = applyItem(k, def, target, this.elapsed);
    if (res.jump) { this.pulse(k.state, 0x22d3ee); this.tsvJump(k, res.jump); this.pulse(k.state, 0x22d3ee); }
    else if (def.kind === 'buff') this.pulse(k.state, Number('0x' + def.color.slice(1)));
    k.item = null; k.itemReadyAt = this.elapsed + def.cooldown;
    if (target) {
      this.pulse(target.state, res.blocked ? 0x22c55e : 0xf43f5e);
      if (target.isPlayer) this.bus.emit('toast', { icon: res.blocked ? '🛡️' : def.icon, title: res.blocked ? 'Debuff blocked by your shield' : `${def.name} from ${k.name}`, text: res.blocked ? 'Hybrid bonding held.' : def.desc, tone: res.blocked ? 'good' : 'bad' });
      if (k.isPlayer) this.bus.emit('toast', { icon: def.icon, title: `${def.name} sent to ${target.name}`, text: res.blocked ? 'They had a shield!' : 'Direct hit.', tone: 'good' });
    } else if (k.isPlayer) this.bus.emit('toast', { icon: def.icon, title: def.name, text: res.cleansed ? 'All slowdowns removed.' : res.jump ? 'You skipped ahead through the stack.' : 'Active.', tone: 'good' });
  }

  tsvJump(k, jump) {
    const st = k.state, T = this.track, q = T.nearest(st.x, st.y, st.s);
    const p = T.pointAt(st.s + jump, clamp(T.lateral(st.x, st.y, q), -70, 70));
    st.x = p.x; st.y = p.y; st.heading = p.heading; st.s = mod(st.s + jump, T.n); st.progress += jump;
  }

  pulse(st, color) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 160, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(st.x, 80, st.y); this.scene.add(m); this.fx.push({ m, t: 0 });
  }

  // ---------- quiz ----------
  checkGates(prev, cur) {
    const n = this.track.n;
    if (this.funMode || cur <= 0 || this.quiz || this.pendingQuiz || this.status !== 'racing') return;
    if (GATES.some((g) => Math.floor((cur - g) / n) > Math.floor((prev - g) / n))) this.pendingQuiz = true;
  }

  openQuiz() {
    let pool = QUESTIONS.filter((q) => !this.asked.has(q.id));
    if (!pool.length) { this.asked.clear(); pool = QUESTIONS; }
    const q = pool[Math.floor(Math.random() * pool.length)]; this.asked.add(q.id);
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    this.quiz = { q, order, answer: order.indexOf(q.answer), left: QUIZ_TIME, id: q.id + this.elapsed };
    this.emitHud();
    this.bus.emit('quiz:open', { id: this.quiz.id, topic: q.topic, question: q.q, options: order.map((i) => q.options[i]), timeLimit: QUIZ_TIME });
  }

  answerQuiz(i) { if (this.quiz && !this.paused) this.resolveQuiz(i); }

  resolveQuiz(i) {
    const quiz = this.quiz, p = this.player, correct = i === quiz.answer;
    this.quiz = null; this.acc = 0; p.stats.quizTotal++;
    if (correct) { p.stats.quizCorrect++; p.score.quiz += SCORING.quizCorrect; addEffect(p, QUIZ_BOOST, this.elapsed); this.pulse(p.state, 0xfacc15); }
    this.bus.emit('quiz:result', { correct, timedOut: i < 0, chosen: i, correctIndex: quiz.answer, explanation: quiz.q.explanation, points: correct ? SCORING.quizCorrect : 0 });
  }

  // ---------- race end ----------
  checkEnd(dt) {
    if (this.status === 'racing' && this.player.state.finished) { this.status = 'ending'; this.endTimer = RACE.endGraceSeconds; }
    if (this.status !== 'ending') return;
    if (this.karts.every((k) => k.state.finished)) this.endTimer = Math.min(this.endTimer, 0.5);
    this.endTimer -= dt;
    if (this.endTimer <= 0) { this.status = 'finished'; this.quiz = null; this.emitHud(); this.bus.emit('race:finished', this.buildResults()); }
  }

  buildResults() {
    const rows = this.order.map((k, i) => {
      const place = SCORING.placePoints[i] ?? 0, knowledge = k.score.quiz + k.score.hbm + k.score.congestion;
      return { rank: i + 1, id: k.id, name: k.name, color: k.color, isPlayer: k.isPlayer, finished: k.state.finished, finishTime: k.state.finishTime,
        points: { place, quiz: k.score.quiz, hbm: k.score.hbm, congestion: k.score.congestion }, knowledge, total: place + knowledge };
    });
    const best = (key) => rows.reduce((a, b) => (b[key] > a[key] ? b : a));
    const s = this.player.stats, me = rows.find((r) => r.isPlayer);
    return {
      funMode: this.funMode, rows, grandPrix: best('total').name, engineer: best('knowledge').name,
      player: { rank: me.rank, finishTime: me.finishTime, quizCorrect: s.quizCorrect, quizTotal: s.quizTotal, accuracy: s.quizTotal ? Math.round((100 * s.quizCorrect) / s.quizTotal) : null, items: s.items, hbm: s.hbm, congestionClean: s.congestionClean },
    };
  }

  // ---------- HUD ----------
  emitHud() {
    const now = this.elapsed, p = this.player, n = this.track.n, ev = this.event, phase = phaseOf(ev, now);
    const idef = p.item ? ITEMS[p.item] : null;
    this.bus.emit('race:state', {
      status: this.status, elapsed: now, laps: this.laps, trackName: this.track.name,
      standings: this.order.map((k, i) => ({ id: k.id, name: k.name, color: k.color, isPlayer: k.isPlayer, position: i + 1, finished: k.state.finished, finishTime: k.state.finishTime, lap: clamp(Math.floor(k.state.progress / n) + 1, 1, this.laps) })),
      player: {
        position: this.order.indexOf(p) + 1, lap: clamp(Math.floor(p.state.progress / n) + 1, 1, this.laps), speed: Math.round(Math.abs(p.state.speed) * 0.3),
        item: idef && { id: idef.id, name: idef.name, icon: idef.icon, kind: idef.kind, color: idef.color },
        cooldown: Math.max(0, p.itemReadyAt - now), cooldownTotal: 6, congested: p.congested, shield: p.shield,
        effects: p.effects.map((e) => ({ id: e.def.id, name: e.def.name, icon: e.def.icon, kind: e.def.kind, remaining: Math.max(0, e.until - now) })),
        score: { quiz: p.score.quiz, hbm: p.score.hbm, congestion: p.score.congestion },
      },
      fun: this.funMode, frozen: !!this.quiz, quiz: this.quiz && { left: Math.max(0, this.quiz.left), total: QUIZ_TIME },
      congestion: ev && phase !== 'done' ? { phase, remaining: Math.max(0, (phase === 'warning' ? ev.activeAt : ev.endsAt) - now), density: densityAt(ev, now), free: LANE_NAMES[ev.free] } : null,
    });
  }

  // ---------- rendering ----------
  render(dt) {
    const T = this.clockT;
    for (const k of this.karts) {
      const st = k.state;
      k.mesh.position.set(st.x, 0, st.y); k.mesh.rotation.y = -st.heading;
      const { shield, flame } = k.mesh.userData;
      shield.visible = k.shield;
      flame.visible = hasEffect(k, 'hbmTurbo') || hasEffect(k, 'quizBoost');
      if (flame.visible) flame.scale.x = 0.8 + 0.4 * Math.sin(T * 40);
    }
    this.pickups.update(T, this.elapsed);
    this.landmark.update(T);
    this.congestionVis.update(T);
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt;
      f.m.scale.set(1 + f.t * 3, 1 + f.t, 1 + f.t * 3); f.m.material.opacity = 0.6 * (1 - f.t / 0.7);
      if (f.t > 0.7) { this.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); this.fx.splice(i, 1); }
    }
    // chase camera
    const st = this.player.state, c = this.cam, a = 1 - Math.exp(-6 * dt);
    const dh = Math.atan2(Math.sin(st.heading - c.heading), Math.cos(st.heading - c.heading));
    c.heading += dh * (1 - Math.exp(-5 * dt));
    const sp = clamp(Math.abs(st.speed) / PHYSICS.maxSpeed, 0, 1.6);
    const dist = 125 + sp * 25, fx = Math.cos(c.heading), fz = Math.sin(c.heading);
    const tx = st.x - fx * dist, tz = st.y - fz * dist;
    c.x += (tx - c.x) * Math.min(1, a * 1.5); c.z += (tz - c.z) * Math.min(1, a * 1.5);
    this.camera.position.set(c.x, 62 + sp * 8, c.z);
    this.camera.lookAt(st.x + Math.cos(c.heading) * 90, 14, st.y + Math.sin(c.heading) * 90);
    let fov = 66 + sp * 12;
    const asp = this.camera.aspect, MIN_ASP = 1.4; // portrait/narrow screens: widen the vertical FOV so the track edges stay visible
    if (asp < MIN_ASP) fov = Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * MIN_ASP / asp)));
    c.fov += (fov - c.fov) * a;
    if (Math.abs(this.camera.fov - c.fov) > 0.05) { this.camera.fov = c.fov; this.camera.updateProjectionMatrix(); }
    this.renderer.render(this.scene, this.camera);
  }
}
