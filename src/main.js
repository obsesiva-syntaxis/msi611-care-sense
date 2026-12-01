import './style.css'
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ── Paleta (igual a palette.ts del proyecto original) ───────────────── */
const palette = {
  navy: 0x12233d, teal: 0x1f9e94, tealGlow: 0x3fe0d0, orange: 0xf29a2e,
  floor: 0xd7a77a, floorDark: 0xb9875c, wall: 0xf4efe8, wallEdge: 0xe2d8cb,
  wood: 0xa86f45, white: 0xfbfbf8, counter: 0x3f4e63, counterTop: 0xe9e4dc,
  sofa: 0x5f7f8f, sofaCushion: 0x6f93a3, rug: 0xe9d9c4, glass: 0xbfe4f2,
  plant: 0x4f9a62, pot: 0xc96f4a, device: 0x2a3445,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Posiciones de los dispositivos (igual a anchors.ts) ─────────────── */
const anchors = {
  hub: new THREE.Vector3(-1.3, 0.62, 0.6),
  fridgeSensor: new THREE.Vector3(2.6, 1.55, -2.57),
  tempSensor: new THREE.Vector3(1.6, 1.2, -3.3),
  bathSensor: new THREE.Vector3(-3.33, 1.6, -2.1),
  motionSensor: new THREE.Vector3(-3.36, 2.3, -3.36),
  pills: new THREE.Vector3(0.55, 1.13, -3.0),
  phone: new THREE.Vector3(4.7, 2.3, -0.6),
};

/* ── Contenido de las tarjetas informativas ───────────────────────────── */
const info = {
  hub: {
    kicker: 'Hub central',
    title: 'Recibe todas las señales',
    text: 'Reúne en segundos las señales de los sensores y decide si algo se sale de la rutina esperada.',
    labelOffset: new THREE.Vector3(0, 0.55, 0),
  },
  fridgeSensor: {
    kicker: 'Sensor · Cocina',
    title: 'Sensor del refrigerador',
    text: 'Si no se abre a las horas de siempre, es una pista indirecta de que algo cambió en la rutina de comer.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  tempSensor: {
    kicker: 'Sensor · Seguridad',
    title: 'Temperatura de la cocina',
    text: 'Vigila el calor sobre la cocina. Si la temperatura sube y se mantiene alta, como cuando queda algo encendido, avisa a la familia antes de que sea un riesgo de incendio.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  bathSensor: {
    kicker: 'Sensor · Puerta',
    title: 'Puerta del baño',
    text: 'Registra aperturas, nunca imágenes ni sonido. Detecta una ausencia prolongada sin invadir la privacidad.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  motionSensor: {
    kicker: 'Sensor · Movimiento',
    title: 'Primera actividad del día',
    text: 'Detecta cuándo alguien se levanta por primera vez, el dato más temprano de que la mañana empezó bien.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  pills: {
    kicker: 'Pastillero inteligente',
    title: 'Dosis de medicamentos',
    text: 'Avisa a la familia si la dosis programada no fue retirada a la hora indicada.',
    labelOffset: new THREE.Vector3(0, 0.3, 0),
  },
  phone: {
    kicker: 'Resumen para la familia',
    title: 'Todo en orden',
    text: 'Un mensaje breve y tranquilo cada día, o una alerta temprana apenas algo no cuadra. Haz clic (o toca de nuevo) para ver la app.',
    labelOffset: new THREE.Vector3(0, 0.1, 0),
  },
};

/* ── Setup base ───────────────────────────────────────────────────────── */
const stage = document.getElementById('stage');
const canvasRoot = document.getElementById('canvas-root');
const hotspotLayer = document.getElementById('hotspot-layer');
const hintEl = document.getElementById('hint');
const loaderEl = document.getElementById('loader');

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const basePosition = new THREE.Vector3(13.4, 10.1, 13.4);
const lookTarget = new THREE.Vector3(0.25, 0.9, -0.25);
camera.position.copy(basePosition);
camera.lookAt(lookTarget);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvasRoot.appendChild(renderer.domElement);

/* ── Luces ────────────────────────────────────────────────────────────── */
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9d7d6, 1.25));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
keyLight.position.set(6, 10, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xcfe9ff, 0.45);
fillLight.position.set(-6, 4, 8);
scene.add(fillLight);

