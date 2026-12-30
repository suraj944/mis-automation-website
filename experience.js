/* DataPilot HQ – cinematic 3D walk-through (Three.js r128). All models are procedural 3D geometry. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const T = window.THREE;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMBED = new URLSearchParams(location.search).has('embed');
  const SMALL = innerWidth < 760 && !EMBED;
  if (EMBED) document.documentElement.classList.add('embed');
  const html = document.documentElement;
  let gl = false; try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) {}
  if (!T || !gl) { $('#nogl').classList.add('on'); $('#loader').classList.add('done'); return; }

  /* ---------- theme ---------- */
  let theme = 'light'; if (EMBED) theme = 'dark'; else try { theme = localStorage.getItem('dp-exp-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) {}
  html.dataset.theme = theme;

  /* ---------- renderer / scene ---------- */
  const canvas = $('#gl');
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: EMBED, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, SMALL ? 1.3 : 1.75));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = !SMALL; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene();
  const C = new T.PerspectiveCamera(42, 1, 0.1, 400);
  S.fog = new T.Fog(0xeef0f4, 60, 160);

  /* ---------- sound (WebAudio, generated – no files) ---------- */
  let AC = null, soundOn = false, master = null;
  const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); } catch (e) { AC = null; } } return AC; };
  const blip = (f = 660, d = .12, type = 'sine', v = .15) => { if (!soundOn || !audio()) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.connect(g); g.connect(master); o.start(); o.stop(AC.currentTime + d); };
  const click = () => blip(1400, .05, 'square', .05);
  $('#snd').addEventListener('click', () => {
    soundOn = !soundOn; audio(); if (AC && AC.state === 'suspended') AC.resume();
    $('#snd').setAttribute('aria-pressed', String(soundOn)); $('#snd').setAttribute('aria-label', soundOn ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
    $('#sndW').setAttribute('d', soundOn ? 'M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14' : 'M23 9l-6 6M17 9l6 6');
    if (soundOn) blip(880, .15); if (!soundOn) stopMusic();
  });

  /* ---------- helpers ---------- */
  const M = (o) => new T.MeshStandardMaterial(o);
  const box = (w, h, d, m) => { const x = new T.Mesh(new T.BoxGeometry(w, h, d), m); x.castShadow = x.receiveShadow = true; return x; };
  const cyl = (rt, rb, h, m, seg = 32) => { const x = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m); x.castShadow = x.receiveShadow = true; return x; };
  const sph = (r, m, s = 24) => { const x = new T.Mesh(new T.SphereGeometry(r, s, s), m); x.castShadow = true; return x; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { c, x: c.getContext('2d') }; draw && draw(t.userData.x, c); t.needsUpdate = true; return t; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = Math.min(Math.max(t, 0), 1); return 1 - Math.pow(1 - t, 3); };
  const easeBack = (t) => { t = Math.min(Math.max(t, 0), 1); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  /* ---------- palette (updates with theme) ---------- */
  const mat = {
    concrete: M({ color: 0xf2f1ee, roughness: .85 }),
    slab: M({ color: 0xe6e4df, roughness: .9 }),
    steel: M({ color: 0x1b1f2b, roughness: .4, metalness: .6 }),
    wood: M({ color: 0xb98a5e, roughness: .6 }),
    woodDark: M({ color: 0x6d4a2f, roughness: .6 }),
    floor: M({ color: 0xd9c9b1, roughness: .7 }),
    glass: new T.MeshPhysicalMaterial({ color: 0xbfd8ff, roughness: .05, metalness: 0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }),
    leaf: M({ color: 0x5f8f5a, roughness: .8, flatShading: true }),
    leaf2: M({ color: 0x7aa86a, roughness: .8, flatShading: true }),
    trunk: M({ color: 0x5a4433, roughness: .9 }),
    fabric: M({ color: 0x3b4a6b, roughness: .95 }),
    fabric2: M({ color: 0xd8cdbf, roughness: .95 }),
    white: M({ color: 0xffffff, roughness: .5 }),
    black: M({ color: 0x111317, roughness: .35, metalness: .3 }),
    accent: M({ color: 0x2b45d8, roughness: .4, emissive: 0x0b1440, emissiveIntensity: .4 }),
    water: new T.MeshPhysicalMaterial({ color: 0x5fb7d4, roughness: .05, transparent: true, opacity: .85 })
  };

  /* ---------- blueprint ground ---------- */
  const bp = tex(2048, 2048);
  const drawBlueprint = () => {
    const x = bp.userData.x, dark = theme === 'dark', W = 2048;
    x.fillStyle = dark ? '#081127' : '#f3f1ec'; x.fillRect(0, 0, W, W);
    const line = dark ? 'rgba(110,170,255,' : 'rgba(43,69,216,';
    for (let i = 0; i <= W; i += 32) { x.strokeStyle = line + (i % 256 === 0 ? '.28)' : '.09)'); x.lineWidth = i % 256 === 0 ? 2 : 1; x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    // building outline (1 unit = 25.6px, centre 1024)
    const u = 25.6, cx = 1024, cz = 1024;
    x.strokeStyle = line + '.75)'; x.lineWidth = 4; x.setLineDash([]); x.strokeRect(cx - 9.5 * u, cz - 6.5 * u, 19 * u, 13 * u);
    x.setLineDash([14, 10]); x.lineWidth = 2; x.strokeRect(cx - 12 * u, cz - 9 * u, 24 * u, 18 * u); x.setLineDash([]);
    // dimension lines
    x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 9.5 * u, cz + 8 * u); x.lineTo(cx + 9.5 * u, cz + 8 * u); x.stroke();
    [-9.5, 9.5].forEach((k) => { x.beginPath(); x.moveTo(cx + k * u, cz + 7.4 * u); x.lineTo(cx + k * u, cz + 8.6 * u); x.stroke(); });
    x.fillStyle = line + '.9)'; x.font = '600 34px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.fillText('19 000', cx, cz + 7.6 * u);
    x.save(); x.translate(cx - 11 * u, cz); x.rotate(-Math.PI / 2); x.fillText('13 000', 0, 0); x.restore();
    // north arrow
    x.save(); x.translate(cx + 16 * u, cz - 13 * u); x.strokeStyle = line + '.8)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 46, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(0, -40); x.lineTo(12, 10); x.lineTo(0, 2); x.lineTo(-12, 10); x.closePath(); x.fill(); x.font = '700 30px "Space Grotesk"'; x.fillText('N', 0, -54); x.restore();
    // handwritten notes
    x.fillStyle = dark ? '#7fe8f3' : '#2b45d8'; x.font = '600 52px Caveat, cursive'; x.textAlign = 'left';
    x.fillText('reports auto-sent 9:00 AM →', cx - 23 * u, cz - 12 * u);
    x.fillText('leads replied in 40 sec', cx + 10.5 * u, cz + 12.5 * u);
    x.fillText('zero copy-paste zone', cx - 25 * u, cz + 14 * u);
    x.font = '500 40px Caveat, cursive'; x.fillText('DataPilot HQ · sheet 01 · Thane', cx - 6 * u, cz + 18.5 * u);
    // title block
    x.strokeStyle = line + '.6)'; x.lineWidth = 2; x.strokeRect(W - 520, W - 220, 460, 160);
    x.font = '700 40px "Space Grotesk"'; x.fillStyle = line + '.95)'; x.fillText('DATAPILOT HQ', W - 495, W - 160); x.font = '500 26px Inter'; x.fillText('Automation studio · scale 1:100', W - 495, W - 115); x.fillText('Rev. 2026', W - 495, W - 80);
    bp.needsUpdate = true;
  };
  const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ map: bp, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
  if (EMBED) { const am = tex(256, 256, (x) => { const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, '#888'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }); am.encoding = T.LinearEncoding; ground.material.alphaMap = am; ground.material.transparent = true; ground.material.depthWrite = false; }

  /* ---------- lights ---------- */
  const hemi = new T.HemisphereLight(0xffffff, 0xb9b2a5, .75); S.add(hemi);
  const sun = new T.DirectionalLight(0xfff3e0, 1.6); sun.position.set(-18, 26, 16); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80; sun.shadow.bias = -.0006; S.add(sun);
  const warm = []; const addWarm = (x, y, z, i = .9) => { const l = new T.PointLight(0xffc98a, 0, 9, 2); l.position.set(x, y, z); l.userData.i = i; S.add(l); warm.push(l); return l; };

  /* ---------- building (layers for the assembly intro) ---------- */
  const layers = []; // {obj, from:{p,r}, delay}
  const L = (obj, delay, dx, dy, dz, rot = 0) => { S.add(obj); obj.userData.home = obj.position.clone(); obj.userData.homeR = obj.rotation.clone(); layers.push({ obj, delay, off: new T.Vector3(dx, dy, dz), rot }); return obj; };
  const W = 19, D = 13, H1 = 3.4, H2 = 3.4, SL = .35; // footprint & storey heights
  const g = (...a) => { const grp = new T.Group(); a.forEach((m) => grp.add(m)); return grp; };

  // plinth + ground slab
  L(g(at(box(W + 1.2, .5, D + 1.2, mat.concrete), 0, .25, 0)), 0, 0, -6, 0);
  L(g(at(box(W, .12, D, mat.floor), 0, .56, 0)), .15, 0, -4, 0);
  // ground floor walls
  const gf = new T.Group();
  gf.add(at(box(W, H1, .3, mat.concrete), 0, .5 + H1 / 2, -D / 2 + .15));           // back
  gf.add(at(box(.3, H1, D, mat.concrete), -W / 2 + .15, .5 + H1 / 2, 0));           // left
  gf.add(at(box(.3, H1, D, mat.concrete), W / 2 - .15, .5 + H1 / 2, 0));            // right
  gf.add(at(box(.2, H1, 7, mat.concrete), 0, .5 + H1 / 2, -D / 2 + 3.5));          // partition (open at front)
  L(gf, .35, -14, 4, 0, .5);
  // first floor slab
  L(g(at(box(W + .6, SL, D + .6, mat.slab), 0, .5 + H1 + SL / 2, 0)), .55, 0, 9, 0);
  L(g(at(box(W, .1, D, mat.floor), 0, .5 + H1 + SL + .05, 0)), .65, 0, 10, 0);
  // first floor walls
  const y2 = .5 + H1 + SL;
  const ff = new T.Group();
  ff.add(at(box(W, H2, .3, mat.concrete), 0, y2 + H2 / 2, -D / 2 + .15));
  ff.add(at(box(.3, H2, D, mat.concrete), -W / 2 + .15, y2 + H2 / 2, 0));
  ff.add(at(box(.3, H2, D, mat.concrete), W / 2 - .15, y2 + H2 / 2, 0));
  ff.add(at(box(.2, H2, 7, mat.concrete), 0, y2 + H2 / 2, -D / 2 + 3.5));
  L(ff, .8, 14, 6, 0, -.5);
  // roof slab (cantilevered) + terrace parapet
  const y3 = y2 + H2;
  L(g(at(box(W + 3, .4, D + 1.4, mat.slab), .8, y3 + .2, .3)), 1.0, 0, 14, 0);
  const par = new T.Group();
  par.add(at(box(W + 3, .5, .12, mat.glass), .8, y3 + .65, D / 2 + .94)); par.add(at(box(.12, .5, D + 1.4, mat.glass), -W / 2 - .7, y3 + .65, .3));
  L(par, 1.15, 0, 12, 0);
  // façade: steel mullions + glass (front open so the camera can fly in)
  const fac = new T.Group();
  for (let i = 0; i <= 8; i++) { const x = -W / 2 + .2 + i * (W - .4) / 8; fac.add(at(box(.08, y3 - .5, .08, mat.steel), x, .5 + (y3 - .5) / 2, D / 2)); }
  fac.add(at(box(W, .1, .1, mat.steel), 0, .5 + H1 + .1, D / 2 + .02)); fac.add(at(box(W, .1, .1, mat.steel), 0, y3 - .05, D / 2 + .02));
  const gl1 = new T.Mesh(new T.PlaneGeometry(W, y3 - .5), mat.glass); gl1.position.set(0, .5 + (y3 - .5) / 2, D / 2 + .01); fac.add(gl1);
  L(fac, 1.3, 0, 0, 12);
  // side fins (architectural detail)
  const fins = new T.Group(); for (let i = 0; i < 9; i++) fins.add(at(box(.08, y3 - .2, .9, mat.wood), W / 2 + .1, (y3 + .3) / 2, -D / 2 + 1 + i * 1.4));
  L(fins, 1.45, 10, 0, 0);
  // stairs (ground → first)
  const st = new T.Group(); for (let i = 0; i < 11; i++) st.add(at(box(1.2, .14, .34, mat.woodDark), -1.2, .6 + i * .32, -D / 2 + 4.4 + i * .3)); L(st, 1.0, -4, 6, 0);

  /* ---------- landscape (trees, hedges, pool) ---------- */
  const tree = (x, z, s = 1) => { const t = new T.Group(); t.add(at(cyl(.12 * s, .18 * s, 2.2 * s, mat.trunk, 8), 0, 1.1 * s, 0));
    [[0, 2.6, 0, 1.1], [.6, 2.3, .3, .8], [-.5, 2.4, -.2, .85], [0, 3.2, .1, .75]].forEach(([a, b, c, r], i) => { const f = new T.Mesh(new T.IcosahedronGeometry(r * s, 0), i % 2 ? mat.leaf2 : mat.leaf); f.position.set(a * s, b * s, c * s); f.castShadow = true; t.add(f); });
    t.position.set(x, 0, z); return t; };
  [[-14, 6, 1.1], [-15.5, -2, 1.3], [-13, -8, .9], [14.5, 7, 1.2], [16, -4, 1.4], [13, -9.5, 1], [-6, 11.5, .8], [7, 12, .9]].forEach(([x, z, s], i) => L(tree(x, z, s), 1.6 + i * .06, 0, -8, 0));
  const hed = new T.Group(); [[-W / 2, D / 2 + 2.2, 7, .9], [6, D / 2 + 2.2, 7, .9]].forEach(([x, z, w, d]) => hed.add(at(box(w, .8, d, mat.leaf2), x + w / 2, .4, z))); L(hed, 1.9, 0, -3, 0);
  const pool = new T.Group(); pool.add(at(box(8.2, .25, 3.2, mat.concrete), 2, .12, D / 2 + 5.6)); const pw = new T.Mesh(new T.BoxGeometry(7.6, .05, 2.6), mat.water); pw.position.set(2, .27, D / 2 + 5.6); pool.add(pw); L(pool, 2.0, 0, -3, 0);
  const path = new T.Group(); for (let i = 0; i < 6; i++) path.add(at(box(1.6, .06, .8, mat.concrete), -3, .03, D / 2 + 1.2 + i * 1.1)); L(path, 2.05, 0, -2, 0);

  /* ---------- interiors ---------- */
  const INTER = []; // clickable
  const addHit = (obj, label, act) => { obj.traverse((o) => { if (o.isMesh) { o.userData.act = act; o.userData.label = label; INTER.push(o); } }); };
  const yG = .56, yF = y2 + .1; // floor levels

  // ROOM 1 · Reports (ground left)
  const R1 = new T.Group(); S.add(R1);
  const desk = (x, z, y) => { const d = new T.Group(); d.add(at(box(2.4, .08, 1.1, mat.wood), 0, .78, 0)); [[-1.1, -.45], [1.1, -.45], [-1.1, .45], [1.1, .45]].forEach(([a, b]) => d.add(at(box(.06, .78, .06, mat.steel), a, .39, b))); d.position.set(x, y, z); return d; };
  R1.add(desk(-4.8, -3.2, yG));
  const chart = tex(512, 320); const drawChart = (t) => { const x = chart.userData.x; x.fillStyle = '#0d1430'; x.fillRect(0, 0, 512, 320); x.fillStyle = '#8f9bff'; x.font = '600 26px Inter'; x.fillText('Daily MIS · auto', 22, 40); x.fillStyle = '#3fe0ef'; x.font = '500 18px Inter'; x.fillText('sent 9:00 AM ✓', 360, 40);
    for (let i = 0; i < 9; i++) { const h = 60 + (Math.sin(t * .8 + i * .9) * .5 + .5) * 170; const g2 = x.createLinearGradient(0, 300 - h, 0, 300); g2.addColorStop(0, '#3fe0ef'); g2.addColorStop(1, '#2b45d8'); x.fillStyle = g2; x.fillRect(26 + i * 53, 300 - h, 36, h); } chart.needsUpdate = true; };
  drawChart(0);
  const mon = new T.Group(); mon.add(at(box(1.5, .92, .06, mat.black), 0, 1.45, 0)); const scr = new T.Mesh(new T.PlaneGeometry(1.4, .84), new T.MeshBasicMaterial({ map: chart, toneMapped: false })); scr.position.set(0, 1.45, .035); mon.add(scr); mon.add(at(box(.08, .4, .08, mat.steel), 0, 1, 0)); mon.add(at(box(.5, .03, .3, mat.steel), 0, .82, 0));
  mon.position.set(-4.8, yG, -3.4); R1.add(mon);
  // desk lamp (interactive)
  const lamp = new T.Group(); lamp.add(at(cyl(.16, .18, .04, mat.black), 0, .84, 0)); const arm1 = at(cyl(.02, .02, .55, mat.black, 8), .1, 1.1, 0); arm1.rotation.z = -.35; lamp.add(arm1); const arm2 = at(cyl(.02, .02, .45, mat.black, 8), .32, 1.42, 0); arm2.rotation.z = .9; lamp.add(arm2);
  const shade = at(new T.Mesh(new T.ConeGeometry(.17, .24, 24, 1, true), new T.MeshStandardMaterial({ color: 0x2b45d8, side: T.DoubleSide, roughness: .4 })), .55, 1.47, 0); shade.rotation.z = 2.4; shade.castShadow = true; lamp.add(shade);
  const bulb = at(sph(.06, new T.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffd28a, emissiveIntensity: 0 })), .6, 1.4, 0); lamp.add(bulb);
  const lampL = new T.SpotLight(0xffd59a, 0, 6, .7, .5, 1.5); lampL.position.set(.6, 1.4, 0); lampL.target.position.set(.9, .5, 0); lamp.add(lampL); lamp.add(lampL.target);
  lamp.position.set(-6.1, yG, -3.2); R1.add(lamp); addHit(lamp, 'Desk lamp · click to switch', 'lamp');
  // chair, shelf, plant
  const chair = (x, z, y, r = 0) => { const c = new T.Group(); c.add(at(box(.55, .08, .55, mat.fabric), 0, .48, 0)); c.add(at(box(.55, .6, .08, mat.fabric), 0, .8, -.25)); c.add(at(cyl(.03, .03, .45, mat.steel, 8), 0, .24, 0)); c.add(at(cyl(.28, .28, .03, mat.steel, 16), 0, .02, 0)); c.position.set(x, y, z); c.rotation.y = r; return c; };
  R1.add(chair(-4.8, -4.35, yG, 0));
  const shelf = new T.Group(); for (let i = 0; i < 4; i++) shelf.add(at(box(2.2, .05, .4, mat.wood), 0, .4 + i * .55, 0)); [-1.1, 1.1].forEach((a) => shelf.add(at(box(.05, 2.1, .4, mat.wood), a, 1.05, 0)));
  for (let i = 0; i < 12; i++) shelf.add(at(box(.12, .35 + (i % 3) * .05, .28, [mat.accent, mat.fabric2, mat.fabric][i % 3]), -.9 + (i % 6) * .35, .62 + Math.floor(i / 6) * 1.1, 0));
  shelf.position.set(-8.9, yG, -1); shelf.rotation.y = Math.PI / 2; R1.add(shelf);
  const plant = (x, z, y, s = 1) => { const p = new T.Group(); p.add(at(cyl(.22 * s, .17 * s, .45 * s, mat.white), 0, .22 * s, 0)); for (let i = 0; i < 5; i++) { const lf = new T.Mesh(new T.IcosahedronGeometry(.22 * s, 0), mat.leaf); lf.position.set(Math.cos(i) * .15 * s, (.6 + i * .07) * s, Math.sin(i) * .15 * s); p.add(lf); } p.position.set(x, y, z); return p; };
  R1.add(plant(-2, -5.5, yG)); addWarm(-4.8, yG + 2.8, -2, .8);

  // ROOM 2 · WhatsApp (ground right)
  const R2 = new T.Group(); S.add(R2);
  R2.add(desk(4.8, -3.6, yG));
  const phoneTex = tex(256, 512, (x) => { x.fillStyle = '#0b141a'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#25d366'; x.fillRect(0, 0, 256, 70); x.fillStyle = '#fff'; x.font = '600 24px Inter'; x.fillText('DataPilot', 20, 44);
    const bub = (y, w, me, t) => { x.fillStyle = me ? '#005c4b' : '#202c33'; x.fillRect(me ? 236 - w : 20, y, w, 46); x.fillStyle = '#e9edef'; x.font = '500 17px Inter'; x.fillText(t, (me ? 236 - w : 20) + 12, y + 29); };
    bub(100, 190, false, 'Need a CRM quote'); bub(160, 200, true, 'Hi! Sharing now ✓'); bub(220, 150, false, 'Super fast!'); bub(280, 196, true, 'Demo at 4 PM? ✓'); });
  const phone = new T.Group(); const pb = box(.42, .82, .05, mat.black); pb.position.y = 1.32; phone.add(pb); const ps = new T.Mesh(new T.PlaneGeometry(.38, .76), new T.MeshBasicMaterial({ map: phoneTex, toneMapped: false })); ps.position.set(0, 1.32, .027); phone.add(ps); phone.add(at(box(.3, .3, .2, mat.steel), 0, .94, -.05));
  phone.position.set(4.8, yG, -3.6); phone.rotation.x = -.15; R2.add(phone); addHit(phone, 'Phone · click to get a lead', 'phone');
  const bubbles = []; for (let i = 0; i < 3; i++) { const b = new T.Sprite(new T.SpriteMaterial({ map: tex(256, 96, (x) => { x.fillStyle = '#25d366'; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 248, 88, 40) : x.rect(4, 4, 248, 88); x.fill(); x.fillStyle = '#fff'; x.font = '600 34px Inter'; x.textAlign = 'center'; x.fillText(['New lead!', 'Replied ✓', 'Saved to CRM'][i], 128, 60); }), transparent: true, opacity: 0, depthWrite: false })); b.scale.set(1.1, .42, 1); b.position.set(4.8, yG + 1.8, -3.4); R2.add(b); bubbles.push(b); }
  R2.add(chair(4.3, -4.75, yG, 0));
  const sofa = (x, z, y, r = 0, m = mat.fabric2) => { const s = new T.Group(); s.add(at(box(2.2, .4, .9, m), 0, .35, 0)); s.add(at(box(2.2, .6, .2, m), 0, .7, -.36)); s.add(at(box(.2, .5, .9, m), -1.05, .5, 0)); s.add(at(box(.2, .5, .9, m), 1.05, .5, 0)); s.position.set(x, y, z); s.rotation.y = r; return s; };
  R2.add(sofa(7.6, 0, yG, -Math.PI / 2)); R2.add(plant(2, -5.5, yG, 1.2)); addWarm(4.8, yG + 2.8, -2, .8);

  // ROOM 3 · CRM (first floor left)
  const R3 = new T.Group(); S.add(R3);
  const board = new T.Mesh(new T.PlaneGeometry(7, 2.4), new T.MeshStandardMaterial({ map: tex(1024, 352, (x) => { x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 1024, 352); x.fillStyle = '#10142a'; x.font = '700 30px "Space Grotesk"'; ['New', 'Contacted', 'Demo', 'Won'].forEach((t, i) => { x.fillText(t, 30 + i * 256, 46); x.fillStyle = i === 3 ? '#16a34a' : '#2b45d8'; x.fillRect(30 + i * 256, 58, 200, 4); x.fillStyle = '#10142a'; }); x.fillStyle = 'rgba(16,20,42,.12)'; for (let i = 1; i < 4; i++) x.fillRect(i * 256 - 6, 20, 2, 320); }), roughness: .9 }));
  board.position.set(-4.8, yF + 1.7, -D / 2 + .32); R3.add(board);
  const deals = []; const colX = (c) => -4.8 - 3.5 + (c * 1.75) + .87;
  for (let i = 0; i < 6; i++) { const col = i % 3, row = Math.floor(i / 3); const card = box(1.2, .42, .04, M({ color: [0x2b45d8, 0x0ea5b7, 0x7c3aed][i % 3], roughness: .5 })); const lab = new T.Mesh(new T.PlaneGeometry(1.1, .32), new T.MeshBasicMaterial({ map: tex(256, 76, (x) => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 256, 76); x.fillStyle = '#fff'; x.font = '600 26px Inter'; x.fillText(['Apex Kitchens', 'Bluewave', 'Greenmart', 'Orbit Health', 'Vista Realty', 'Nexa Motors'][i], 12, 34); x.font = '500 20px Inter'; x.fillText('₹' + [12, 9, 6, 5, 6, 3][i] + ' L', 12, 62); }), transparent: true })); lab.position.z = .025; card.add(lab);
    card.position.set(colX(col), yF + 1.9 - row * .62, -D / 2 + .36); card.userData.col = col; R3.add(card); deals.push(card); addHit(card, 'Deal card · click to move forward', 'deal'); }
  const table = new T.Group(); table.add(at(box(3.2, .08, 1.4, mat.wood), 0, .76, 0)); [[-1.4, -.55], [1.4, -.55], [-1.4, .55], [1.4, .55]].forEach(([a, b]) => table.add(at(box(.06, .76, .06, mat.steel), a, .38, b)));
  table.position.set(-4.8, yF, -1.6); R3.add(table); [-1, 0, 1].forEach((k) => { R3.add(chair(-4.8 + k * 1.05, -.6, yF, Math.PI)); });
  const laptop = new T.Group(); laptop.add(at(box(.6, .02, .4, mat.steel), 0, .8, 0)); const lid = at(box(.6, .4, .02, mat.steel), 0, 1, -.2); lid.rotation.x = -.25; laptop.add(lid); laptop.position.set(-5.2, yF, -1.6); R3.add(laptop); addWarm(-4.8, yF + 2.8, -2, .8);

  // ROOM 4 · AI (first floor right) – Pilot the robot
  const R4 = new T.Group(); S.add(R4);
  const rob = new T.Group(); const rbM = M({ color: 0xf4f6fb, roughness: .3, metalness: .2 });
  rob.add(at(cyl(.38, .45, .9, rbM, 32), 0, .75, 0)); rob.add(at(sph(.42, rbM, 32), 0, 1.55, 0));
  const visor = at(new T.Mesh(new T.BoxGeometry(.6, .18, .1), M({ color: 0x0b1020, roughness: .2 })), 0, 1.58, .36); rob.add(visor);
  const eyeM = new T.MeshBasicMaterial({ color: 0x3fe0ef, toneMapped: false }); const eL = at(sph(.045, eyeM, 12), -.13, 1.58, .42), eR = at(sph(.045, eyeM, 12), .13, 1.58, .42); rob.add(eL); rob.add(eR);
  const ant = at(cyl(.015, .015, .25, mat.steel, 8), 0, 2.05, 0); rob.add(ant); const antB = at(sph(.05, new T.MeshBasicMaterial({ color: 0xff6a2b }), 12), 0, 2.2, 0); rob.add(antB);
  const armL = new T.Group(); armL.add(at(cyl(.07, .07, .6, rbM, 12), 0, -.3, 0)); armL.position.set(-.48, 1.1, 0); armL.rotation.z = .15; rob.add(armL);
  const armR = new T.Group(); armR.add(at(cyl(.07, .07, .6, rbM, 12), 0, -.3, 0)); armR.position.set(.48, 1.1, 0); armR.rotation.z = -.15; rob.add(armR);
  rob.add(at(cyl(.5, .55, .1, mat.steel, 32), 0, .05, 0)); rob.position.set(4.6, yF, -2.6); rob.rotation.y = -.25; R4.add(rob); addHit(rob, 'Pilot · click to say hello', 'robot');
  const holo = new T.Mesh(new T.TorusGeometry(.9, .015, 8, 80), new T.MeshBasicMaterial({ color: 0x3fe0ef, transparent: true, opacity: .6, toneMapped: false })); holo.rotation.x = Math.PI / 2; holo.position.set(4.6, yF + .12, -2.6); R4.add(holo);
  const screens = new T.Group(); for (let i = 0; i < 3; i++) { const s2 = new T.Mesh(new T.PlaneGeometry(1.4, .8), new T.MeshBasicMaterial({ map: tex(280, 160, (x) => { x.fillStyle = 'rgba(30,60,140,.55)'; x.fillRect(0, 0, 280, 160); x.strokeStyle = '#3fe0ef'; x.lineWidth = 3; x.strokeRect(2, 2, 276, 156); x.fillStyle = '#e8fbff'; x.font = '600 20px Inter'; x.fillText(['Invoice → Sheet', 'Lead score 92%', 'Summary ready'][i], 16, 40); x.fillStyle = 'rgba(232,251,255,.6)'; for (let k = 0; k < 4; k++) x.fillRect(16, 62 + k * 22, 120 + ((i + k) % 3) * 40, 8); }), transparent: true, opacity: .85, side: T.DoubleSide, toneMapped: false, depthWrite: false })); s2.position.set(3.2 + i * 1.5, yF + 2.2 - (i % 2) * .25, -D / 2 + 1.2); s2.rotation.y = (1 - i) * .25; screens.add(s2); } R4.add(screens);
  R4.add(sofa(6.5, -.2, yF, -Math.PI / 2, mat.fabric)); R4.add(plant(8.2, -5.4, yF, 1.3)); addWarm(4.8, yF + 2.8, -2, .9);

  // ROOM 5 · Rooftop lounge
  const R5 = new T.Group(); S.add(R5); const yR = y3 + .4;
  R5.add(sofa(-3, -2, yR, 0, mat.fabric2)); R5.add(sofa(-5.6, .2, yR, Math.PI / 2, mat.fabric2));
  const rug = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, .02, 48), M({ color: 0x3b4a6b, roughness: 1 })); rug.position.set(-3, yR + .01, -.2); rug.receiveShadow = true; R5.add(rug);
  // record player
  const rp = new T.Group(); rp.add(at(box(1.0, .5, .6, mat.woodDark), 0, .25, 0)); rp.add(at(box(.9, .06, .55, mat.wood), 0, .53, 0));
  const vinyl = new T.Group(); vinyl.add(at(cyl(.24, .24, .015, mat.black, 48), 0, 0, 0)); vinyl.add(at(cyl(.08, .08, .017, M({ color: 0xff6a2b }), 24), 0, 0, 0)); for (let i = 0; i < 3; i++) { const gr = new T.Mesh(new T.TorusGeometry(.12 + i * .035, .002, 4, 64), M({ color: 0x333740 })); gr.rotation.x = Math.PI / 2; gr.position.y = .009; vinyl.add(gr); }
  vinyl.position.set(-.12, .57, 0); rp.add(vinyl); const tone = new T.Group(); tone.add(at(cyl(.012, .012, .36, mat.steel, 8), 0, 0, .18)); tone.children[0].rotation.x = Math.PI / 2; tone.position.set(.3, .6, -.18); tone.rotation.y = .5; rp.add(tone);
  rp.position.set(-1.2, yR, -4.6); R5.add(rp); addHit(rp, 'Record player · click to play', 'vinyl');
  // telescope
  const ts = new T.Group(); [0, 2.1, 4.2].forEach((a) => { const leg = cyl(.025, .025, 1.3, mat.steel, 8); leg.position.set(Math.cos(a) * .3, .6, Math.sin(a) * .3); leg.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); ts.add(leg); });
  const tube = new T.Group(); tube.add(at(cyl(.09, .12, 1.3, M({ color: 0xd9c9a3, metalness: .6, roughness: .3 }), 24), 0, 0, 0)); tube.children[0].rotation.z = Math.PI / 2; tube.position.set(0, 1.3, 0); tube.rotation.z = .55; ts.add(tube);
  ts.position.set(5.5, yR, 3); ts.rotation.y = -.6; R5.add(ts); addHit(ts, 'Telescope · click to look', 'scope');
  [[-8, -5], [8.5, -5], [9, 3.5]].forEach(([x, z]) => R5.add(plant(x, z, yR, 1.6)));
  const string = new T.Group(); for (let i = 0; i < 12; i++) { const b2 = sph(.05, new T.MeshBasicMaterial({ color: 0xffd28a })); b2.position.set(-8 + i * 1.45, yR + 2.3 - Math.sin(i / 11 * Math.PI) * .35, -5.5); string.add(b2); } R5.add(string);
  addWarm(-2.5, yR + 2.2, -1.5, 1.1);
  const stars = new T.Points((() => { const n = 600, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * .45, r = 150; p[i * 3] = Math.cos(th) * Math.sin(ph) * r; p[i * 3 + 1] = Math.cos(ph) * r * .7 + 20; p[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r; } const g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.BufferAttribute(p, 3)); return g3; })(), new T.PointsMaterial({ color: 0xffffff, size: .6, transparent: true, opacity: 0, depthWrite: false })); S.add(stars);
  const rooms = [R1, R2, R3, R4, R5]; rooms.forEach((r, i) => { r.userData.delay = 2.2 + i * .12; r.scale.setScalar(.001); });

  /* ---------- theme apply ---------- */
  const applyTheme = (t) => {
    theme = t; html.dataset.theme = t; try { localStorage.setItem('dp-exp-theme', t); } catch (e) {}
    const dark = t === 'dark';
    R.setClearColor(dark ? 0x060914 : 0xeef0f4, EMBED ? 0 : 1); S.fog.color.set(dark ? 0x060914 : 0xeef0f4); if (EMBED) S.fog = null;
    hemi.intensity = dark ? .22 : .75; hemi.color.set(dark ? 0x7d8cff : 0xffffff);
    sun.intensity = dark ? .25 : 1.6; sun.color.set(dark ? 0x9fb0ff : 0xfff3e0);
    warm.forEach((l) => { l.intensity = dark ? l.userData.i * 1.6 : l.userData.i * .25; });
    string.children.forEach((b) => b.material.color.set(dark ? 0xffd28a : 0xd9c39a));
    mat.glass.opacity = dark ? .1 : .16; R.toneMappingExposure = dark ? 1.15 : 1.0;
    stars.material.opacity = dark ? .9 : 0;
    $('#thmT').textContent = dark ? 'Day' : 'Night'; $('#thm').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    drawBlueprint();
  };
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 52px Caveat'), document.fonts.load('700 40px "Space Grotesk"')]).catch(() => {}) : Promise.resolve()).then(() => drawBlueprint());
  applyTheme(theme);
  $('#thm').addEventListener('click', () => { applyTheme(theme === 'dark' ? 'light' : 'dark'); click(); });

  /* ---------- camera path (one keyframe per section) ---------- */
  const K = [
    { p: [20, 12, 26], t: [-5, 3.4, 0] },           // outside (building sits right of the title)
    { p: [-4.6, 2.05, 1.4], t: [-5.6, 1.3, -3.4] }, // reports
    { p: [4.4, 1.95, .4], t: [4.1, 1.35, -3.6] },   // whatsapp
    { p: [-4.6, 5.8, 3.4], t: [-5.6, 5.4, -6.2] },  // crm
    { p: [3.2, 5.6, 1.6], t: [3.9, 5.25, -2.6] },   // ai
    { p: [-.2, 9.7, .8], t: [-2.2, 8.1, -4.6] },    // rooftop
    { p: [-26, 18, 30], t: [0, 4, 0] }              // outro
  ].map((k, i) => { const t = new T.Vector3(...k.t); if (SMALL && i > 0 && i < 6) t.x += i % 2 ? 1.0 : -0.3; const p = new T.Vector3(...k.p); if (SMALL && (i === 0 || i === 6)) { t.set(0, 7.5, 0); p.multiplyScalar(1.45); } return { p, t }; });
  const secs = [...document.querySelectorAll('.scroll section')];
  const rail = $('#rail');
  secs.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span>' + s.dataset.room + '</span>'; b.setAttribute('aria-label', 'Go to ' + s.dataset.room); b.addEventListener('click', () => goTo(i)); rail.appendChild(b); });
  const goTo = (i) => { secs[i].scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); };
  document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(+a.dataset.go); }));

  let progress = 0; // 0..secs-1
  const camP = K[0].p.clone(), camT = K[0].t.clone(), wantP = new T.Vector3(), wantT = new T.Vector3();
  const onScroll = () => { const max = document.documentElement.scrollHeight - innerHeight; progress = max > 0 ? (scrollY / max) * (secs.length - 1) : 0; document.body.classList.toggle('scrolled', scrollY > 40); };
  addEventListener('scroll', onScroll, { passive: true });
  const io = new IntersectionObserver((en) => en.forEach((e) => { const c = e.target.querySelector('.card'); if (c) c.classList.toggle('on', e.isIntersecting); const i = secs.indexOf(e.target); if (e.isIntersecting) [...rail.children].forEach((b, k) => b.classList.toggle('on', k === i)); }), { threshold: .55 });
  secs.forEach((s) => io.observe(s));

  /* ---------- interactions ---------- */
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2400); };
  let lampOn = false, ringT = -9, waveT = -9, playing = false, scopeT = -9, musicNodes = null;
  const setPressed = (act, v) => document.querySelectorAll('[data-act="' + act + '"]').forEach((b) => b.setAttribute('aria-pressed', String(v)));
  const startMusic = () => { if (!soundOn) { toast('turn on Sound (top right) to hear it ♪'); return; } if (!audio()) return; if (AC.state === 'suspended') AC.resume();
    const g4 = AC.createGain(); g4.gain.value = .0; g4.gain.linearRampToValueAtTime(.12, AC.currentTime + 1); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g4); g4.connect(master);
    const chords = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]]; let step = 0; const oscs = [];
    const play = () => { const ch = chords[step++ % 4]; ch.forEach((f, k) => { const o = AC.createOscillator(), e = AC.createGain(); o.type = k ? 'triangle' : 'sine'; o.frequency.value = f; e.gain.setValueAtTime(0, AC.currentTime); e.gain.linearRampToValueAtTime(.3, AC.currentTime + .15); e.gain.exponentialRampToValueAtTime(.001, AC.currentTime + 1.9); o.connect(e); e.connect(lp); o.start(); o.stop(AC.currentTime + 2); oscs.push(o); }); };
    play(); const iv = setInterval(play, 2000); musicNodes = { g4, iv }; };
  function stopMusic() { if (musicNodes) { clearInterval(musicNodes.iv); try { musicNodes.g4.gain.linearRampToValueAtTime(0, AC.currentTime + .4); } catch (e) {} musicNodes = null; } }
  const ACT = {
    lamp() { lampOn = !lampOn; setPressed('lamp', lampOn); blip(lampOn ? 520 : 300, .08, 'square', .08); toast(lampOn ? 'lamp on – reports never sleep' : 'lamp off'); },
    phone() { ringT = performance.now() / 1000; for (let i = 0; i < 3; i++) setTimeout(() => blip(1320, .12, 'sine', .12), i * 220); toast('new lead → replied in 40 sec ✓'); },
    deal() { const d = deals.filter((c) => c.userData.col < 3); if (!d.length) { deals.forEach((c, i) => { c.userData.col = i % 3; c.userData.to = null; }); toast('pipeline refilled'); return; } const c = d[0]; c.userData.col++; c.userData.to = performance.now() / 1000; blip(c.userData.col === 3 ? 990 : 660, .15, 'triangle', .1); toast(c.userData.col === 3 ? 'deal won 🎉' : 'deal moved forward →'); },
    robot() { waveT = performance.now() / 1000; [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, .14, 'sine', .1), i * 120)); toast('Pilot: "Hi! I answer your leads 24/7."'); },
    vinyl() { playing = !playing; setPressed('vinyl', playing); if (playing) { startMusic(); toast('now playing: lo-fi for saved hours ♪'); } else { stopMusic(); toast('record stopped'); } },
    scope() { scopeT = performance.now() / 1000; blip(440, .3, 'sine', .08); toast('looking ahead: more growth, less busywork ✨'); }
  };
  document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => ACT[b.dataset.act]()));
  const ray = new T.Raycaster(), mouse = new T.Vector2(); let hover = null; const tip = $('#tip');
  canvas.addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; });
  canvas.addEventListener('click', () => { if (hover) ACT[hover.userData.act](); });
  // cards sit above the canvas; let clicks on empty parts of sections reach the 3D scene
  addEventListener('click', (e) => { if (e.target.closest('.card,.top,.rail,.hero .wrap,.skip,a,button')) return; if (hover) ACT[hover.userData.act](); });
  addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }, { passive: true });

  /* ---------- assembly intro ---------- */
  const INTRO = RM ? 0 : 4.2; let introStart = performance.now() / 1000, introDone = RM;
  const finishIntro = () => { introStart = -99; };
  $('#skip').addEventListener('click', finishIntro);
  layers.forEach((l) => { l.obj.position.copy(l.obj.userData.home).add(l.off); l.obj.rotation.y = l.obj.userData.homeR.y + l.rot; });

  /* ---------- resize & loop ---------- */
  const size = () => { R.setSize(innerWidth, innerHeight, false); C.aspect = innerWidth / innerHeight; C.fov = C.aspect < .8 ? 58 : 42; C.updateProjectionMatrix(); onScroll(); };
  addEventListener('resize', size); size();
  let last = 0;
  const frame = (nowMs) => {
    const now = nowMs / 1000, dt = Math.min(now - (last || now), .05); last = now;
    // intro assembly
    const it = RM ? 99 : now - introStart, k = Math.min(it / INTRO, 1);
    layers.forEach((l) => { const e = easeBack((it - l.delay * .9) / 1.3); l.obj.position.copy(l.obj.userData.home).addScaledVector(l.off, 1 - e); l.obj.rotation.y = l.obj.userData.homeR.y + l.rot * (1 - e); });
    rooms.forEach((r) => { const e = ease((it - r.userData.delay) / .9); r.scale.setScalar(Math.max(.001, e)); });
    if (!introDone) { $('#pct').textContent = Math.round(k * 100) + '%'; $('#barI').style.width = k * 100 + '%'; if (k >= 1) { introDone = true; $('#loader').classList.add('done'); document.body.classList.add('ready'); } }
    // camera: cinematic orbit during intro, then scroll keyframes
    const i0 = Math.min(Math.floor(progress), K.length - 2), f = progress - i0, sm = f * f * (3 - 2 * f);
    wantP.lerpVectors(K[i0].p, K[i0 + 1].p, sm); wantT.lerpVectors(K[i0].t, K[i0 + 1].t, sm);
    if (EMBED) { const a = .9 + Math.sin(now * .12) * .35; wantP.set(Math.cos(a) * 38, 17, Math.sin(a) * 38); wantT.set(0, 3.2, 0); }
    else if (!introDone) { const a = (1 - ease(k)) * 1.2; wantP.set(Math.cos(.9 + a) * 34, 15 + (1 - ease(k)) * 10, Math.sin(.9 + a) * 34); }
    if (progress < .02 && introDone && !RM) { const a = Math.sin(now * .08) * .12; wantP.applyAxisAngle(new T.Vector3(0, 1, 0), a); }
    if (now - scopeT < 4) { const s = Math.sin(Math.min((now - scopeT) / 4, 1) * Math.PI); wantT.lerp(new T.Vector3(40, 60, -60), s * .85); stars.material.opacity = Math.max(stars.material.opacity, s); }
    else if (theme !== 'dark') stars.material.opacity = Math.max(0, stars.material.opacity - dt);
    const mx = mouse.x * (progress < .5 ? .8 : .25), my = mouse.y * .25;
    const damp = RM ? 1 : 1 - Math.pow(.0015, dt);
    camP.lerp(new T.Vector3(wantP.x + mx, wantP.y + my, wantP.z), damp); camT.lerp(wantT, damp);
    C.position.copy(camP); C.lookAt(camT);
    // live objects
    if (Math.floor(now * 2) !== frame.lastChart) { frame.lastChart = Math.floor(now * 2); drawChart(now); }
    const lt = lampOn ? 1 : 0; bulb.material.emissiveIntensity += (lt * 3 - bulb.material.emissiveIntensity) * .2; lampL.intensity += (lt * 6 - lampL.intensity) * .2;
    const rt = now - ringT; phone.rotation.z = rt < 1.2 ? Math.sin(rt * 60) * .06 * (1 - rt / 1.2) : 0;
    bubbles.forEach((b, i) => { const t2 = rt - i * .5; const o = t2 > 0 && t2 < 3 ? Math.min(t2 * 3, 1) * Math.min((3 - t2) * 2, 1) : 0; b.material.opacity = o; b.position.y = yG + 1.8 + Math.max(t2, 0) * .25; b.position.x = 4.8 + (i - 1) * .5; });
    deals.forEach((c) => { const tx = colX(Math.min(c.userData.col, 3)); c.position.x += (tx - c.position.x) * .12; c.rotation.z = (tx - c.position.x) * .15; });
    const wt = now - waveT; armR.rotation.z = wt < 2.4 ? -2.6 + Math.sin(wt * 10) * .35 : lerp(armR.rotation.z, -.15, .1); rob.position.y = yF + Math.sin(now * 1.6) * .04;
    eL.scale.y = eR.scale.y = (Math.sin(now * 1.3) > .985 || (wt < 2.4 && wt % .8 < .1)) ? .1 : 1; antB.material.color.setHSL((now * .1) % 1, .9, .6);
    holo.scale.setScalar(1 + Math.sin(now * 2) * .05); holo.material.opacity = .35 + Math.sin(now * 2) * .2; screens.children.forEach((s2, i) => { s2.position.y = yF + 2.2 - (i % 2) * .25 + Math.sin(now + i) * .04; });
    if (playing) { vinyl.rotation.y -= dt * 3.5; tone.rotation.y += (.15 - tone.rotation.y) * .05; } else tone.rotation.y += (.5 - tone.rotation.y) * .05;
    // hover
    if (introDone) { ray.setFromCamera(mouse, C); const hit = ray.intersectObjects(INTER, false)[0]; const h = hit && hit.distance < 14 ? hit.object : null;
      if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : ''; document.body.style.cursor = h ? 'pointer' : ''; tip.textContent = h ? h.userData.label : ''; tip.classList.toggle('on', !!h); } }
    R.render(S, C);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
