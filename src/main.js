import './style.css'
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createModels } from './models.js';
import { blueprints } from './blueprints.js';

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
  hub: new THREE.Vector3(-1.3, 0.66, 0.6),
  fridgeSensor: new THREE.Vector3(3.47, 1.55, -2.72),
  tempSensor: new THREE.Vector3(1.6, 1.25, -3.37),
  bathSensor: new THREE.Vector3(-3.36, 1.6, -2.25),
  motionSensor: new THREE.Vector3(-3.3, 2.3, -3.3),
  pills: new THREE.Vector3(0.55, 1.02, -2.98),
  phone: new THREE.Vector3(4.7, 2.3, -0.6),
};

/* ── Contenido de las tarjetas informativas ───────────────────────────── */
const info = {
  hub: {
    kicker: 'Hub central',
    title: 'Recibe todas las señales',
    text: 'Dos placas transparentes con una foto de la familia y una luz cálida. Reúne en segundos las señales de los sensores y decide si algo se sale de la rutina esperada.',
    labelOffset: new THREE.Vector3(0, 0.55, 0),
  },
  fridgeSensor: {
    kicker: 'Sensor · Refrigerador',
    title: 'Casa con corazón',
    text: 'La casa va en el costado y el corazón imán en la puerta: detectan cada apertura. Si no se abre a las horas de siempre, es una pista de que algo cambió en la rutina de comer.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  tempSensor: {
    kicker: 'Sensor · Cocina',
    title: 'Reloj de cocina',
    text: 'Muestra la hora en grande y mide la temperatura y la humedad. Si el calor sube y se mantiene alto, puede avisar a la familia antes de que sea un riesgo.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  bathSensor: {
    kicker: 'Sensor · Puerta',
    title: 'Casa con escudo',
    text: 'Registra aperturas y cierres, nunca imágenes ni sonido. Una puerta que no se abre, o que se abre de madrugada, puede avisar a la familia sin invadir la privacidad.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  motionSensor: {
    kicker: 'Sensor · Movimiento',
    title: 'Casa con sol',
    text: 'Detecta cuándo alguien se levanta por primera vez, el dato más temprano de que la mañana empezó bien. El centro del sol es la ventana del sensor.',
    labelOffset: new THREE.Vector3(0, 0.22, 0),
  },
  pills: {
    kicker: 'Pastillero inteligente',
    title: 'Siete días, tres tomas',
    text: 'Una luz indica qué tapita toca y un sensor registra cuándo se abre. Si una toma queda sin abrir, avisa a la familia.',
    labelOffset: new THREE.Vector3(0, 0.3, 0),
  },
  phone: {
    kicker: 'Resumen para la familia',
    title: 'Todo en orden',
    text: 'Un mensaje breve y tranquilo cada día, o una alerta temprana apenas algo no cuadra.',
    labelOffset: new THREE.Vector3(0, 0.1, 0),
  },
};
const cta = (key) => (key === 'phone' ? 'Ver la app' : 'Ver plano técnico');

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

const models = createModels(palette);
const fridgeSensorMesh = models.fridge;
const bathSensorMesh = models.door;
const motionSensorMesh = models.motion;
const tempSensorMesh = models.kitchen;
const hubGroup = models.hub;
const pillGroup = models.pills;
const hubRingMat = models.animated.hubGlow;
const pillStripMat = models.animated.pillLit[0];

function mount(group, position, rotY = 0) {
  group.position.copy(position);
  group.rotation.y = rotY;
  devices.add(group);
}
// los sensores van pegados a la pared (la placa trasera queda sobre la superficie)
mount(fridgeSensorMesh, new THREE.Vector3(3.425, 1.55, -2.78), Math.PI / 2);      // costado del refrigerador
mount(bathSensorMesh, new THREE.Vector3(-3.4, 1.6, -2.3), Math.PI / 2);          // marco de la puerta
mount(motionSensorMesh, new THREE.Vector3(-3.329, 2.3, -3.329), Math.PI / 4);    // esquina de la habitación
mount(tempSensorMesh, new THREE.Vector3(1.6, 1.25, -3.4), 0);                    // muro sobre el mesón
mount(hubGroup, new THREE.Vector3(-1.3, 0.455, 0.6), Math.PI / 4);               // mesa de centro
mount(pillGroup, new THREE.Vector3(0.55, 0.953, -2.98), Math.PI / 12);           // mesón de la cocina