/* ── Helpers geométricos ──────────────────────────────────────────────── */
const occluders = []; // paredes/muebles grandes, para esconder un punto si queda detrás

function box(parent, position, size, color, { roughness = 0.85, metalness = 0, occluder = true } = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({ color, roughness, metalness }),
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (occluder) occluders.push(mesh);
  return mesh;
}

/* ── La habitación (réplica de Room.tsx) ──────────────────────────────── */
const room = new THREE.Group();
scene.add(room);

box(room, [0, -0.2, 0], [7.2, 0.4, 7.2], palette.floorDark);
box(room, [0, 0.005, 0], [7, 0.01, 7], palette.floor, { roughness: 0.7 });

box(room, [0, 1.3, -3.5], [7.2, 2.6, 0.2], palette.wall);
box(room, [-3.5, 1.3, 0], [0.2, 2.6, 7.2], palette.wall);
box(room, [0, 2.62, -3.5], [7.2, 0.06, 0.24], palette.wallEdge);
box(room, [-3.5, 2.62, 0], [0.24, 0.06, 7.2], palette.wallEdge);

box(room, [-1.5, 1.55, -3.39], [1.5, 1.1, 0.04], palette.wood);
{
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.94, 0.02),
    new THREE.MeshStandardMaterial({ color: palette.glass, emissive: palette.glass, emissiveIntensity: 0.35, roughness: 0.2 }),
  );
  glass.position.set(-1.5, 1.55, -3.36);
  room.add(glass);
}
box(room, [-1.5, 1.55, -3.345], [0.04, 0.94, 0.02], palette.wood);

box(room, [-3.38, 1.0, -1.7], [0.06, 2.0, 0.95], palette.wood);
box(room, [-3.34, 1.0, -1.35], [0.04, 0.08, 0.12], palette.counterTop);

box(room, [1.25, 0.45, -3.0], [2.7, 0.9, 0.8], palette.counter);
box(room, [1.25, 0.92, -3.0], [2.8, 0.06, 0.86], palette.counterTop, { roughness: 0.5 });
box(room, [1.25, 2.0, -3.22], [2.7, 0.7, 0.4], palette.counter);
box(room, [3.0, 0.95, -3.0], [0.85, 1.9, 0.8], palette.white, { roughness: 0.4 });
box(room, [2.62, 1.25, -2.58], [0.04, 0.5, 0.05], palette.counter);

box(room, [-1.3, 0.02, 0.6], [2.4, 0.02, 2.8], palette.rug, { occluder: false });
box(room, [-2.95, 0.25, 0.6], [0.95, 0.5, 2.4], palette.sofa);
box(room, [-3.25, 0.7, 0.6], [0.35, 0.75, 2.4], palette.sofa);
box(room, [-2.9, 0.56, 0.0], [0.8, 0.14, 1.05], palette.sofaCushion, { occluder: false });
box(room, [-2.9, 0.56, 1.2], [0.8, 0.14, 1.05], palette.sofaCushion, { occluder: false });
box(room, [-1.3, 0.42, 0.6], [1.0, 0.07, 1.4], palette.wood, { occluder: false });
[[-1.72, 0.2, 0.0], [-0.88, 0.2, 0.0], [-1.72, 0.2, 1.2], [-0.88, 0.2, 1.2]].forEach((p) =>
  box(room, p, [0.07, 0.4, 0.07], palette.wood, { occluder: false }),
);

{
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.17, 0.5, 12),
    new THREE.MeshStandardMaterial({ color: palette.pot, roughness: 0.8 }),
  );
  pot.position.set(-2.85, 0.25, -2.85);
  pot.castShadow = true;
  room.add(pot);

  const foliage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: palette.plant, roughness: 0.9, flatShading: true }),
  );
  foliage.position.set(-2.85, 0.85, -2.85);
  foliage.castShadow = true;
  room.add(foliage);
}

