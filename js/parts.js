import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Case: x = depth (front panel at +x), y = up, z = width (glass side at +z). Origin on the floor.
const FONT = 'Montserrat, Arial, sans-serif';

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}
const B = (w, h, d, mat, x, y, z, shadow) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, shadow);
const R = (w, h, d, r, mat, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);

export function labelTexture(lines, { w = 512, h = 256, bg = '#15161a', fg = '#ffffff', sizes = [], accent = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (accent) { g.fillStyle = accent; g.fillRect(w * 0.08, h * 0.86, w * 0.22, h * 0.05); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const total = lines.reduce((s, _, i) => s + (sizes[i] || 60) * 1.15, 0);
  let y = (h - total) / 2;
  lines.forEach((t, i) => {
    const px = sizes[i] || 60;
    g.font = `800 ${px}px ${FONT}`;
    g.fillStyle = Array.isArray(fg) ? fg[i] : fg;
    y += px * 0.575;
    g.fillText(t, w / 2, y, w * 0.92);
    y += px * 0.575;
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const labelMat = (tex, opts = {}) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2, ...opts });

export function makeMats(caseHex, rgbHex) {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  return {
    shell: S({ color: caseHex, roughness: 0.42, metalness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#10131a', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 0.35 }),
    pcb: S({ color: '#0f1a17', roughness: 0.55, metalness: 0.25 }),
    dark: S({ color: '#191a1f', roughness: 0.48, metalness: 0.45 }),
    black: S({ color: '#0a0a0c', roughness: 0.6, metalness: 0.1 }),
    steel: S({ color: '#c5c8ce', roughness: 0.26, metalness: 1 }),
    fin: S({ color: '#9da3ad', roughness: 0.34, metalness: 1 }),
    gold: S({ color: '#d9b65c', roughness: 0.35, metalness: 1 }),
    chip: S({ color: '#1f6b3c', roughness: 0.6, metalness: 0.1 }),
    rgb: S({ color: '#050505', emissive: rgbHex, emissiveIntensity: 2.6, roughness: 0.4 }),
    blade: S({ color: '#2a2d35', roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.9 }),
  };
}

// Fan: axis along local z. The rotor carries userData.rotor so the main loop can spin it.
export function makeFan(s, m, rgb = true) {
  const g = new THREE.Group();
  const t = 0.24, r = s * 0.45, bar = 0.07 * s, e = (s - bar) / 2;
  g.add(B(s, bar, t, m.black, 0, e, 0), B(s, bar, t, m.black, 0, -e, 0), B(bar, s, t, m.black, e, 0, 0), B(bar, s, t, m.black, -e, 0, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.036 * s, 8, 44), rgb ? m.rgb : m.dark, 0, 0, t / 2 - 0.03, false));
  const rotor = new THREE.Group();
  rotor.userData.rotor = true;
  rotor.add(mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, t * 0.7, 20).rotateX(Math.PI / 2), m.dark));
  for (let i = 0; i < 7; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i / 7) * Math.PI * 2;
    const bl = B(r * 0.64, r * 0.38, 0.02, m.blade, r * 0.62, 0, 0, false);
    bl.rotation.x = 0.5;
    arm.add(bl);
    rotor.add(arm);
  }
  g.add(rotor);
  return g;
}

export function makeCase(m) {
  const frame = new THREE.Group(), side = new THREE.Group();
  const y0 = 0.12, H = 4.8, yc = y0 + H / 2;
  for (const x of [-1.9, 1.9]) for (const z of [-0.8, 0.8]) frame.add(B(0.45, y0, 0.3, m.black, x, y0 / 2, z));
  frame.add(B(4.6, H, 0.06, m.shell, 0, yc, -1.07));            // motherboard tray side
  frame.add(B(4.6, 0.06, 2.2, m.shell, 0, y0 + H - 0.03, 0));   // top
  frame.add(B(3.3, 0.02, 1.5, m.black, -0.2, y0 + H + 0.005, 0, false));
  frame.add(B(4.6, 0.06, 2.2, m.shell, 0, y0 + 0.03, 0));       // bottom
  frame.add(B(0.06, H, 2.2, m.shell, -2.27, yc, 0));            // rear
  frame.add(R(0.14, H, 2.2, 0.05, m.shell, 2.25, yc, 0));       // front
  frame.add(B(0.02, 3.7, 0.05, m.rgb, 2.325, yc + 0.2, 0.62, false));
  frame.add(B(4.46, 0.05, 2.1, m.shell, 0, 1.22, 0));           // PSU shroud top
  frame.add(B(4.6, 0.1, 0.06, m.shell, 0, y0 + H - 0.05, 1.07), B(0.1, H, 0.06, m.shell, 2.25, yc, 1.07), B(0.1, H, 0.06, m.shell, -2.25, yc, 1.07));
  const glass = B(4.4, 3.6, 0.04, m.glass, 0, 3.05, 1.08, false);
  glass.renderOrder = 5;
  side.add(glass);
  side.add(B(4.4, 1.06, 0.05, m.shell, 0, 0.72, 1.07));
  const logo = mesh(new THREE.PlaneGeometry(1.3, 0.26),
    new THREE.MeshBasicMaterial({ map: labelTexture(['GOSTORE'], { w: 512, h: 104, bg: null, fg: '#8f95a3', sizes: [70] }), transparent: true }), -1.3, 0.72, 1.1, false);
  side.add(logo);
  return { frame, side };
}

// Origin at board centre, components rise along +z.
export function makeMobo(m) {
  const g = new THREE.Group();
  g.add(B(2.6, 3.1, 0.05, m.pcb, 0, 0, 0));
  const zc = (h) => 0.025 + h / 2;
  g.add(B(0.66, 0.66, 0.05, m.black, -0.25, 0.75, zc(0.05)));              // socket frame
  g.add(R(0.46, 1.6, 0.46, 0.05, m.dark, -1.05, 0.75, zc(0.46)));          // rear I/O shroud
  g.add(B(0.02, 1.2, 0.03, m.rgb, -0.83, 0.75, 0.4, false));
  g.add(R(1.0, 0.26, 0.28, 0.04, m.dark, -0.2, 1.36, zc(0.28)));           // top VRM heatsink
  for (const x of [0.45, 0.57, 0.69, 0.81]) g.add(B(0.05, 1.42, 0.07, m.black, x, 0.7, zc(0.07)));
  g.add(B(0.14, 0.62, 0.16, m.black, 1.2, 0.5, zc(0.16)));                 // 24-pin
  for (const y of [-0.35, -0.75, -1.15]) g.add(B(1.7, 0.07, 0.1, y === -0.35 ? m.steel : m.black, -0.35, y, zc(0.1)));
  g.add(R(0.74, 0.62, 0.12, 0.03, m.dark, 0.72, -0.78, zc(0.12)));         // chipset heatsink
  g.add(B(0.5, 0.03, 0.02, m.rgb, 0.72, -0.98, 0.15, false));
  g.add(B(0.9, 0.26, 0.02, m.black, -0.1, 0.05, zc(0.02)));                // M.2 slot
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12).rotateX(Math.PI / 2), m.dark, -0.55 + i * 0.12, 1.12, zc(0.14)));
  return g;
}

