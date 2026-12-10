import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BASE, CATS, BUILDS, catById, totalOf, money } from './data.js';
import * as P from './parts.js';
import { loadAssets, realPart } from './real.js';

const $ = (id) => document.getElementById(id);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const SPACING = 6.7, YAW = -0.45, BG = '#08090c';
const PIN_CATS = ['cooler', 'gpu', 'ram', 'cpu', 'storage'];
const PIN_OFF = { cooler: [0.4, 0.9, 0.9], gpu: [1.5, 0.3, 0.64], ram: [0, 0.85, 0.3], cpu: [0, 0.42, 0.05], storage: [0, -0.3, 0.05] };

// ----------------------------------------------------------------- renderer
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 40, 90);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.95;
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);

// post: soft contact shadows + glow on the RGB parts
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.5, 0.7, 1.6);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.HemisphereLight('#dfe4ff', '#1a1c24', 1.1));
const key = new THREE.DirectionalLight('#ffffff', 2.8);
key.position.set(9, 20, 16);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -24, right: 24, top: 16, bottom: -14, near: 1, far: 70 });
key.shadow.radius = 5;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.03;
scene.add(key, key.target);

const floor = new THREE.Mesh(new THREE.CircleGeometry(140, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#16181f', roughness: 0.62, metalness: 0.1 }));
floor.receiveShadow = true;
scene.add(floor);

// ---------------------------------------------------------------------- PCs
let assets = null;
function partFor(pc, id) {
  if (assets && pc.real && catById[id]) {
    const real = realPart(assets, id, pc, catById[id].options[pc.pick[id]]);
    if (real) return real;
  } else if (assets && pc.real && id === 'mobo') return realPart(assets, id, pc, null);
  const o = (cat) => catById[cat].options[pc.pick[cat]];
  switch (id) {
    case 'cpu': return P.makeCpu(pc.m, o('cpu'));
    case 'cooler': return P.makeCooler(pc.m, o('cooler'));
    case 'gpu': return P.makeGpu(pc.m, o('gpu'));
    case 'ram': return P.makeRam(pc.m, o('ram'));
    case 'storage': return P.makeStorage(pc.m, o('storage'));
    case 'mobo': return P.makeMobo(pc.m);
    case 'psu': return P.makePsu(pc.m);
    case 'fansF': return P.makeFrontFans(pc.m);
    case 'fanR': return P.makeRearFan(pc.m);
  }
}
function collectRotors(pc) {
  pc.rotors = [];
  pc.group.traverse((o) => { if (o.userData.rotor) pc.rotors.push(o); });
}
function buildPC(i) {
  const pick = { ...BUILDS[i].pick };
  const caseHex = catById.case.options[pick.case].color, rgbHex = catById.rgb.options[pick.rgb].color;
  const m = P.makeMats(caseHex, rgbHex);
  const group = new THREE.Group();
  group.position.x = (i - 2) * SPACING;
  group.rotation.y = YAW;
  const light = new THREE.PointLight(rgbHex, 7, 8, 1.6);
  light.position.set(0.6, 3.1, 0.2);
  group.add(light);
  const pc = { i, build: BUILDS[i], pick, m, group, light, slots: {}, rotors: [], E: 0, Et: 0, x0: group.position.x, xOff: 0, lift: 0,
    rgbT: new THREE.Color(rgbHex), caseT: new THREE.Color(caseHex) };
  group.userData.pc = pc;
  const { frame, side } = P.makeCase(m);
  group.add(frame);
  for (const [id, s] of Object.entries(P.SLOTS)) {
    const holder = new THREE.Group();
    holder.position.fromArray(s.home);
    holder.userData.slot = id;
    const obj = id === 'side' ? side : partFor(pc, id);
    obj.userData.s = 1;
    holder.add(obj);
    group.add(holder);
    pc.slots[id] = { id, holder, obj, home: new THREE.Vector3(...s.home), off: new THREE.Vector3(...s.off), d: s.d, cat: s.cat, dying: [] };
  }
  collectRotors(pc);
  scene.add(group);
  return pc;
}
function swap(pc, id) {
  const slot = pc.slots[id];
  slot.dying.push(slot.obj);
  const obj = partFor(pc, id);
  obj.userData.s = 0;
  obj.scale.setScalar(0.001);
  slot.holder.add(obj);
  slot.obj = obj;
  collectRotors(pc);
}
// The detailed models are heavy, so only the PC that is open carries them; the rest keep the light stand-ins.
const REAL_IDS = ['mobo', 'cpu', 'cooler', 'gpu', 'ram', 'storage'];
function setReal(pc, on) {
  if (!assets || !pc || !!pc.real === on) return;
  pc.real = on;
  for (const id of REAL_IDS) swap(pc, id);
}
// Every PC shows the detailed models while the device keeps up. A phone, or a device that turned out
// slow (lite), only gets them on the PC in front.
let lite = false;
function syncReal() {
  if (!assets) return;
  const front = sel >= 0 ? sel : Math.round(pan / SPACING + (BUILDS.length - 1) / 2);
  for (const pc of pcs) setReal(pc, lite || narrow ? pc.i === front : true);
}
function dispose(obj) {
  if (obj.userData.shared) return;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    if (o.material.map) { o.material.map.dispose(); o.material.dispose(); }
  });
}