box(room, [-2.95, 0.8, 2.3], [0.05, 1.6, 0.05], palette.navy, { occluder: false });
{
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.35, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: palette.orange, emissive: palette.orange, emissiveIntensity: 0.4, side: THREE.DoubleSide }),
  );
  shade.position.set(-2.95, 1.7, 2.3);
  room.add(shade);
}

/* ── Dispositivos CareSense (réplica de Devices.tsx) ──────────────────── */
const devices = new THREE.Group();
room.add(devices);

const pulseRings = []; // anillos "respirando" que se billboardean hacia la cámara
function pulseRing(parent, color = palette.tealGlow) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.17, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  parent.add(mesh);
  pulseRings.push(mesh);
  return mesh;
}

function sensor(position, color = palette.tealGlow) {
  const group = new THREE.Group();
  group.position.copy(position);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.24, 0.16),
    new THREE.MeshStandardMaterial({ color: palette.white, roughness: 0.35 }),
  );
  body.castShadow = true;
  group.add(body);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 12),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
  led.position.set(0, 0.06, 0);
  group.add(led);
  pulseRing(group, color);
  devices.add(group);
  return group;
}

const fridgeSensorMesh = sensor(anchors.fridgeSensor);
const tempSensorMesh = sensor(anchors.tempSensor, palette.orange);
const bathSensorMesh = sensor(anchors.bathSensor);
const motionSensorMesh = sensor(anchors.motionSensor);

let hubRingMat;
const hubGroup = new THREE.Group();
hubGroup.position.copy(anchors.hub);
{
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.3, 0.42, 32),
    new THREE.MeshStandardMaterial({ color: palette.device, roughness: 0.45, metalness: 0.2 }),
  );
  base.position.y = 0.06;
  base.castShadow = true;
  hubGroup.add(base);

  hubRingMat = new THREE.MeshStandardMaterial({ color: palette.teal, emissive: palette.tealGlow, emissiveIntensity: 1.6, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 12, 40), hubRingMat);
  ring.position.y = 0.28;
  hubGroup.add(ring);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 32),
    new THREE.MeshStandardMaterial({ color: palette.counter, roughness: 0.3 }),
  );
  disc.position.y = 0.275;
  disc.rotation.x = -Math.PI / 2;
  hubGroup.add(disc);

  const hubLight = new THREE.PointLight(palette.tealGlow, 2.5, 2.2);
  hubLight.position.y = 0.5;
  hubGroup.add(hubLight);

  pulseRing(hubGroup);
}
devices.add(hubGroup);

let pillStripMat;
const pillGroup = new THREE.Group();
pillGroup.position.copy(anchors.pills);
{
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.22, 0.42, 24),
    new THREE.MeshStandardMaterial({ color: palette.counter, roughness: 0.4 }),
  );
  body.position.y = 0.2;
  body.castShadow = true;
  pillGroup.add(body);

  pillStripMat = new THREE.MeshStandardMaterial({ color: palette.orange, emissive: palette.orange, emissiveIntensity: 0.7, toneMapped: false });
  const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.08, 24), pillStripMat);
  strip.position.y = 0.2;
  pillGroup.add(strip);

  const capsule = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.03, 0.06, 4, 8),
    new THREE.MeshStandardMaterial({ color: palette.white }),
  );
  capsule.position.set(0.13, 0.03, 0.14);
  capsule.rotation.z = Math.PI / 2;
  pillGroup.add(capsule);
}
devices.add(pillGroup);

const phoneGroup = new THREE.Group();
phoneGroup.position.copy(anchors.phone);
phoneGroup.rotation.set(0, Math.PI / 4 - 0.15, 0.04);
{
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.8, 0.09),
    new THREE.MeshStandardMaterial({ color: palette.navy, roughness: 0.35 }),
  );
  body.castShadow = true;
  phoneGroup.add(body);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.83, 1.62), new THREE.MeshBasicMaterial({ color: 0xf3fbfa, toneMapped: false }));
  screen.position.z = 0.047;
  phoneGroup.add(screen);

  const check = new THREE.Mesh(new THREE.CircleGeometry(0.24, 40), new THREE.MeshBasicMaterial({ color: palette.teal, toneMapped: false }));
  check.position.set(0, 0.22, 0.05);
  phoneGroup.add(check);

  const tick1 = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  tick1.position.set(-0.06, 0.19, 0.055);
  tick1.rotation.z = Math.PI / 4;
  phoneGroup.add(tick1);

  const tick2 = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  tick2.position.set(0.05, 0.24, 0.055);
  tick2.rotation.z = -Math.PI / 4;
  phoneGroup.add(tick2);

  [[-0.18, 0.55, palette.navy], [-0.3, 0.5, 0xb8c7cf], [-0.42, 0.38, 0xb8c7cf]].forEach(([y, w, color]) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.05), new THREE.MeshBasicMaterial({ color }));
    line.position.set(0, y, 0.05);
    phoneGroup.add(line);
  });
}
devices.add(phoneGroup);