// anillos de pulso: viven en el mundo (no rotados), delante de cada dispositivo
function ringFor(group, local, color) {
  group.updateMatrixWorld(true);
  const ring = pulseRing(devices, color);
  ring.position.copy(group.localToWorld(new THREE.Vector3(...local)));
}
ringFor(fridgeSensorMesh, [-0.04, -0.02, 0.07], palette.tealGlow);
ringFor(bathSensorMesh, [-0.07, -0.02, 0.07], palette.tealGlow);
ringFor(motionSensorMesh, [0, -0.01, 0.07], palette.tealGlow);
ringFor(tempSensorMesh, [0, 0, 0.08], palette.orange);
ringFor(hubGroup, [0, 0.12, 0.2], palette.tealGlow);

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
  card.innerHTML = `<span class="kicker">${info[key].kicker}</span><h3>${info[key].title}</h3><p>${info[key].text}</p><span class="card-cta">${cta(key)} →</span>`;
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
      if (activeKey === h.key) { openFor(h.key); return; }
      setActive(h.key);
    }
  });
  h.dot.addEventListener('click', () => {
    const type = lastDotPointer;
    lastDotPointer = '';
    if (type !== 'touch' && type !== 'pen') openFor(h.key);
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


/* ── Foco: la cámara viaja a un dispositivo y aparece su plano técnico (o la app, en el celular) ── */
const backBtn = document.getElementById('backBtn');
const phoneScreen = document.getElementById('phoneScreen');
const PHONE_FOCUS_Y = Math.PI / 4 - 0.15; // misma rotación del modelo
const phoneNormal = new THREE.Vector3(Math.sin(PHONE_FOCUS_Y), 0, Math.cos(PHONE_FOCUS_Y));
const saved = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
let focusState = 'none'; // none | in | open | out
let focusKey = null;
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

/* Dónde se ubica la cámara para cada dispositivo: el objeto queda a la izquierda (arriba en celular)
   y el plano técnico ocupa el resto de la pantalla. `local` es el centro del conjunto en coordenadas
   del grupo, `size` su tamaño aproximado (ancho, alto) y `elev` la elevación de la cámara en grados. */
const focusSpecs = {
  fridgeSensor: { obj: fridgeSensorMesh, local: [-0.043, -0.02, 0.03], size: [0.3, 0.2], elev: 8 },
  bathSensor: { obj: bathSensorMesh, local: [-0.07, -0.02, 0.03], size: [0.36, 0.2], elev: 8 },
  motionSensor: { obj: motionSensorMesh, local: [0, -0.01, 0.03], size: [0.28, 0.26], elev: 8 },
  tempSensor: { obj: tempSensorMesh, local: [0, 0, 0.03], size: [0.38, 0.3], elev: 8 },
  hub: { obj: hubGroup, local: [0, 0.2, 0], size: [0.78, 0.52], elev: 16 },
  pills: { obj: pillGroup, local: [0, 0.07, 0], size: [0.78, 0.5], elev: 56 },
};

function layoutMode() {
  const r = stage.getBoundingClientRect();
  return r.width < 760 || r.width / r.height < 0.95 ? 'stack' : 'side';
}

function devicePose(key) {
  const spec = focusSpecs[key];
  const mode = layoutMode();
  stage.classList.toggle('is-stack', mode === 'stack');
  spec.obj.updateMatrixWorld(true);
  const P = spec.obj.localToWorld(new THREE.Vector3(...spec.local));
  const n = new THREE.Vector3(0, 0, 1).transformDirection(spec.obj.matrixWorld);
  const e = THREE.MathUtils.degToRad(spec.elev);
  const viewDir = n.multiplyScalar(Math.cos(e)).add(new THREE.Vector3(0, Math.sin(e), 0)).normalize(); // del objeto hacia la cámara
  const vTan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
  const hTan = vTan * camera.aspect;
  const fit = mode === 'side' ? { cx: -0.58, cy: 0, w: 0.72, h: 1.3 } : { cx: 0, cy: 0.56, w: 1.5, h: 0.6 };
  const d = Math.max(spec.size[0] / (fit.w * hTan), spec.size[1] / (fit.h * vTan));
  const fwd = viewDir.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const target = P.clone().addScaledVector(right, -fit.cx * d * hTan).addScaledVector(up, -fit.cy * d * vTan);
  return { target, pos: target.clone().addScaledVector(viewDir, d) };
}

const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function startTween(toPos, toTarget, toRotZ, onDone, withPhone = true) {
  tween = {
    t0: performance.now(),
    dur: reducedMotion ? 1 : 1100,
    fromPos: camera.position.clone(), toPos,
    fromTarget: controls.target.clone(), toTarget,
    fromRotZ: phoneGroup.rotation.z, toRotZ,
    fromY: phoneGroup.position.y, toY: anchors.phone.y,
    withPhone,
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
  if (tween.withPhone) {
    phoneGroup.rotation.z = THREE.MathUtils.lerp(tween.fromRotZ, tween.toRotZ, e);
    phoneGroup.position.y = THREE.MathUtils.lerp(tween.fromY, tween.toY, e);
  }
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

function beginFocus(key) {
  focusState = 'in';
  focusKey = key;
  controls.autoRotate = false;
  controls.enabled = false;
  hintEl.classList.add('is-faded');
  if (activeKey) clearActive(activeKey);
  saved.pos.copy(camera.position);
  saved.target.copy(controls.target);
  stage.classList.add('is-focus');
  renderer.domElement.classList.remove('is-pointer');
  pulseRings.forEach((r) => { r.visible = false; });
}

function openFor(key) {
  if (key === 'phone') openPhone();
  else openDevice(key);
}

function openPhone() {
  if (focusState !== 'none') return;
  beginFocus('phone');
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

function openDevice(key) {
  if (focusState !== 'none' || !focusSpecs[key]) return;
  beginFocus(key);
  stage.classList.add('is-device');
  const pose = devicePose(key);
  startTween(pose.pos, pose.target, 0, () => {
    focusState = 'open';
    backBtn.hidden = false;
    showBlueprint(key);
    bp.close.focus({ preventScroll: true });
  }, false);
}

function closeFocus() {
  if (focusState !== 'open') return;
  const wasPhone = focusKey === 'phone';
  focusState = 'out';
  if (wasPhone) {
    phoneScreen.classList.remove('is-shown');
    setTimeout(() => { phoneScreen.hidden = true; }, reducedMotion ? 0 : 350);
  } else {
    hideBlueprint();
  }
  backBtn.hidden = true;
  startTween(saved.pos.clone(), saved.target.clone(), 0.04, () => {
    focusState = 'none';
    focusKey = null;
    controls.enabled = true;
    controls.update();
    stage.classList.remove('is-focus', 'is-device', 'is-stack');
    pulseRings.forEach((r) => { r.visible = true; });
  }, wasPhone);
}

backBtn.addEventListener('click', closeFocus);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFocus(); });

/* ── Plano técnico: la lámina blueprint (1600 px de ancho) escalada dentro del panel ── */
const bp = {
  panel: document.getElementById('bpPanel'),
  kicker: document.getElementById('bpKicker'),
  title: document.getElementById('bpTitle'),
  viewport: document.getElementById('bpViewport'),
  canvas: document.getElementById('bpCanvas'),
  sheet: document.getElementById('bpSheet'),
  close: document.getElementById('bpClose'),
};
const BP_W = 1600;
let bpScale = 0.5;
let bpH = 1300;
let bpHideTimer = 0;

function bpApply() {
  bp.canvas.style.width = `${BP_W * bpScale}px`;
  bp.canvas.style.height = `${bpH * bpScale}px`;
  bp.sheet.style.transform = `scale(${bpScale})`;
}
const bpFitScale = () => Math.max(bp.viewport.clientWidth / BP_W, 0.4);
function bpZoomTo(next, anchorX, anchorY) {
  const vp = bp.viewport;
  const ax = anchorX ?? vp.clientWidth / 2;
  const ay = anchorY ?? vp.clientHeight / 2;
  const sx = (vp.scrollLeft + ax) / bpScale;
  const sy = (vp.scrollTop + ay) / bpScale;
  bpScale = Math.min(1.6, Math.max(0.25, next));
  bpApply();
  vp.scrollLeft = sx * bpScale - ax;
  vp.scrollTop = sy * bpScale - ay;
}

function showBlueprint(key) {
  clearTimeout(bpHideTimer);
  const data = blueprints[key];
  bp.kicker.textContent = data.label;
  bp.title.textContent = info[key].title;
  bp.sheet.innerHTML = data.html;
  bp.panel.hidden = false;
  bpH = bp.sheet.firstElementChild?.offsetHeight || 1300;
  bp.viewport.scrollTo(0, 0);
  bpScale = bpFitScale();
  bpApply();
  requestAnimationFrame(() => bp.panel.classList.add('is-shown'));
}

function hideBlueprint() {
  bp.panel.classList.remove('is-shown');
  bpHideTimer = setTimeout(() => { bp.panel.hidden = true; bp.sheet.innerHTML = ''; }, reducedMotion ? 0 : 450);
}

bp.close.addEventListener('click', closeFocus);
document.getElementById('bpIn').addEventListener('click', () => bpZoomTo(bpScale * 1.25));
document.getElementById('bpOut').addEventListener('click', () => bpZoomTo(bpScale / 1.25));
document.getElementById('bpFit').addEventListener('click', () => { bpZoomTo(bpFitScale()); bp.viewport.scrollTo(0, 0); });
bp.viewport.addEventListener('dblclick', (e) => {
  const r = bp.viewport.getBoundingClientRect();
  bpZoomTo(bpScale < 0.9 ? 1 : bpFitScale(), e.clientX - r.left, e.clientY - r.top);
});
bp.viewport.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const r = bp.viewport.getBoundingClientRect();
  bpZoomTo(bpScale * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

// arrastrar para recorrer el plano con el mouse
let bpPan = null;
bp.viewport.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  bpPan = { x: e.clientX, y: e.clientY, l: bp.viewport.scrollLeft, t: bp.viewport.scrollTop };
  bp.viewport.setPointerCapture(e.pointerId);
  bp.viewport.classList.add('is-panning');
});
bp.viewport.addEventListener('pointermove', (e) => {
  if (!bpPan) return;
  bp.viewport.scrollLeft = bpPan.l - (e.clientX - bpPan.x);
  bp.viewport.scrollTop = bpPan.t - (e.clientY - bpPan.y);
});
['pointerup', 'pointercancel'].forEach((t) => bp.viewport.addEventListener(t, () => { bpPan = null; bp.viewport.classList.remove('is-panning'); }));

// pellizco con dos dedos para acercar o alejar (un dedo recorre con scroll nativo)
let pinch = null;
const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
bp.viewport.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) pinch = { d: touchDist(e.touches), s: bpScale };
}, { passive: true });
bp.viewport.addEventListener('touchmove', (e) => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault();
  const r = bp.viewport.getBoundingClientRect();
  const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
  const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
  bpZoomTo(pinch.s * (touchDist(e.touches) / pinch.d), mx, my);
}, { passive: false });
bp.viewport.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });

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