// ----------------------------------------------------------------------- UI
const tagsEl = $('tags'), pinsEl = $('pins'), catsEl = $('cats');
let pcs = [], sel = -1, openCat = 'cpu', hover = -1;
const cart = [];
const tags = [], pins = {};

function makeTags() {
  pcs.forEach((pc, i) => {
    const el = document.createElement('div');
    el.className = 'tag';
    el.addEventListener('click', () => select(i));
    el.addEventListener('pointerenter', () => { hover = i; });
    el.addEventListener('pointerleave', () => { if (hover === i) hover = -1; });
    tagsEl.appendChild(el);
    tags.push(el);
    updateTag(pc);
  });
  for (const cat of PIN_CATS) {
    const el = document.createElement('div');
    el.className = 'pin';
    el.textContent = catById[cat].name;
    el.addEventListener('click', () => { openCat = cat; renderCats(); });
    pinsEl.appendChild(el);
    pins[cat] = el;
  }
}
function updateTag(pc) {
  const rgb = catById.rgb.options[pc.pick.rgb].color;
  tags[pc.i].innerHTML = `<b>${pc.build.name}</b><small>${pc.build.tag}</small><i style="--c:${rgb}">${money(totalOf(pc.pick))}</i>`;
}
function renderCats() {
  const pc = pcs[sel];
  if (!pc) return;
  catsEl.innerHTML = CATS.map((c) => {
    const cur = c.options[pc.pick[c.id]];
    const sw = (o) => (c.swatch ? `<i class="sw" style="background:${o.color}"></i>` : '');
    const opts = c.options.map((o, j) => {
      const d = o.price - cur.price;
      const price = o === cur ? '✓' : d === 0 ? '' : (d > 0 ? '+' : '−') + money(Math.abs(d));
      return `<button class="opt${o === cur ? ' on' : ''}" type="button" data-i="${j}">${sw(o)}<span class="o-n">${o.name}${o.spec ? `<small>${o.spec}</small>` : ''}</span><span class="o-p">${price}</span></button>`;
    }).join('');
    return `<div class="cat${c.id === openCat ? ' open' : ''}" data-cat="${c.id}"><button class="cat-h" type="button"><span class="cat-n">${c.name}</span><span class="cat-v">${sw(cur)}${cur.name}</span></button><div class="opts"><div>${opts}</div></div></div>`;
  }).join('');
  $('total').textContent = money(totalOf(pc.pick));
  for (const cat of PIN_CATS) pins[cat].classList.toggle('on', cat === openCat);
}
catsEl.addEventListener('click', (e) => {
  const catEl = e.target.closest('.cat');
  if (!catEl) return;
  const cat = catEl.dataset.cat, opt = e.target.closest('.opt');
  if (opt) return setPick(cat, +opt.dataset.i);
  if (e.target.closest('.cat-h')) {
    openCat = openCat === cat ? null : cat;
    catsEl.querySelectorAll('.cat').forEach((el) => el.classList.toggle('open', el.dataset.cat === openCat));
    for (const c of PIN_CATS) pins[c].classList.toggle('on', c === openCat);
  }
});
function setPick(cat, j) {
  const pc = pcs[sel];
  if (!pc || pc.pick[cat] === j) return;
  pc.pick[cat] = j;
  const o = catById[cat].options[j];
  if (cat === 'case') pc.caseT.set(o.color);
  else if (cat === 'rgb') { pc.rgbT.set(o.color); setGlow(o.color); }
  else swap(pc, cat);
  renderCats();
  updateTag(pc);
}
const setGlow = (hex) => document.documentElement.style.setProperty('--glow', hex === '#ffffff' ? '#e9ecf2' : hex);