/* ── Flujo de datos: pulsos viajando por curvas hacia el hub ──────────── */
function makeFlow(fromV, toV, color, speed, offset, lift = 1.1) {
  const mid = fromV.clone().lerp(toV, 0.5);
  mid.y = Math.max(fromV.y, toV.y) + lift;
  const curve = new THREE.QuadraticBezierCurve3(fromV, mid, toV);
  const points = curve.getPoints(40);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 }));
  devices.add(line);

  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  devices.add(pulse);
  return { curve, pulse, speed, offset };
}

const flows = [
  makeFlow(anchors.fridgeSensor, anchors.hub, palette.tealGlow, 0.32, 0),
  makeFlow(anchors.tempSensor, anchors.hub, palette.orange, 0.35, 0.45),
  makeFlow(anchors.bathSensor, anchors.hub, palette.tealGlow, 0.37, 0.31),
  makeFlow(anchors.motionSensor, anchors.hub, palette.tealGlow, 0.42, 0.62),
  makeFlow(anchors.pills, anchors.hub, palette.orange, 0.28, 0.6),
  makeFlow(anchors.hub, anchors.phone, palette.tealGlow, 0.42, 0.15, 0.9),
];

/* ── Polvo ambiental (réplica de AmbientDust.tsx) ─────────────────────── */
const dustCount = 140;
const dustPositions = new Float32Array(dustCount * 3);
const dustSpeeds = new Float32Array(dustCount);
const dustBaseY = new Float32Array(dustCount);
for (let i = 0; i < dustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 6.4;
  dustPositions[i * 3 + 1] = Math.random() * 2.6 + 0.1;
  dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.4;
  dustBaseY[i] = dustPositions[i * 3 + 1];
  dustSpeeds[i] = 0.06 + Math.random() * 0.1;
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({ color: palette.tealGlow, size: 0.05, transparent: true, opacity: 0.75, sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false }),
);
room.add(dust);

