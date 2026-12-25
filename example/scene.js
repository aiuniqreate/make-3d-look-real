// A plain scene (step 0) and the same scene after the ten steps. MIT, AIUNIQreate.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLook, weather } from '../skills/make-3d-look-real/scripts/look.js';

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
const scene = new T.Scene(); scene.background = new T.Color('#8fa3b8');
const camera = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 400);
scene.add(new T.AmbientLight('#fff', 1.2)); const sun = new T.DirectionalLight('#fff', 1.6); sun.position.set(3, 6, 5); scene.add(sun);
const ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: '#6d727c' })); ground.rotation.x = -Math.PI / 2; ground.userData.lookFloor = true; scene.add(ground);

const flat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.9 });
const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

const canvasMap = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const glowMat = (map, i) => new T.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: map, emissiveIntensity: i, roughness: 1 });

// --- hero: a delivery robot, twice. Boxes first, then parts with bevels and real materials.
const hero = new T.Group(), plain = new T.Group(), rich = new T.Group(); hero.add(plain, rich); scene.add(hero);
add(plain, new T.BoxGeometry(0.9, 0.8, 1.1), flat('#e8b13a'), 0, 0.75, 0); add(plain, new T.BoxGeometry(0.6, 0.45, 0.5), flat('#dddddd'), 0, 1.4, 0.1);
for (const s of [-1, 1]) add(plain, new T.BoxGeometry(0.18, 0.5, 0.9), flat('#333'), s * 0.55, 0.25, 0);

const paint = new T.MeshPhysicalMaterial({ color: '#f0a51e', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 });
const shell = new T.MeshPhysicalMaterial({ color: '#d9dbe0', roughness: 0.3, clearcoat: 0.7 });
const rubber = new T.MeshStandardMaterial({ color: '#141416', roughness: 0.85 }), metal = new T.MeshStandardMaterial({ color: '#9a9ca4', roughness: 0.28, metalness: 1 }), dark = new T.MeshStandardMaterial({ color: '#1d1f26', roughness: 0.5 });
weather(paint, { amount: 0.75, scale: 0.9 }); weather(shell, { amount: 0.45 }); weather(dark, { amount: 0.5 });
const face = canvasMap(512, 320, (g, w, h) => { g.fillStyle = '#04070b'; g.fillRect(0, 0, w, h); g.fillStyle = '#7df3ff'; for (const x of [150, 362]) { g.beginPath(); g.roundRect(x - 34, 84, 68, 104, 34); g.fill(); } g.lineWidth = 16; g.strokeStyle = '#7df3ff'; g.lineCap = 'round'; g.beginPath(); g.arc(256, 196, 52, 0.35, Math.PI - 0.35); g.stroke(); });
add(rich, rb(0.94, 0.62, 1.12, 0.13), paint, 0, 0.8, 0); add(rich, rb(0.98, 0.09, 1.16, 0.04), dark, 0, 0.52, 0); add(rich, rb(0.84, 0.05, 0.98, 0.025), dark, 0, 1.125, 0);
add(rich, rb(0.6, 0.34, 0.03, 0.03), shell, 0, 0.82, 0.565); add(rich, rb(0.2, 0.035, 0.05, 0.015), metal, 0, 0.93, 0.6);
add(rich, new T.CylinderGeometry(0.09, 0.12, 0.14, 40), metal, 0, 1.2, 0.08); add(rich, rb(0.68, 0.48, 0.5, 0.14), shell, 0, 1.48, 0.08); add(rich, rb(0.56, 0.35, 0.05, 0.05), dark, 0, 1.48, 0.32);
add(rich, new T.PlaneGeometry(0.5, 0.3), glowMat(face, 2.2), 0, 1.48, 0.3465);
for (const s of [-1, 1]) {
  add(rich, new T.CylinderGeometry(0.075, 0.075, 0.07, 32), dark, s * 0.36, 1.48, 0.08, 0, 0, Math.PI / 2);
  add(rich, rb(0.13, 0.05, 0.02, 0.01), new T.MeshStandardMaterial({ color: '#200', emissive: '#ffdca0', emissiveIntensity: 5 }), s * 0.36, 0.66, 0.565);
  for (const z of [-0.36, 0, 0.36]) { add(rich, new T.TorusGeometry(0.16, 0.075, 18, 44), rubber, s * 0.53, 0.235, z, 0, Math.PI / 2); add(rich, new T.CylinderGeometry(0.1, 0.1, 0.13, 32), metal, s * 0.53, 0.235, z, 0, 0, Math.PI / 2); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; add(rich, new T.CylinderGeometry(0.014, 0.014, 0.15, 8), dark, s * 0.53, 0.235 + Math.sin(a) * 0.06, z + Math.cos(a) * 0.06, 0, 0, Math.PI / 2); } }
}
add(rich, new T.CylinderGeometry(0.008, 0.012, 0.36, 10), metal, 0.24, 1.86, -0.05); add(rich, new T.SphereGeometry(0.03, 20, 14), new T.MeshStandardMaterial({ color: '#300', emissive: '#ff3030', emissiveIntensity: 6 }), 0.24, 2.05, -0.05);
hero.position.set(0.55, 0, 1.2); hero.rotation.y = -0.42;