function select(i) {
  if (sel === i) return;
  sel = i;
  const pc = pcs[i];
  document.body.classList.add('detail');
  $('panel').setAttribute('aria-hidden', 'false');
  $('pName').textContent = pc.build.name;
  $('pTag').textContent = pc.build.tag;
  $('base').textContent = `Суурь: ${BASE.name} · ${money(BASE.price)}`;
  setGlow(catById.rgb.options[pc.pick.rgb].color);
  drag.az = drag.el = 0;
  pcs.forEach((p) => { p.xOff = p.i === i ? 0 : Math.sign(p.i - i) * 46; p.Et = 0; });
  clearTimeout(select.t);
  select.t = setTimeout(() => { if (sel === i) setExplode(true); }, 420);
  setExplode(false);
  renderCats();
}
function back() {
  if (sel < 0) return;
  clearTimeout(select.t);
  pan = pcs[sel].x0;
  pcs.forEach((p) => { p.xOff = 0; p.Et = 0; });
  sel = -1;
  document.body.classList.remove('detail');
  $('panel').setAttribute('aria-hidden', 'true');
  setGlow('#19d3ff');
}
function setExplode(on) {
  const pc = pcs[sel];
  if (!pc) return;
  pc.Et = on ? 1 : 0;
  $('toggle').textContent = on ? 'Угсрах' : 'Задлах';
}
$('toggle').addEventListener('click', () => setExplode(pcs[sel].Et < 0.5));
$('back').addEventListener('click', back);
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('drawer').classList.contains('open')) openDrawer(false); else back(); } });

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}
function renderCart() {
  $('cartN').textContent = cart.length;
  $('cartTotal').textContent = money(cart.reduce((s, c) => s + c.total, 0));
  $('cartList').innerHTML = cart.length
    ? cart.map((c, i) => `<div class="cart-item"><header><span>${c.name}</span><span>${money(c.total)}</span></header><p>${c.parts.join(' · ')}</p><button type="button" data-rm="${i}">Хасах</button></div>`).join('')
    : '<p class="empty">Сагс хоосон байна.</p>';
}
function openDrawer(on) {
  $('drawer').classList.toggle('open', on);
  $('drawer').setAttribute('aria-hidden', String(!on));
}
$('add').addEventListener('click', () => {
  const pc = pcs[sel];
  cart.push({ name: pc.build.name, total: totalOf(pc.pick), parts: CATS.map((c) => c.options[pc.pick[c.id]].name + (c.swatch ? ` (${c.name.toLowerCase()})` : '')) });
  renderCart();
  setExplode(false);
  toast(`«${pc.build.name}» сагсанд нэмэгдлээ`);
});
$('cartBtn').addEventListener('click', () => openDrawer(true));
$('drawerX').addEventListener('click', () => openDrawer(false));
$('cartList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rm]');
  if (b) { cart.splice(+b.dataset.rm, 1); renderCart(); }
});

// ------------------------------------------------------------------ pointer
const ptr = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
const drag = { on: false, moved: 0, x: 0, y: 0, az: 0, el: 0 };
// On a phone the row does not fit: show one PC at a time and let a sideways swipe move along the row.
let pan = 0;
const PAN_VIEW = 9.6, panMax = () => ((BUILDS.length - 1) / 2) * SPACING;
let ptrDirty = false, hot = null;
canvas.addEventListener('pointerdown', (e) => { drag.on = true; drag.moved = 0; drag.x = e.clientX; drag.y = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ptrDirty = true;
  if (!drag.on) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (sel < 0 && narrow) pan = THREE.MathUtils.clamp(pan - dx * (PAN_VIEW / W), -panMax() - 1.5, panMax() + 1.5);
  if (sel >= 0) {
    drag.az = THREE.MathUtils.clamp(drag.az - dx * 0.006, -1.7, 0.9);
    drag.el = THREE.MathUtils.clamp(drag.el + dy * 0.004, -0.22, 0.75);
  }
});
canvas.addEventListener('pointerup', (e) => {
  drag.on = false;
  if (sel < 0 && narrow) pan = THREE.MathUtils.clamp(Math.round(pan / SPACING) * SPACING, -panMax(), panMax());
  if (drag.moved > 7) return;
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const hit = pickAt();
  if (!hit) return;
  if (sel < 0) select(hit.pc.i);
  else if (hit.pc.i === sel && hit.cat) { openCat = hit.cat; renderCats(); }
});
canvas.addEventListener('pointerleave', () => { hover = -1; });
function pickAt() {
  ray.setFromCamera(ptr, camera);
  const groups = sel < 0 ? pcs.map((p) => p.group) : [pcs[sel].group];
  for (const h of ray.intersectObjects(groups, true)) {
    let o = h.object, cat = null, pc = null;
    if (o.material.transparent && o.material.opacity < 0.5) continue; // look through the glass
    for (; o; o = o.parent) {
      if (o.userData.slot && !cat) cat = P.SLOTS[o.userData.slot].cat || null;
      if (o.userData.pc) { pc = o.userData.pc; break; }
    }
    if (pc) return { pc, cat };
  }
  return null;
}