/* ── Controles de órbita, acotados para no "salirse" de la maqueta ────── */
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(lookTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 15;
controls.maxDistance = 27;

const offset = basePosition.clone().sub(lookTarget);
const spherical = new THREE.Spherical().setFromVector3(offset);
controls.minAzimuthAngle = spherical.theta - THREE.MathUtils.degToRad(48);
controls.maxAzimuthAngle = spherical.theta + THREE.MathUtils.degToRad(48);
controls.minPolarAngle = spherical.phi - THREE.MathUtils.degToRad(16);
controls.maxPolarAngle = spherical.phi + THREE.MathUtils.degToRad(20);

controls.autoRotate = !reducedMotion;
controls.autoRotateSpeed = 0.5;
let userHasInteracted = false;
controls.addEventListener('start', () => {
  userHasInteracted = true;
  controls.autoRotate = false;
  hintEl.classList.add('is-faded');
});

if (reducedMotion) hintEl.classList.add('is-faded');

/* ── Puntos interactivos (DOM, proyectados desde el mundo 3D) ─────────── */
const raycaster = new THREE.Raycaster();
const hotspots = Object.keys(anchors).map((key) => {
  const worldPos = anchors[key].clone().add(info[key].labelOffset);

  const dot = document.createElement('button');
  dot.className = 'dot';
  dot.type = 'button';
  dot.setAttribute('aria-label', `${info[key].title}: ${info[key].text}`);
  dot.innerHTML = '<span class="dot-ring"></span><span class="dot-core"></span>';
  hotspotLayer.appendChild(dot);

  const card = document.createElement('div');
  card.className = 'card';
  card.setAttribute('role', 'note');
  card.innerHTML = `<span class="kicker">${info[key].kicker}</span><h3>${info[key].title}</h3><p>${info[key].text}</p>`;
  hotspotLayer.appendChild(card);

  return { key, worldPos, dot, card };
});

let activeKey = null;
let lastDotPointer = '';
function setActive(key) {
  if (activeKey === key) return;
  activeKey = key;
  hotspots.forEach((h) => {
    const on = h.key === key;
    h.dot.classList.toggle('is-active', on);
    h.card.classList.toggle('is-visible', on);
  });
  hintEl.classList.add('is-faded');
}
function clearActive(key) {
  if (activeKey !== key) return;
  activeKey = null;
  hotspots.forEach((h) => {
    h.dot.classList.remove('is-active');
    h.card.classList.remove('is-visible');
  });
}

hotspots.forEach((h) => {
  h.dot.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') setActive(h.key);
  });
  h.dot.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') clearActive(h.key);
  });
  h.dot.addEventListener('focus', () => setActive(h.key));
  h.dot.addEventListener('blur', () => clearActive(h.key));
  h.dot.addEventListener('pointerdown', (e) => {
    lastDotPointer = e.pointerType;
    if (e.pointerType !== 'mouse') {
      e.preventDefault();
      if (h.key === 'phone' && activeKey === 'phone') { openPhone(); return; }
      if (activeKey === h.key) clearActive(h.key);
      else setActive(h.key);
    }
  });
  h.dot.addEventListener('click', () => {
    const type = lastDotPointer;
    lastDotPointer = '';
    if (h.key === 'phone' && type !== 'touch' && type !== 'pen') openPhone();
  });
});

/* Hover directo sobre la geometría 3D (no solo el punto) con el mouse */
const hitTargets = [fridgeSensorMesh, tempSensorMesh, bathSensorMesh, motionSensorMesh, hubGroup, pillGroup, phoneGroup];
const keyByObject = new Map([
  [fridgeSensorMesh, 'fridgeSensor'],
  [tempSensorMesh, 'tempSensor'],
  [bathSensorMesh, 'bathSensor'],
  [motionSensorMesh, 'motionSensor'],
  [hubGroup, 'hub'],
  [pillGroup, 'pills'],
  [phoneGroup, 'phone'],
]);
const pointerNDC = new THREE.Vector2(-10, -10);
let isDragging = false;
controls.addEventListener('start', () => { isDragging = true; });
controls.addEventListener('end', () => { isDragging = false; });

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
});
renderer.domElement.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse') {
    pointerNDC.set(-10, -10);
    if (activeKey) clearActive(activeKey);
  }
});


/* ── Foco en el celular: la cámara viaja hasta la pantalla y aparece la app ── */
const backBtn = document.getElementById('backBtn');
const phoneScreen = document.getElementById('phoneScreen');
const PHONE_FOCUS_Y = Math.PI / 4 - 0.15; // misma rotación del modelo
const phoneNormal = new THREE.Vector3(Math.sin(PHONE_FOCUS_Y), 0, Math.cos(PHONE_FOCUS_Y));
const saved = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
let focusState = 'none'; // none | in | open | out
let tween = null;

function focusPose() {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const halfTan = Math.tan(vFov / 2) / camera.zoom;
  // la pantalla (0.83 x 1.62) debe caber con aire en alto y ancho
  const dH = 1.62 / 0.8 / (2 * halfTan);
  const dW = 0.83 / 0.86 / (2 * halfTan * camera.aspect);
  const d = Math.max(dH, dW);
  return { target: anchors.phone.clone(), pos: anchors.phone.clone().addScaledVector(phoneNormal, d) };
}

const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function startTween(toPos, toTarget, toRotZ, onDone) {
  tween = {
    t0: performance.now(),
    dur: reducedMotion ? 1 : 1100,
    fromPos: camera.position.clone(), toPos,
    fromTarget: controls.target.clone(), toTarget,
    fromRotZ: phoneGroup.rotation.z, toRotZ,
    fromY: phoneGroup.position.y, toY: anchors.phone.y,
    onDone,
  };
}