export function makePsu(m) {
  const g = new THREE.Group();
  g.add(R(1.5, 0.86, 1.5, 0.04, m.dark, 0, 0, 0));
  const lab = mesh(new THREE.PlaneGeometry(1.1, 0.5), labelMat(labelTexture(['750W', '80+ GOLD'], { w: 512, h: 232, sizes: [110, 44], fg: ['#fff', '#d9b65c'] })), 0, 0, 0.752, false);
  g.add(lab);
  const fan = makeFan(1.2, m, false);
  fan.rotation.x = Math.PI / 2; fan.position.y = -0.34;
  g.add(fan);
  return g;
}

// Origin at chip centre; chip face looks toward +z.
export function makeCpu(m, o) {
  const g = new THREE.Group();
  g.add(B(0.46, 0.46, 0.03, m.chip, 0, 0, 0));
  g.add(R(0.38, 0.38, 0.06, 0.02, m.steel, 0, 0, 0.04));
  g.add(mesh(new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshStandardMaterial({ map: labelTexture(['AMD', ...o.label], { w: 256, h: 256, bg: '#c9ccd2', fg: '#2a2d33', sizes: [40, 46, 54] }), roughness: 0.32, metalness: 0.8 }), 0, 0, 0.072, false));
  return g;
}

// Origin on top of the chip.
export function makeCooler(m, o) {
  const g = new THREE.Group();
  if (o.type === 'air') {
    g.add(B(0.44, 0.44, 0.14, m.steel, 0, 0, 0.07));
    const xs = o.towers === 2 ? [-0.38, 0.38] : [0];
    const tw = o.towers === 2 ? 0.44 : 0.62, th = o.towers === 2 ? 1.3 : 1.2;
    for (const x of xs) {
      for (let i = 0; i < 17; i++) g.add(B(tw, th, 0.016, m.fin, x, 0, 0.3 + i * 0.075));
      for (const py of [-0.3, -0.1, 0.1, 0.3]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8).rotateX(Math.PI / 2), m.steel, x, py, 0.82));
      g.add(R(tw + 0.04, th + 0.04, 0.06, 0.02, m.dark, x, 0, 1.56));
      g.add(B(tw * 0.5, 0.05, 0.02, m.rgb, x, 0, 1.6, false));
    }
    const fanX = o.towers === 2 ? [0, 0.74] : [0.44];
    for (const x of fanX) {
      const f = makeFan(o.towers === 2 ? 1.25 : 1.18, m);
      f.rotation.y = Math.PI / 2;
      f.position.set(x, 0, 0.93);
      g.add(f);
    }
  } else {
    g.add(mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.3, 32).rotateX(Math.PI / 2), m.dark, 0, 0, 0.15));
    g.add(mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 40), m.rgb, 0, 0, 0.3, false));
    g.add(mesh(new THREE.CircleGeometry(0.27, 32), new THREE.MeshStandardMaterial({ color: '#0b0c0f', roughness: 0.15, metalness: 0.9 }), 0, 0, 0.302, false));
    const len = o.fans === 3 ? 3.6 : 2.5, cx = o.fans === 3 ? 0.63 : 0.48, ry = 0.96, rz = 0.9;
    g.add(R(len, 0.24, 1.22, 0.04, m.black, cx, ry, rz));
    for (let i = 0; i < 18; i++) g.add(B(len - 0.3, 0.02, 0.02, m.fin, cx, ry - 0.125, rz - 0.5 + i * 0.059, false));
    for (let i = 0; i < o.fans; i++) {
      const f = makeFan(1.16, m);
      f.rotation.x = Math.PI / 2;
      f.position.set(cx + (i - (o.fans - 1) / 2) * 1.18, ry - 0.25, rz);
      g.add(f);
    }
    const tubeMat = new THREE.MeshStandardMaterial({ color: '#0c0c0e', roughness: 0.75 });
    for (const dz of [0, 0.16]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.3, -0.08 + dz, 0.16), new THREE.Vector3(0.8, 0.0 + dz, 0.5 + dz),
        new THREE.Vector3(1.0, 0.45, 1.0 + dz * 0.6), new THREE.Vector3(cx - len / 2 + 0.25 + dz, ry - 0.1, rz + 0.3 - dz * 2),
      ]);
      g.add(mesh(new THREE.TubeGeometry(curve, 28, 0.055, 10), tubeMat));
    }
  }
  return g;
}