// -------------------------------------------------------------------- frame
let W = 1, H = 1, aspect = 1, narrow = false, D = 0, last = performance.now(), snap = false, intro = 1;
const camPos = new THREE.Vector3(0, 7, 60), camTgt = new THREE.Vector3(0, 2.3, 0);
const wantPos = new THREE.Vector3(), wantTgt = new THREE.Vector3(), v = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
// Drop the render resolution when the device cannot keep up.
let quality = 1, slowT = 0, slowN = 0;
function watchSpeed(dt) {
  if (dt >= 0.1 || snap || performance.now() < 6000) return;
  slowT += dt;
  if (++slowN < 50) return;
  const avg = slowT / slowN;
  slowT = slowN = 0;
  if (avg <= 1 / 38) return;
  if (!lite && !narrow) lite = true;
  else if (quality > 0.55) { quality *= 0.8; resize(); }
}
function resize() {
  W = innerWidth; H = innerHeight; aspect = W / H; narrow = W < 760;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * quality);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(W, H);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function frame(now) {
  const dt = snap ? 10 : Math.min(0.1, (now - last) / 1000);
  last = now;
  const k = (r) => 1 - Math.exp(-dt * r);
  D += ((sel >= 0 ? 1 : 0) - D) * k(4);
  intro += (0 - intro) * k(1.6);

  if (ptrDirty && !drag.on) {
    ptrDirty = false;
    const hit = pickAt();
    if (sel < 0) hover = hit ? hit.pc.i : -1;
    hot = sel >= 0 && hit && hit.cat ? hit.cat : null;
    canvas.style.cursor = (sel < 0 && hit) || hot ? 'pointer' : sel >= 0 ? 'grab' : '';
  }

  for (const pc of pcs) {
    pc.E += (pc.Et - pc.E) * k(2.6);
    if (Math.abs(pc.Et - pc.E) < 0.0005) pc.E = pc.Et;
    const g = pc.group;
    g.position.x += (pc.x0 + pc.xOff - g.position.x) * k(3.2);
    g.position.y += ((sel < 0 && hover === pc.i ? 0.28 : 0) - g.position.y) * k(8);
    g.visible = Math.abs(g.position.x - pc.x0) < 40;
    for (const s of Object.values(pc.slots)) {
      const t = smooth(clamp01(pc.E * 1.3 - s.d));
      s.holder.position.copy(s.home).addScaledVector(s.off, t);
      const o = s.obj;
      if (o.userData.s < 1) { o.userData.s = Math.min(1, o.userData.s + (1.002 - o.userData.s) * k(9)); o.scale.setScalar(Math.max(0.001, o.userData.s)); }
      for (let i = s.dying.length - 1; i >= 0; i--) {
        const dobj = s.dying[i];
        dobj.userData.s -= dobj.userData.s * k(14) + dt * 0.4;
        dobj.position.z += dt * 2.5;
        if (dobj.userData.s <= 0.02) { s.holder.remove(dobj); dispose(dobj); s.dying.splice(i, 1); collectRotors(pc); }
        else dobj.scale.setScalar(dobj.userData.s);
      }
    }
    pc.m.glass.opacity = 0.2 - 0.1 * pc.E;
    pc.m.rgb.emissive.lerp(pc.rgbT, k(5));
    pc.light.color.copy(pc.m.rgb.emissive);
    pc.light.intensity = 7 - 4 * pc.E;
    pc.m.shell.color.lerp(pc.caseT, k(5));
    const spin = dt * (11 - 8 * pc.E);
    if (!snap) for (const r of pc.rotors) r.rotation.z += spin;
  }

  // camera
  const kO = Math.max(1, 1.75 / aspect);
  wantTgt.set(narrow ? pan : 0, narrow ? 5.6 : 4.4, 0);
  if (narrow) wantPos.set(pan, 7.4, (PAN_VIEW / (2 * Math.tan(Math.PI / 12) * aspect)) * (1 + intro * 0.5));
  else wantPos.set(ptr.x * 1.6, 6.4 + ptr.y * 0.6, 37 * kO * (1 + intro * 0.5));
  if (sel >= 0) {
    const pc = pcs[sel], E = pc.E;
    const viewAspect = narrow ? W / (H * 0.5) : (W - 420) / H;
    const kD = Math.max(1, (narrow ? 2.3 : 1.2) / viewAspect);
    const az = 0.72 + drag.az, el = 0.3 + drag.el, dist = (13 + 3.5 * E) * kD;
    v.set(0.1, 2.55, 0.1 + 2.3 * E);
    const lt = v.clone();
    v.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(lt);
    const toWorld = (p) => p.applyAxisAngle(yAxis, YAW).setX(p.x + pc.x0);
    toWorld(v); toWorld(lt);
    wantPos.lerp(v, smooth(D));
    wantTgt.lerp(lt, smooth(D));
    if (D > 0.98) { wantPos.copy(v); wantTgt.copy(lt); }
  }
  camPos.lerp(wantPos, k(3.4));
  camTgt.lerp(wantTgt, k(3.4));
  camera.position.copy(camPos);
  camera.lookAt(camTgt);
  if (narrow) camera.setViewOffset(W, H, 0, D * H * 0.17, W, H);
  else camera.setViewOffset(W, H, D * 210, 0, W, H);
  scene.fog.near = camPos.length() + 6;
  scene.fog.far = camPos.length() + 60;
  key.target.position.set(camTgt.x * 0.6, 0, 0);
  key.position.set(key.target.position.x + 9, 20, 16);

  watchSpeed(dt);
  syncReal();
  composer.render();

  // html overlays
  camera.updateMatrixWorld();
  pcs.forEach((pc, i) => {
    v.set(pc.group.position.x - 0.4, -0.15, 2.6).project(camera);
    const a = (1 - clamp01(D * 2.2)) * (1 - clamp01(intro * 3 - 0.4));
    const el = tags[i];
    el.style.opacity = a.toFixed(3);
    el.style.pointerEvents = a > 0.5 ? 'auto' : 'none';
    el.style.transform = `translate3d(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px, 0)`;
    el.classList.toggle('hot', hover === i);
  });
  for (const cat of PIN_CATS) {
    const el = pins[cat], pc = pcs[sel];
    const a = pc ? clamp01((pc.E - 0.72) / 0.2) * clamp01(D * 2 - 1) : 0;
    el.style.opacity = a.toFixed(3);
    el.style.pointerEvents = a > 0.5 ? 'auto' : 'none';
    if (!pc || a === 0) continue;
    const o = PIN_OFF[cat];
    v.set(o[0], o[1], o[2]);
    pc.slots[cat].holder.localToWorld(v).project(camera);
    el.style.transform = `translate3d(${((v.x * 0.5 + 0.5) * W + 14).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H - 13).toFixed(1)}px, 0)`;
  }
  snap = false;
  requestAnimationFrame(frame);
}

async function start() {
  try { await Promise.all([document.fonts.load('800 60px Montserrat'), document.fonts.load('500 14px "Golos Text"')]); } catch (e) { /* fallback fonts */ }
  pcs = BUILDS.map((_, i) => buildPC(i));
  makeTags();
  renderCart();
  resize();
  canvas.classList.add('ready');
  setTimeout(() => loadAssets(renderer).then((raw) => {
    assets = raw;
  }).catch((e) => console.warn("3D models not loaded, keeping placeholders:", e.message)), 3200);
  requestAnimationFrame(frame);
  window.__pc = { select, back, setPick, setExplode, settle() { snap = true; }, get state() { return { sel, D, E: pcs.map((p) => p.E) }; } };
}
start();