function stepTween() {
  if (!tween) return;
  const k = Math.min(1, (performance.now() - tween.t0) / tween.dur);
  const e = easeInOut(k);
  camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
  controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
  camera.lookAt(controls.target);
  phoneGroup.rotation.z = THREE.MathUtils.lerp(tween.fromRotZ, tween.toRotZ, e);
  phoneGroup.position.y = THREE.MathUtils.lerp(tween.fromY, tween.toY, e);
  if (k >= 1) {
    const done = tween.onDone;
    tween = null;
    done();
  }
}

function placePhoneScreen() {
  camera.updateMatrixWorld(true);
  phoneGroup.updateMatrixWorld(true);
  const rect = stage.getBoundingClientRect();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  [[-0.415, -0.81], [0.415, -0.81], [-0.415, 0.81], [0.415, 0.81]].forEach(([x, y]) => {
    const v = new THREE.Vector3(x, y, 0.047);
    phoneGroup.localToWorld(v);
    v.project(camera);
    const px = (v.x * 0.5 + 0.5) * rect.width;
    const py = (-v.y * 0.5 + 0.5) * rect.height;
    minX = Math.min(minX, px); maxX = Math.max(maxX, px);
    minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  });
  Object.assign(phoneScreen.style, {
    left: `${minX}px`, top: `${minY}px`, width: `${maxX - minX}px`, height: `${maxY - minY}px`,
  });
}

function openPhone() {
  if (focusState !== 'none') return;
  focusState = 'in';
  controls.autoRotate = false;
  controls.enabled = false;
  hintEl.classList.add('is-faded');
  if (activeKey) clearActive(activeKey);
  saved.pos.copy(camera.position);
  saved.target.copy(controls.target);
  stage.classList.add('is-focus');
  renderer.domElement.classList.remove('is-pointer');
  const pose = focusPose();
  startTween(pose.pos, pose.target, 0, () => {
    focusState = 'open';
    placePhoneScreen();
    phoneScreen.hidden = false;
    backBtn.hidden = false;
    requestAnimationFrame(() => phoneScreen.classList.add('is-shown'));
    backBtn.focus({ preventScroll: true });
  });
}

function closePhone() {
  if (focusState !== 'open') return;
  focusState = 'out';
  phoneScreen.classList.remove('is-shown');
  backBtn.hidden = true;
  setTimeout(() => { phoneScreen.hidden = true; }, reducedMotion ? 0 : 350);
  startTween(saved.pos.clone(), saved.target.clone(), 0.04, () => {
    focusState = 'none';
    controls.enabled = true;
    controls.update();
    stage.classList.remove('is-focus');
  });
}

backBtn.addEventListener('click', closePhone);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePhone(); });

phoneScreen.querySelectorAll('.ps-nav button').forEach((btn) => {
  btn.addEventListener('click', () => {
    phoneScreen.querySelectorAll('.ps-nav button').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    phoneScreen.querySelectorAll('.ps-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.tab === btn.dataset.target));
  });
});
const psCall = document.getElementById('psCall');
psCall.addEventListener('click', () => { psCall.textContent = 'Llamando… (demo)'; setTimeout(() => { psCall.textContent = 'Llamar a Mamá'; }, 2200); });

/* clic directo sobre el modelo 3D del celular */
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || focusState !== 'none') return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.intersectObject(phoneGroup, true).length) openPhone();
});

/* ── Layout / resize ──────────────────────────────────────────────────── */
function resize() {
  const rect = stage.getBoundingClientRect();
  camera.aspect = rect.width / rect.height || 1;
  // en pantallas angostas se aleja la vista para que la maqueta (y el celular) quepan
  camera.zoom = Math.min(1, Math.max(0.45, camera.aspect * 0.85));
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height);
  if (focusState === 'open') {
    const pose = focusPose();
    camera.position.copy(pose.pos);
    camera.lookAt(pose.target);
    placePhoneScreen();
  }
}
new ResizeObserver(resize).observe(stage);
resize();

