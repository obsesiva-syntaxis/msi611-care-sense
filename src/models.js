/* Modelos 3D de los dispositivos CareSense, con el diseño de las láminas blueprint.
   Las medidas están en milímetros dentro de `body` y se escalan con S a unidades de la maqueta
   (los sensores se ven ~3x más grandes que en la vida real para que se distingan). */
import * as THREE from 'three';

export const S = 0.0032;      // sensores: 50 mm → 0.16
const S_BIG = 0.003;          // hub y pastillero: 220 mm → 0.66

const V2 = (x, y) => new THREE.Vector2(x, y);

function centered(pts) {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return pts.map((p) => V2(p.x - cx, p.y - cy));
}
function heartPts(scale, n = 72) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    pts.push(V2(16 * Math.sin(t) ** 3 * scale, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale));
  }
  return centered(pts);
}
function shieldPts(w, h, n = 14) {
  const hw = w / 2, top = h / 2, se = -h * 0.05;
  const p0 = [hw, se], c = [hw, -h * 0.38], p2 = [0, -top];
  const rc = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    rc.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1]]);
  }
  const left = rc.slice(0, -1).reverse().map(([x, z]) => [-x, z]).concat([[-hw, se]]);
  return [[-hw, top - 1.5], [0, top], [hw, top - 1.5], [hw, se], ...rc, ...left].map(([x, y]) => V2(x, y));
}

