import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fit } from './fit.js';

// Real part models (CC BY, credits in README). Loaded after the page is already usable with the
// code-built placeholders, then swapped in.
const H = Math.PI / 2;
const FILES = ['mobo', 'cpu', 'aircooler', 'gpu3070', 'gpu3080', 'storage'];

// Files are fetched one after another with a pause between them, and every texture is handed to the
// GPU on its own frame, so the page never freezes while the models arrive.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export async function loadAssets(renderer) {
  const loader = new GLTFLoader();
  const s = [];
  for (const f of FILES) {
    const g = await loader.loadAsync(`models/${f}.glb`);
    s.push(g);
    const seen = new Set();
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (o.material[k]) seen.add(o.material[k]);
    });
    for (const t of seen) { renderer.initTexture(t); await pause(40); }
    await pause(120);
  }
  const find = (i, prefix) => { let n = null; s[i].scene.traverse((o) => { if (!n && o.name.startsWith(prefix)) n = o; }); return n; };
  const raw = {
    mobo: find(0, 'MotherBoard'), ram: find(0, 'RAM'), cpu: find(1, 'GLTF_SceneRootNode'), cooler: find(2, 'Cooler_Master'),
    gpu3070: find(3, 'RTX3070'), gpu3080: find(4, 'body'), nvme: find(5, 'Cube_3'), nvmeSink: find(5, 'Cube001_4'), hdd: find(5, 'Cube002_6'),
  };
  for (const [k, n] of Object.entries(raw)) {
    if (!n) throw new Error('model part missing: ' + k);
    n.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  }
  return raw;
}

// The board and memory models have plain blue accent pieces: hand those to the PC's own glow material.
function tint(obj, pc, on = true) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const c = o.material.color;
    if (!o.material.map && c.b > 0.45 && c.r < 0.35) { o.material = on ? pc.m.rgb : pc.m.dark; o.castShadow = !on; }
  });
  return obj;
}

export function realPart(raw, id, pc, o) {
  let g = null;
  if (id === 'mobo') g = tint(fit(raw.mobo.clone(true), [0, 0, 0], 3.05, [0.5, 0.5, 0]), pc);
  else if (id === 'cpu') g = fit(raw.cpu.clone(true), [H, 0, 0], 0.4, [0.5, 0.5, 0]);
  else if (id === 'cooler' && o.type === 'air') g = fit(raw.cooler.clone(true), [0, 0, -H], o.big ? 1.72 : 1.5, [0.5, 0.5, 0]);
  else if (id === 'gpu') g = fit(raw[o.model].clone(true), o.model === 'gpu3080' ? [-H, 0, 0] : [2 * H, 0, 0], o.len, [0, 1, 0]);
  else if (id === 'ram') {
    g = new THREE.Group();
    for (const x of o.sticks === 4 ? [-0.141, -0.047, 0.047, 0.141] : [-0.047, 0.141]) {
      const stick = tint(fit(raw.ram.clone(true), [0, 0, 0], 1.317, [0.5, 0.5, 0]), pc, o.rgb);
      stick.position.x = x;
      g.add(stick);
    }
  } else if (id === 'storage') {
    g = new THREE.Group();
    g.add(fit(raw[o.sink ? 'nvmeSink' : 'nvme'].clone(true), [H, 0, 0], 0.76, [0.5, 0.5, 0]));
    if (o.hdd) {
      const h = fit(raw.hdd.clone(true), [0, 0, 0], 1.47, [0.5, 0.5, 0.5]);
      h.position.set(1.934, -2.275, 0.928);
      g.add(h);
    }
  }
  if (g) g.userData.shared = true; // geometry belongs to the loaded asset, never dispose it
  return g;
}