/* ── Animación ────────────────────────────────────────────────────────── */
const clock = new THREE.Clock();
const projected = new THREE.Vector3();
let firstFrame = true;

function tick() {
  requestAnimationFrame(tick);
  const delta = clock.getDelta();
  const t = clock.getElapsedTime();

  if (!reducedMotion) {
    pulseRings.forEach((ring, i) => {
      const p = (t * 0.6 + i * 0.33) % 1;
      ring.scale.setScalar(1 + p * 2.2);
      ring.material.opacity = (1 - p) * 0.55;
      ring.quaternion.copy(camera.quaternion);
    });
    hubRingMat.emissiveIntensity = 1.4 + Math.sin(t * 2.2) * 0.8;
    const pillPhase = (t % 4) / 4;
    pillStripMat.emissiveIntensity = pillPhase > 0.75 ? 1.8 : 0.7;
    if (focusState === 'none') {
      phoneGroup.position.y = anchors.phone.y + Math.sin(t * 1.6) * 0.06;
      phoneGroup.rotation.z = 0.04 + Math.sin(t * 1.1) * 0.03;
    }

    flows.forEach(({ curve, pulse, speed, offset: off }) => {
      const p = (t * speed + off) % 1;
      curve.getPoint(p, pulse.position);
      pulse.scale.setScalar(0.6 + Math.sin(p * Math.PI) * 0.6);
    });

    const dustPos = dust.geometry.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      dustPos.setY(i, dustBaseY[i] + Math.sin(t * dustSpeeds[i] + i) * 0.35);
    }
    dustPos.needsUpdate = true;
  } else {
    pulseRings.forEach((ring) => { ring.material.opacity = 0.25; ring.quaternion.copy(camera.quaternion); });
  }

  if (focusState === 'none') controls.update();
  else stepTween();

  // Hover por raycasting sobre la geometría (solo mouse, no mientras se arrastra)
  if (focusState === 'none' && !isDragging && pointerNDC.x > -2) {
    raycaster.setFromCamera(pointerNDC, camera);
    const hit = raycaster.intersectObjects(hitTargets, true)[0];
    let key = null;
    let obj = hit?.object ?? null;
    while (obj && !key) {
      key = keyByObject.get(obj) ?? null;
      obj = obj.parent;
    }
    if (key) setActive(key);
    else if (activeKey) clearActive(activeKey);
    renderer.domElement.classList.toggle('is-pointer', key === 'phone');
  }

  // Proyectar los puntos del mundo 3D a coordenadas de pantalla
  const rect = stage.getBoundingClientRect();
  hotspots.forEach((h) => {
    projected.copy(h.worldPos).project(camera);
    const behind = projected.z > 1;
    const x = (projected.x * 0.5 + 0.5) * rect.width;
    const y = (-projected.y * 0.5 + 0.5) * rect.height;
    const outOfBounds = x < 8 || x > rect.width - 8 || y < 8 || y > rect.height - 8;

    let occluded = false;
    if (!behind && !outOfBounds) {
      const dir = h.worldPos.clone().sub(camera.position);
      const dist = dir.length();
      dir.normalize();
      raycaster.set(camera.position, dir);
      const blockedHit = raycaster.intersectObjects(occluders, false)[0];
      occluded = !!blockedHit && blockedHit.distance < dist - 0.2;
    }

    const hidden = behind || outOfBounds || occluded;
    h.dot.dataset.hidden = hidden ? 'true' : 'false';
    h.dot.style.transform = `translate(${x}px, ${y}px)`;
    if (hidden && activeKey === h.key) clearActive(h.key);

    if (h.card.classList.contains('is-visible')) {
      const cardWidth = h.card.offsetWidth || 248;
      const cardAbove = y > rect.height * 0.42;
      const clampedX = Math.min(Math.max(x, cardWidth / 2 + 10), rect.width - cardWidth / 2 - 10);
      const cardY = cardAbove ? y - 30 : y + 30;
      h.card.style.transform = `translate(${clampedX}px, ${cardY}px) translate(-50%, ${cardAbove ? '-100%' : '0'})`;
    }
  });

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    canvasRoot.classList.remove('loading');
    loaderEl.hidden = true;
  }
}
tick();