function extrude(pts, depth, material, bevel = 0.4) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function lcdTexture() {
  const c = document.createElement('canvas');
  c.width = 310; c.height = 120;
  const g = c.getContext('2d');
  g.fillStyle = '#0a2b5c'; g.fillRect(0, 0, 310, 120);
  g.textAlign = 'center';
  g.fillStyle = '#e6f2ff'; g.font = '700 76px ui-monospace, Menlo, Consolas, monospace'; g.fillText('10:45', 155, 78);
  g.fillStyle = '#9ccbf5'; g.font = '500 20px ui-monospace, Menlo, Consolas, monospace'; g.fillText('22°C   48 %', 155, 107);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function photoTexture() {
  const c = document.createElement('canvas');
  c.width = 300; c.height = 200;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#ffd9a8'); sky.addColorStop(0.6, '#fbe9d0'); sky.addColorStop(1, '#bfe4f2');
  g.fillStyle = sky; g.fillRect(0, 0, 300, 200);
  g.fillStyle = '#ffb454'; g.beginPath(); g.arc(238, 52, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4f9a62'; g.beginPath(); g.moveTo(0, 170); g.quadraticCurveTo(90, 120, 180, 165); g.quadraticCurveTo(240, 140, 300, 160); g.lineTo(300, 200); g.lineTo(0, 200); g.fill();
  [[105, 118, '#1f9e94', 30], [160, 126, '#c96f4a', 24]].forEach(([x, y, col, r]) => {
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(x, y - r * 0.9, r * 0.62, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y + r * 0.55, r * 0.95, r * 0.8, 0, Math.PI, 0); g.lineTo(x + r * 0.95, 200); g.lineTo(x - r * 0.95, 200); g.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createModels(palette) {
  const M = {
    body: new THREE.MeshStandardMaterial({ color: palette.white, roughness: 0.35 }),
    accent: new THREE.MeshStandardMaterial({ color: palette.orange, emissive: palette.orange, emissiveIntensity: 0.3, roughness: 0.4 }),
    lens: new THREE.MeshStandardMaterial({ color: 0x9ad4ff, emissive: 0x4aa8e8, emissiveIntensity: 0.35, roughness: 0.15 }),
    dark: new THREE.MeshStandardMaterial({ color: palette.device, roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ color: palette.glass, transparent: true, opacity: 0.24, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    tab: new THREE.MeshStandardMaterial({ color: 0x9db8c8, roughness: 0.5 }),
  };
  const animated = { hubGlow: null, pillLit: [] };

  function newDevice(scale) {
    const group = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(scale);
    group.add(body);
    return { group, body };
  }
  const box = (w, h, d, material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  /* Casa base de los sensores: origen = centro de la placa trasera, frente hacia +z */
  function house(body, { w = 50, hw = 30, hp = 50, T = 12 }) {
    const pts = [[0, 0], [w, 0], [w, hw], [w / 2, hp], [0, hw]].map(([x, y]) => V2(x - w / 2, y - hp / 2));
    body.add(extrude(pts, T, M.body, 1.2));
    return T + 1.2; // z de la cara frontal
  }
  const decal = (geo, material, x, y, z) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    return m;
  };

  /* ── Refrigerador: casa + corazón, y corazón imán aparte ── */
  function fridge() {
    const { group, body } = newDevice(S);
    const zf = house(body, {});
    const heart = extrude(heartPts(0.625), 1.4, M.accent, 0.3);
    heart.position.set(0, -6, zf);
    body.add(heart);
    const magnet = extrude(heartPts(0.69), 6, M.accent, 0.4);
    magnet.position.set(-42, -6, 0);
    body.add(magnet);
    return group;
  }

  /* ── Puerta: casa + escudo, y escudo imán aparte (sobre la hoja) ── */
  function door() {
    const { group, body } = newDevice(S);
    const zf = house(body, {});
    const shield = extrude(shieldPts(18, 22), 1.4, M.accent, 0.3);
    shield.position.set(0, -6, zf);
    body.add(shield);
    const magnet = extrude(shieldPts(18, 22), 6, M.accent, 0.4);
    magnet.position.set(-61, -6, 15.6); // mm: sobre la hoja, que sobresale 15.6 mm del muro
    body.add(magnet);
    return group;
  }

  /* ── Movimiento: casa + sol, el centro es la lente ── */
  function motion() {
    const { group, body } = newDevice(S);
    const zf = house(body, {});
    const cy = -4;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 2.2, 28), M.lens);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, cy, zf + 0.6);
    body.add(lens);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const ray = box(4, 2.6, 1.4, M.accent);
      ray.position.set(Math.cos(a) * 11.5, cy + Math.sin(a) * 11.5, zf + 0.5);
      ray.rotation.z = a;
      body.add(ray);
    }
    return group;
  }

  /* ── Cocina: casa ancha con reloj, pantalla LCD, pulsador y rejilla ── */
  function kitchen() {
    const { group, body } = newDevice(S);
    const zf = house(body, { w: 90, hw: 42, hp: 70, T: 18 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.9, 8, 28), M.accent);
    ring.position.set(0, 18, zf + 0.2);
    body.add(ring);
    [[0, 4.2, 0], [3.2, 1.6, -0.5]].forEach(([dx, dy, rot], k) => {
      const hand = box(1.6, k === 0 ? 4.4 : 3.6, 1, M.accent);
      hand.position.set(dx / 2, 18 + dy / 2, zf + 0.2);
      hand.rotation.z = k === 0 ? 0 : -1.1;
      body.add(hand);
    });
    const frame = box(64, 26, 1.2, M.dark);
    frame.position.set(0, -13, zf + 0.4);
    body.add(frame);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(62, 24), new THREE.MeshBasicMaterial({ map: lcdTexture(), toneMapped: false }));
    lcd.position.set(0, -13, zf + 1.05);
    body.add(lcd);
    const button = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 2, 20), M.accent);
    button.rotation.x = Math.PI / 2;
    button.position.set(38, -13, zf + 0.5);
    body.add(button);
    for (let i = 0; i < 7; i++) {
      const slot = box(1.6, 3.5, 0.6, M.dark);
      slot.position.set(-15 + 5 * i, -29.2, zf + 0.2);
      body.add(slot);
    }
    return group;
  }

  /* ── Hub: base con banda de luz, dos placas transparentes con una foto y botón ── */
  function hub() {
    const { group, body } = newDevice(S_BIG);
    const base = box(200, 32, 70, M.dark);
    base.position.set(0, 16, 0);
    body.add(base);
    animated.hubGlow = new THREE.MeshStandardMaterial({ color: palette.orange, emissive: palette.orange, emissiveIntensity: 1.4, toneMapped: false });
    const band = box(156, 0.8, 18, animated.hubGlow);
    band.position.set(0, 32.2, -12);
    body.add(band);
    [-14, -10].forEach((z) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(150, 100, 2), M.glass);
      plate.position.set(0, 78, z);
      body.add(plate);
    });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(146, 96), new THREE.MeshBasicMaterial({ map: photoTexture(), side: THREE.DoubleSide, toneMapped: false }));
    photo.position.set(0, 78, -12);
    body.add(photo);
    const button = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 2.4, 32), M.body);
    button.position.set(0, 33.2, 15);
    body.add(button);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(16.5, 1.2, 8, 36), animated.hubGlow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 32.8, 15);
    body.add(ring);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(1.6, 12), new THREE.MeshBasicMaterial({ color: 0x0d1624 }));
      dot.position.set(-72 + c * 12, 10 + r * 12, 35.1);
      body.add(dot);
    }
    const light = new THREE.PointLight(palette.orange, 1.6, 1.6);
    light.position.set(0, 0.16, 0.02);
    group.add(light);
    return group;
  }

  /* ── Pastillero: 7 días × 3 tomas, luz por día y por toma, tapa translúcida ── */
  function pills() {
    const { group, body } = newDevice(S_BIG);
    const base = box(220, 32, 124, M.dark);
    base.position.set(0, 16, 0);
    body.add(base);
    const litMat = new THREE.MeshStandardMaterial({ color: palette.orange, emissive: palette.orange, emissiveIntensity: 0.9, toneMapped: false });
    animated.pillLit.push(litMat);
    const ledOff = new THREE.MeshBasicMaterial({ color: 0x2a3b52 });
    const ledOn = new THREE.MeshBasicMaterial({ color: palette.orange, toneMapped: false });
    const LIT_I = 2, LIT_J = 1;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
      const lit = i === LIT_I && j === LIT_J;
      const tap = box(24, 1.6, 30, lit ? litMat : M.tab);
      tap.position.set(-78 + 28 * i, 32.8, -31 + 34 * j);
      body.add(tap);
    }
    const dotGeo = new THREE.CircleGeometry(2, 16);
    const led = (x, z, on) => {
      const d = new THREE.Mesh(dotGeo, on ? ledOn : ledOff);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 32.2, z);
      body.add(d);
    };
    for (let i = 0; i < 7; i++) led(-78 + 28 * i, -57.5, i === LIT_I);
    for (let j = 0; j < 3; j++) led(-105, -31 + 34 * j, j === LIT_J);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(220, 8, 124), M.glass);
    lid.position.set(0, 36.5, 0);
    body.add(lid);
    const emblem = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [14, 0], [14, 7], [7, 14], [0, 7]].map(([x, y]) => V2(x - 7, y - 7)))), M.accent);
    emblem.rotation.x = -Math.PI / 2;
    emblem.position.set(88, 40.15, 44);
    body.add(emblem);
    return group;
  }

  return { fridge: fridge(), door: door(), motion: motion(), kitchen: kitchen(), hub: hub(), pills: pills(), animated };
}