// Origin between the four slots, at the board surface.
export function makeRam(m, o) {
  const g = new THREE.Group();
  const xs = o.sticks === 4 ? [-0.18, -0.06, 0.06, 0.18] : [-0.06, 0.18];
  for (const x of xs) {
    g.add(B(0.03, 1.36, 0.3, m.pcb, x, 0, 0.17));
    g.add(R(0.07, 1.34, 0.3, 0.015, m.dark, x, 0, 0.24));
    g.add(B(0.075, 1.34, 0.06, o.rgb ? m.rgb : m.steel, x, 0, 0.42, false));
  }
  return g;
}

// Origin at the bracket (rear) end of the PCIe slot. Card runs along +x, cooler faces down.
export function makeGpu(m, o) {
  const g = new THREE.Group();
  const L = o.len, th = o.th, W = 1.28, top = 0.02;
  g.add(B(0.04, th + 0.4, W + 0.06, m.steel, 0.02, top - th / 2 - 0.02, W / 2));
  g.add(B(0.95, 0.03, 0.1, m.gold, 0.75, top - 0.04, -0.04, false));
  g.add(R(L - 0.06, th, W, 0.05, m.dark, L / 2 + 0.03, top - 0.03 - th / 2, W / 2));
  g.add(B(L - 0.04, 0.035, W, m.black, L / 2 + 0.02, top, W / 2));
  const tex = labelTexture([o.label[0], o.label[1]], { w: 768, h: 300, bg: '#0c0d10', fg: ['#8d93a0', '#ffffff'], sizes: [46, 104], accent: o.tint });
  g.add(mesh(new THREE.PlaneGeometry(Math.min(L * 0.72, 2.3), 0.9).rotateX(-Math.PI / 2), labelMat(tex, { roughness: 0.35, metalness: 0.5 }), L * 0.52, top + 0.019, W / 2, false));
  g.add(B(L * 0.42, 0.07, 0.02, m.rgb, L * 0.6, top - 0.03 - th / 2, W + 0.005, false));
  g.add(B(L * 0.16, 0.07, 0.02, new THREE.MeshStandardMaterial({ color: o.tint, roughness: 0.4 }), L * 0.2, top - 0.03 - th / 2, W + 0.005, false));
  g.add(B(0.3, 0.1, 0.16, m.black, L * 0.72, top + 0.06, W - 0.12));
  const span = (L - 0.25) / o.fans, fs = Math.min(1.1, span - 0.04);
  for (let i = 0; i < o.fans; i++) {
    const f = makeFan(fs, m);
    f.rotation.x = Math.PI / 2;
    f.position.set(0.16 + span * (i + 0.5), top - 0.03 - th + 0.09, W / 2);
    g.add(f);
  }
  return g;
}