// --- a food stall and a wall behind it
const wallP = add(scene, new T.BoxGeometry(26, 9, 0.6), flat('#8d8078'), 0, 4.5, -3.6), stallP = add(scene, new T.BoxGeometry(4.6, 2.9, 1.6), flat('#b5563f'), -1.9, 1.45, -2.2);
const brick = canvasMap(1024, 1024, (g, w, h) => { g.fillStyle = '#2b2624'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = Math.random(); g.fillStyle = `hsl(${10 + v * 12},${22 + v * 14}%,${23 + v * 13}%)`; g.fillRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56); } });
brick.wrapS = brick.wrapT = T.RepeatWrapping; brick.repeat.set(9, 3);
const wallM = new T.MeshStandardMaterial({ map: brick, bumpMap: brick, bumpScale: 3, roughness: 0.85 }); const wall = add(scene, new T.BoxGeometry(26, 9, 0.6), wallM, 0, 4.5, -3.6);
const stall = new T.Group(); stall.position.set(-1.9, 0, -2.2); scene.add(stall);
const wood = weather(new T.MeshStandardMaterial({ color: '#5b2f22', roughness: 0.6 }), { amount: 0.8 });
add(stall, rb(4.6, 1.05, 1.5), wood, 0, 0.53, 0); add(stall, rb(4.8, 0.09, 1.75), dark, 0, 1.1, 0.06); add(stall, rb(4.9, 0.2, 2.0), wood, 0, 2.95, 0.12); for (const x of [-2.2, 2.2]) add(stall, rb(0.14, 1.9, 0.14), wood, x, 2, 0.6);
for (let i = 0; i < 18; i++) add(stall, rb(0.2, 1.0, 0.03, 0.012), wood, -2.16 + i * 0.254, 0.53, 0.765);
const shop = canvasMap(1024, 380, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffdca0'); l.addColorStop(0.7, '#c4702e'); l.addColorStop(1, '#4a1f10'); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) { g.fillStyle = '#3a1a10'; g.fillRect(0, 92 + r * 92, w, 10); for (let i = 0; i < 30; i++) { g.fillStyle = ['#7a2c18', '#2f5a57', '#e3c48a', '#8e3b1f', '#26313f'][(Math.random() * 5) | 0]; const q = 26 + Math.random() * 40; g.fillRect(12 + i * 34, 92 + r * 92 - q, 24, q); } } g.fillStyle = '#120806'; for (const x of [330, 700]) { g.beginPath(); g.arc(x, 175, 44, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 80, 222, 160, 200, 50); g.fill(); } });
add(stall, new T.PlaneGeometry(4.3, 1.75), glowMat(shop, 0.95), 0, 2.0, -0.2);
const sign = (t, c, w) => canvasMap(w, 256, (g, W, H) => { g.fillStyle = '#08060c'; g.fillRect(0, 0, W, H); g.strokeStyle = c; g.lineWidth = 12; g.strokeRect(18, 18, W - 36, H - 36); g.font = '900 140px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = c; g.shadowBlur = 34; g.fillStyle = c; g.fillText(t, W / 2, H / 2 + 6); g.shadowBlur = 0; g.fillStyle = '#ffffff70'; g.fillText(t, W / 2, H / 2 + 6); });
const signs = [['NOODLES', '#ff3f7f', 1.5, -1.9, 3.35, -1.0, 2.6, 1024], ['OPEN', '#21d4ff', 1.5, 2.6, 2.2, -3.2, 1.7, 640], ['AIUNIQ', '#ffb02e', 1.4, 4.9, 3.1, -3.2, 2.3, 860]].map(([t, c, i, x, y, z, w, px]) => add(scene, rb(w, (w * 256) / px, 0.16, 0.05), [dark, dark, dark, dark, glowMat(sign(t, c, px), i), dark], x, y, z));
signs.forEach((m) => { const u = m.geometry.attributes.uv; u.needsUpdate = true; });
const lamps = [['#ff4f86', 26, -1.9, 3.2, 0.2], ['#2fcfff', 22, 3.0, 2.6, -1.8], ['#ffb36a', 16, -1.2, 2.5, 0.5]].map(([c, i, x, y, z]) => { const l = new T.PointLight(c, i, 12, 1.8); l.position.set(x, y, z); scene.add(l); return l; });
for (let i = 0; i < 5; i++) { const b = add(scene, rb(0.7, 0.55, 0.6, 0.03), wood, 4.3 + (i % 3) * 0.78 - (i > 2 ? -0.35 : 0), i > 2 ? 0.84 : 0.28, -2.4, 0, i * 0.4); b.userData.rich = true; }

const look = createLook({ renderer, scene, camera, hero, mood: 'night', particles: 'rain', wet: 0.7, fog: 0.02, bloom: 0.1 });
const richOnly = [rich, wall, stall, ...signs, ...lamps, ...scene.children.filter((n) => n.userData.rich)], plainOnly = [plain, wallP, stallP];
export function set(n) {
  richOnly.forEach((m) => (m.visible = n >= 1)); plainOnly.forEach((m) => (m.visible = n < 1)); lamps.forEach((l) => (l.visible = n >= 3));
  look.set(n); [...document.querySelectorAll('#p button')].forEach((b, i) => b.classList.toggle('on', i <= n));
}
set(10); look.capture(); set(10);
const names = ['Plain', 'High-poly models', 'PBR textures', 'Emissive maps', 'Image-based lighting', 'Soft shadows', 'Planar reflection', 'Roughness map', 'Atmospheric fog', 'GPU particles', 'Bloom + ACES'], p = document.getElementById('p');
names.forEach((t, i) => { const b = document.createElement('button'); b.textContent = `${i}  ${t}`; b.onclick = () => set(i); p.append(b); });
set(10); addEventListener('keydown', (e) => { if (/^[0-9]$/.test(e.key)) set(+e.key); if (e.key === '-') set(10); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); look.resize(innerWidth, innerHeight); });
document.getElementById('m').remove(); window.__set = set; window.__look = look; window.__frames = 0;
renderer.setAnimationLoop((ms) => { const t = ms / 1000; camera.position.set(-0.2 + Math.sin(t * 0.25) * 0.5, 1.05, 6.4); camera.lookAt(0.4, 1.35, 0); hero.position.y = Math.sin(t * 2) * 0.006; look.render(t); window.__frames++; });