/* clic directo sobre el modelo 3D de cualquier dispositivo */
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
  const key = keyFromHit(raycaster.intersectObjects(hitTargets, true)[0]);
  if (!key) return;
  // en pantallas táctiles el primer toque muestra la tarjeta y el segundo abre
  if (e.pointerType === 'touch' && activeKey !== key) { setActive(key); return; }
  openFor(key);
});

function keyFromHit(hit) {
  let obj = hit?.object ?? null;
  while (obj) {
    const k = keyByObject.get(obj);
    if (k) return k;
    obj = obj.parent;
  }
  return null;
}

/* ── Layout / resize ──────────────────────────────────────────────────── */
function resize() {
  const rect = stage.getBoundingClientRect();
  camera.aspect = rect.width / rect.height || 1;
  // en pantallas angostas se aleja la vista para que la maqueta (y el celular) quepan
  camera.zoom = Math.min(1, Math.max(0.45, camera.aspect * 0.85));
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height);
  if (focusState === 'open') {
    if (focusKey === 'phone') {
      const pose = focusPose();
      camera.position.copy(pose.pos);
      camera.lookAt(pose.target);
      placePhoneScreen();
    } else {
      const pose = devicePose(focusKey);
      camera.position.copy(pose.pos);
      controls.target.copy(pose.target);
      camera.lookAt(pose.target);
    }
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
    const key = keyFromHit(hit);
    if (key) setActive(key);
    else if (activeKey) clearActive(activeKey);
    renderer.domElement.classList.toggle('is-pointer', !!key);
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