// Origin at the centre of the M.2 slot. The optional 3.5" drive sits in the basement, front end.
export function makeStorage(m, o) {
  const g = new THREE.Group();
  g.add(B(0.8, 0.22, 0.02, m.pcb, 0, 0, 0.01));
  g.add(B(0.08, 0.2, 0.025, m.gold, -0.37, 0, 0.012, false));
  if (o.sink) {
    g.add(R(0.74, 0.24, 0.07, 0.015, m.fin, 0.03, 0, 0.05));
    for (let i = 0; i < 6; i++) g.add(B(0.7, 0.012, 0.02, m.dark, 0.03, -0.09 + i * 0.036, 0.09, false));
  } else {
    g.add(mesh(new THREE.PlaneGeometry(0.6, 0.18), labelMat(labelTexture(['NVMe ' + o.label], { w: 384, h: 116, bg: '#f1f2f4', fg: '#15161a', sizes: [58] })), 0.04, 0, 0.022, false));
  }
  if (o.hdd) {
    const h = new THREE.Group();
    h.position.set(2.0, -2.44, 0.92);
    h.add(R(1.02, 0.27, 1.47, 0.03, m.steel, 0, 0, 0));
    h.add(mesh(new THREE.PlaneGeometry(0.8, 1.1).rotateX(-Math.PI / 2), labelMat(labelTexture(['HDD', '4TB'], { w: 256, h: 352, bg: '#f1f2f4', fg: '#15161a', sizes: [52, 96] })), 0, 0.137, 0, false));
    h.add(B(1.02, 0.02, 0.3, m.pcb, 0, -0.14, 0.5, false));
    g.add(h);
  }
  return g;
}

// Where each part sits (home) and where it flies to when the PC is taken apart (off). d = stagger.
export const SLOTS = {
  side:    { home: [0, 0, 0],            off: [2.0, 0, 4.6],    d: 0.0 },
  cooler:  { home: [-0.678, 3.681, -0.93],  off: [0, 0.5, 4.0],   d: 0.05, cat: 'cooler' },
  gpu:     { home: [-2.2, 2.85, -0.85],    off: [0, -0.5, 3.0],  d: 0.1, cat: 'gpu' },
  fansF:   { home: [1.95, 0, 0],         off: [1.9, 0, 0],      d: 0.1 },
  fanR:    { home: [-2.05, 3.9, 0],      off: [-1.5, 0, 0],     d: 0.1 },
  psu:     { home: [-1.45, 0.66, 0],     off: [0, 0, 2.3],      d: 0.14 },
  ram:     { home: [0.005, 3.687, -0.937], off: [0.55, 0.3, 2.4], d: 0.17, cat: 'ram' },
  cpu:     { home: [-0.678, 3.681, -0.959],   off: [0, 0.15, 1.8],   d: 0.21, cat: 'cpu' },
  storage: { home: [-0.834, 2.935, -0.928],   off: [0.35, -0.15, 1.25], d: 0.25, cat: 'storage' },
  mobo:    { home: [-0.8, 3.05, -1.0],  off: [0, 0, 0.6],     d: 0.29 },
};

export function makeFrontFans(m) {
  const g = new THREE.Group();
  for (const y of [1.88, 3.04, 4.2]) {
    const f = makeFan(1.12, m);
    f.rotation.y = Math.PI / 2;
    f.position.y = y;
    g.add(f);
  }
  return g;
}
export function makeRearFan(m) {
  const f = makeFan(1.12, m);
  f.rotation.y = Math.PI / 2;
  const g = new THREE.Group();
  g.add(f);
  return g;
}
