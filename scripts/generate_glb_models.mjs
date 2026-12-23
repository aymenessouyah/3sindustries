/**
 * Génère des modèles 3D CAO paramétriques (fichiers binaires .glb glTF 2.0)
 * pour 3SI — Sghaeir Service Industriel.
 *
 * Conventions : Y vertical (hauteur au-dessus du sol y = 0),
 * X = direction de déplacement du convoyeur, Z = axe transversal (bain d'huile côté +Z).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Polyfill minimal FileReader pour Node.js (utilisé par GLTFExporter en mode binaire)
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    constructor() {
      this.onload = null;
      this.onloadend = null;
      this.onerror = null;
      this.result = null;
    }
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      }).catch((err) => {
        if (this.onerror) this.onerror(err);
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Matériaux PBR réalistes (inox brossé, acier chromé, bande sombre, huile ambrée)
// ---------------------------------------------------------------------------
const MAT = {
  inox: new THREE.MeshStandardMaterial({ name: 'Inox_brosse_304', color: 0xaab4c0, metalness: 0.93, roughness: 0.28 }),
  inoxClair: new THREE.MeshStandardMaterial({ name: 'Inox_poli_bords', color: 0xc9d2dc, metalness: 0.95, roughness: 0.2 }),
  inoxSatin: new THREE.MeshStandardMaterial({ name: 'Inox_satine_embouti', color: 0x98a3b0, metalness: 0.88, roughness: 0.38, side: THREE.DoubleSide }),
  chrome: new THREE.MeshStandardMaterial({ name: 'Acier_chrome', color: 0xe8eef5, metalness: 1.0, roughness: 0.1 }),
  acierSombre: new THREE.MeshStandardMaterial({ name: 'Acier_usine_gris', color: 0x414954, metalness: 0.82, roughness: 0.36 }),
  bande: new THREE.MeshStandardMaterial({ name: 'Bande_transport_noire', color: 0x0c0d11, metalness: 0.0, roughness: 0.92 }),
  caoutchouc: new THREE.MeshStandardMaterial({ name: 'Patin_caoutchouc', color: 0x1b1d22, metalness: 0.05, roughness: 0.88 }),
  huile: new THREE.MeshStandardMaterial({ name: 'Huile_vegetale_ambree', color: 0x3b1a02, metalness: 0.0, roughness: 0.2, emissive: 0x080200, emissiveIntensity: 0.2 }),
  moteur: new THREE.MeshStandardMaterial({ name: 'Carter_motoriseur_acier', color: 0x7d8a99, metalness: 0.65, roughness: 0.38 }),
  ecran: new THREE.MeshStandardMaterial({ name: 'Ecran_variateur', color: 0x132422, metalness: 0.2, roughness: 0.2, emissive: 0x1d594c, emissiveIntensity: 0.55 }),
  rouge: new THREE.MeshStandardMaterial({ name: 'Arret_urgence', color: 0xa82520, metalness: 0.15, roughness: 0.38 }),
  vert: new THREE.MeshStandardMaterial({ name: 'Voyant_vert', color: 0x238a4b, metalness: 0.15, roughness: 0.35, emissive: 0x0d3d1e, emissiveIntensity: 0.4 }),
};

function group(name, parent) {
  const g = new THREE.Group();
  g.name = name;
  if (parent) parent.add(g);
  return g;
}

function addMesh(geo, mat, parent, x = 0, y = 0, z = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.name = name || `Piece_${mat.name}`;
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  const rr = Math.max(0.0005, Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005));
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/** Boîte à arêtes chanfreinées de dimensions exactes (w en X, h en Y, d en Z). */
const boxGeoCache = new Map();
function rboxGeo(w, h, d, radius = 0.006, bevel = 0.0025) {
  const b = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const r = Math.min(radius, w / 2 - b - 0.0002, d / 2 - b - 0.0002);
  if (r <= 0.0002 || b <= 0) {
    return new THREE.BoxGeometry(w, h, d);
  }
  const key = `${w.toFixed(4)}_${h.toFixed(4)}_${d.toFixed(4)}_${r.toFixed(4)}_${b.toFixed(4)}`;
  if (boxGeoCache.has(key)) return boxGeoCache.get(key);
  const shape = roundedRectShape(w, d, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, h - 2 * b),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 6,
  });
  geo.center();
  geo.rotateX(-Math.PI / 2);
  boxGeoCache.set(key, geo);
  return geo;
}

function rbox(w, h, d, mat, parent, x = 0, y = 0, z = 0, radius = 0.006, name = '') {
  return addMesh(rboxGeo(w, h, d, radius), mat, parent, x, y, z, name);
}

function box(w, h, d, mat, parent, x = 0, y = 0, z = 0, name = '') {
  const key = `B_${w}_${h}_${d}`;
  let geo = boxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    boxGeoCache.set(key, geo);
  }
  return addMesh(geo, mat, parent, x, y, z, name);
}

const cylGeoCache = new Map();
function cylGeo(r, h, segs = 28, rTop = null) {
  const rt = rTop === null ? r : rTop;
  const key = `${r.toFixed(5)}_${h.toFixed(5)}_${segs}_${rt.toFixed(5)}`;
  if (!cylGeoCache.has(key)) {
    cylGeoCache.set(key, new THREE.CylinderGeometry(rt, r, h, segs, 1, false));
  }
  return cylGeoCache.get(key);
}

/** Cylindre orienté selon 'x', 'y' ou 'z'. */
function cyl(r, h, mat, parent, x = 0, y = 0, z = 0, axis = 'y', segs = 28, rTop = null) {
  const m = addMesh(cylGeo(r, h, segs, rTop), mat, parent, x, y, z);
  if (axis === 'x') m.rotation.z = -Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

/** Tube carré creux (profilé inox) de longueur len orienté selon 'x', 'y' ou 'z'. */
function squareTube(len, size, wall, mat, parent, x = 0, y = 0, z = 0, axis = 'y', name = '') {
  const s = size / 2, si = s - wall;
  const rOut = Math.min(s * 0.35, wall * 1.4);
  const rIn = Math.max(0.0004, rOut * 0.45);
  const outer = roundedRectShape(size, size, rOut);
  const hole = new THREE.Path();
  // trou intérieur (sens opposé géré par ExtrudeGeometry)
  hole.moveTo(-si + rIn, -si);
  hole.lineTo(si - rIn, -si);
  hole.quadraticCurveTo(si, -si, si, -si + rIn);
  hole.lineTo(si, si - rIn);
  hole.quadraticCurveTo(si, si, si - rIn, si);
  hole.lineTo(-si + rIn, si);
  hole.quadraticCurveTo(-si, si, -si, si - rIn);
  hole.lineTo(-si, -si + rIn);
  hole.quadraticCurveTo(-si, -si, -si + rIn, -si);
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, { depth: len, bevelEnabled: false, steps: 1, curveSegments: 4 });
  geo.translate(0, 0, -len / 2);
  geo.center();
  // Profil dessiné en XY, extrudé en Z -> rotation selon l'axe demandé
  if (axis === 'y') geo.rotateX(-Math.PI / 2);
  else if (axis === 'x') geo.rotateY(Math.PI / 2);
  return addMesh(geo, mat, parent, x, y, z, name || 'Profil_carre_inox');
}

/** Barre / tube cylindrique ou carré entre deux points 3D. */
function barBetween(p1, p2, size, mat, parent, square = true) {
  const a = new THREE.Vector3(...p1);
  const b = new THREE.Vector3(...p2);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = square ? rboxGeo(size, len, size, size * 0.15, 0.001) : cylGeo(size, len, 20);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'Entretoise_diagonale';
  parent.add(m);
  return m;
}

function pipeAlong(points, radius, mat, parent, name = 'Tuyauterie_inox') {
  const pts = points.map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
  const geo = new THREE.TubeGeometry(curve, Math.max(32, pts.length * 14), radius, 20, false);
  return addMesh(geo, mat, parent, 0, 0, 0, name);
}

function footplate(parent, x, y, z, size = 0.13) {
  rbox(size, 0.01, size, MAT.inoxClair, parent, x, y + 0.005, z, 0.008, 'Platine_de_base');
  const off = size / 2 - 0.018;
  for (const dx of [-off, off]) {
    for (const dz of [-off, off]) {
      cyl(0.007, 0.016, MAT.acierSombre, parent, x + dx, y + 0.018, z + dz, 'y', 6, 0.007);
    }
  }
}

// ---------------------------------------------------------------------------
// Moule oblong embouti (forme super-ellipse) en inox — géométrie creuse réaliste
// ---------------------------------------------------------------------------
function superRing(rx, rz, nExp, count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const x = rx * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / nExp);
    const z = rz * Math.sign(st) * Math.pow(Math.abs(st), 2 / nExp);
    pts.push([x, z]);
  }
  return pts;
}

function pushQuadStrip(positions, indices, ringA, yA, ringB, yB, cx = 0, cz = 0) {
  const n = ringA.length;
  const base = positions.length / 3;
  // chaque anneau dupliqué pour conserver des plis nets entre bandes
  for (let i = 0; i < n; i++) {
    positions.push(ringA[i][0] + cx, yA, ringA[i][1] + cz);
  }
  for (let i = 0; i < n; i++) {
    positions.push(ringB[i][0] + cx, yB, ringB[i][1] + cz);
  }
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    const a = base + i;
    const b = base + i2;
    const c = base + n + i;
    const d = base + n + i2;
    indices.push(a, b, c, b, d, c);
  }
}

function pushDisk(positions, indices, ring, y, up = true, cx = 0, cz = 0) {
  const base = positions.length / 3;
  positions.push(cx, y, cz);
  for (const [x, z] of ring) positions.push(x + cx, y, z + cz);
  for (let i = 0; i < ring.length; i++) {
    const a = base + 1 + i;
    const b = base + 1 + ((i + 1) % ring.length);
    if (up) indices.push(base, b, a);
    else indices.push(base, a, b);
  }
}

/**
 * Moule oblong embouti : lx (longueur X au bord supérieur), lz (largeur Z),
 * h hauteur, wall épaisseur de paroi, taper retrait au fond (0..0.25).
 */
function createMoldGeometry(lx = 0.132, lz = 0.084, h = 0.062, wall = 0.0045, taper = 0.09, lip = 0.011) {
  const N = 72, nExp = 4.6;
  const bx = (lx / 2) * (1 - taper), bz = (lz / 2) * (1 - taper);
  const tx = lx / 2, tz = lz / 2;
  const botOuter = superRing(bx, bz, nExp, N);
  const topOuter = superRing(tx, tz, nExp, N);
  const lipOuter = superRing(tx + lip, tz + lip, nExp, N);
  const topInner = superRing(Math.max(0.005, tx - wall), Math.max(0.005, tz - wall), nExp, N);
  const botInner = superRing(Math.max(0.005, (bx - wall) * 1.01), Math.max(0.005, (bz - wall) * 1.01), nExp, N);

  const pos = [];
  const idx = [];

  // Vérifier l'orientation horaire/trigonométrique de superRing (X=cos, Z=sin dans plan XZ)
  // Dans le plan XZ, (cos t, sin t) est orienté tel que t croissant va de +X vers +Z.
  // En repère Y-up, +X -> +Z correspond à une rotation autour de -Y (normale -Y pour un polygone).
  // On vérifie la normale par cross product et on inverse si nécessaire après computeVertexNormals via doubleSide ?
  // Non : on impose des indices cohérents en testant le signe de la normale sur une bande.

  const strip = (rA, yA, rB, yB) => pushQuadStripOriented(pos, idx, rA, yA, rB, yB);

  // Paroi extérieure (de bas en haut)
  strip(botOuter, 0, topOuter, h);
  // Rebord / collerette horizontale (de l'extérieur vers l'intérieur, face vers le haut)
  strip(topOuter, h, topInner, h);
  // Collerette extérieure (petit retour vers le bas)
  // On ajoute une bande extérieure à la collerette séparée :
  pushLipOuter(pos, idx, lipOuter, topOuter, h, 0.004);
  // Paroi intérieure (de haut en bas)
  strip(topInner, h, botInner, 0.0035);
  // Fond intérieur (face vers le haut) et dessous (face vers le bas)
  pushDiskUp(pos, idx, botInner, 0.0035);
  pushDiskDown(pos, idx, botOuter, 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function pushQuadStripOriented(positions, indices, rA, yA, rB, yB) {
  const n = rA.length;
  const base = positions.length / 3;
  for (let i = 0; i < n; i++) positions.push(rA[i][0], yA, rA[i][1]);
  for (let i = 0; i < n; i++) positions.push(rB[i][0], yB, rB[i][1]);
  // On calcule la direction normale souhaitée : de rA (ou du centre) vers rB extérieur/haut
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    const a = base + i;
    const b = base + i2;
    const c = base + n + i;
    const d = base + n + i2;
    indices.push(a, c, b, b, c, d);
  }
}

function pushLipOuter(positions, indices, rLip, rNeck, yTop, drop) {
  // petite collerette : largeur lx+2*lip - extérieur tombé de `drop`
  pushQuadStripOriented(positions, indices, rLip, yTop - drop, rLip, yTop);
  // combler l'écart entre lipOuter et topOuter par un plat supérieur
  const n = rLip.length;
  const base = positions.length / 3;
  for (let i = 0; i < n; i++) positions.push(rNeck[i][0], yTop, rNeck[i][1]);
  for (let i = 0; i < n; i++) positions.push(rLip[i][0], yTop, rLip[i][1]);
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    indices.push(base + i, base + i2, base + n + i, base + i2, base + n + i2, base + n + i);
  }
}

function pushDiskUp(positions, indices, ring, y) {
  const base = positions.length / 3;
  positions.push(0, y, 0);
  for (const [x, z] of ring) positions.push(x, y, z);
  for (let i = 0; i < ring.length; i++) {
    indices.push(base, base + 1 + i, base + 1 + ((i + 1) % ring.length));
  }
}

function pushDiskDown(positions, indices, ring, y) {
  const base = positions.length / 3;
  positions.push(0, y, 0);
  for (const [x, z] of ring) positions.push(x, y, z);
  for (let i = 0; i < ring.length; i++) {
    indices.push(base, base + 1 + ((i + 1) % ring.length), base + 1 + i);
  }
}

// Corriger l'orientation générale des faces du moule : on recalcule en garantissant
// que les normales des parois pointent hors du volume (vérification automatique via MeshStandardMaterial DoubleSide sur inoxSatin ? Non : testons l'orientation par produit vectoriel explicite).
function makeMoldGeoChecked(lx, lz, h, wall, taper, lip) {
  // Construction explicite avec orientation vérifiée par normale géométrique
  const N = 72, nExp = 4.6;
  const bx = (lx / 2) * (1 - taper), bz = (lz / 2) * (1 - taper);
  const tx = lx / 2, tz = lz / 2;
  // superRing(i=0 -> +X ; i=N/4 -> +Z). Dans le plan XZ avec Y vers le haut :
  // t=0 -> (rx, 0, 0), t=pi/2 -> (0, 0, rz).
  // vecteur suivant - précédent = direction tangente T ; vecteur montant U = (0, h, 0).
  // Pour une paroi extérieure, normale sortante N_out vérifie : on teste (v1 - v0) x (v2 - v0).

  const positions = [];
  const indices = [];

  function addQuad(p0, p1, p2, p3, expectedOutwardHint) {
    // p0,p1 sur anneau 1 (i, i+1) ; p2,p3 sur anneau 2 correspondants
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
    const c = new THREE.Vector3(...p2), d = new THREE.Vector3(...p3);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    if (n.dot(expectedOutwardHint) >= 0) {
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    } else {
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  function ringAt(rx, rz, y) {
    const out = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const ct = Math.cos(t), st = Math.sin(t);
      out.push([
        rx * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / nExp),
        y,
        rz * Math.sign(st) * Math.pow(Math.abs(st), 2 / nExp),
      ]);
    }
    return out;
  }

  function connectRings(r1, r2, mode) {
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N;
      const p0 = r1[i], p1 = r1[i2], p2 = r2[i], p3 = r2[i2];
      const mx = (p0[0] + p1[0] + p2[0]) / 3;
      const mz = (p0[2] + p1[2] + p2[2]) / 3;
      let hint;
      if (mode === 'outer') hint = new THREE.Vector3(mx, 0, mz).normalize();
      else if (mode === 'inner') hint = new THREE.Vector3(-mx, 0, -mz).normalize();
      else hint = new THREE.Vector3(0, 1, 0); // rebords
      addQuad(p0, p1, p3, p2, hint); // (p0,p1) bas? on passe les deux niveaux correctement ci-dessous
    }
  }

  // Version plus directe et fiable : connect(rBottom, rTop, hintFunction)
  positions.length = 0;
  indices.length = 0;
  function band(rLow, rHigh, hintFn) {
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N;
      const a = rLow[i], b = rLow[i2], c = rHigh[i], d = rHigh[i2];
      const hint = hintFn((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, a[1], c[1]);
      // addQuad attend p0, p1 (deux points consécutifs du même anneau) et p2 correspondant au 2e anneau de p0
      addQuad(a, b, c, d, hint);
    }
  }

  const botO = ringAt(bx, bz, 0);
  const lipBO = ringAt(tx + lip, tz + lip, h - 0.004);
  const topO = ringAt(tx + lip, tz + lip, h);
  const topIn = ringAt(tx - wall, tz - wall, h);
  const botI = ringAt(Math.max(0.005, bx - wall), Math.max(0.005, bz - wall), 0.0035);

  // paroi externe du moule (du pied jusqu'à la collerette)
  const wallO = ringAt(tx, tz, h - 0.004);
  band(botO, wallO, (x, z) => new THREE.Vector3(x, 0.15, z));
  band(wallO, lipBO, (x, z) => new THREE.Vector3(x, 0, z)); // petit élargissement collerette
  band(lipBO, topO, (x, z) => new THREE.Vector3(x, 0.2, z));
  // dessus du rebord (du bord extérieur vers l'ouverture intérieure)
  band(topO, topIn, () => new THREE.Vector3(0, 1, 0));
  // paroi interne (du haut vers le fond)
  band(botI, topIn, (x, z) => new THREE.Vector3(-x, 0.08, -z));
  // fond interne
  addPolygonFan(positions, indices, botI, 0.0035, true);
  // dessous externe
  addPolygonFan(positions, indices, botO, 0, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addPolygonFan(positions, indices, ring, y, up) {
  const base = positions.length / 3;
  positions.push(0, y, 0);
  for (const [x, , z] of ring) positions.push(x, y, z);
  for (let i = 0; i < ring.length; i++) {
    const a = base + 1 + i;
    const b = base + 1 + ((i + 1) % ring.length);
    // tester l'orientation de (centre -> a) x (centre -> b)
    const ax = ring[i][0], az = ring[i][2];
    const bxx = ring[(i + 1) % ring.length][0], bzz = ring[(i + 1) % ring.length][2];
    const crossY = az * bxx - ax * bzz; // (a x b)_y = az*bx - ax*bz
    if ((up && crossY > 0) || (!up && crossY < 0)) indices.push(base, a, b);
    else indices.push(base, b, a);
  }
}

// Corriger addQuad pour band() : p0=a (rLow[i]), p1=b (rLow[i2]), p2=c (rHigh[i]), p3=d (rHigh[i2]).
// Dans band ci-dessus on appelle addQuad(a, b, c, d, hint) ce qui correspond exactement à cela.

// ---------------------------------------------------------------------------
// 1. LIGNE DE TREMPAGE 5 MOULES + PORTIQUE À 5 LAMES (modèle principal animable)
//    Groupes animables exportés : "PorteLamesMobile" (translation Z), "LamesPlongeur" (descente Y)
// ---------------------------------------------------------------------------
function buildLigneTrempage() {
  const root = group('LigneTrempage3SI');
  const M_XS = [-0.32, -0.16, 0, 0.16, 0.32];
  const BELT_Y = 0.9;
  const Z_BATH = 0.5;

  // --- Convoyeur à bande sombre, profilés et pieds inox ---
  const conv = group('Convoyeur_Inox', root);
  const L = 4.4;
  // Bande transporteuse sombre (boucle fermée stylisée)
  box(L - 0.16, 0.032, 0.48, MAT.bande, conv, 0, BELT_Y - 0.016, 0, 'Bande_Noire_Superieure');
  box(L - 0.16, 0.024, 0.48, MAT.bande, conv, 0, BELT_Y - 0.135, 0, 'Bande_Retour');
  // Tambours de bout
  for (const dx of [-L / 2 + 0.08, L / 2 - 0.08]) {
    cyl(0.068, 0.49, MAT.inoxClair, conv, dx, BELT_Y - 0.075, 0, 'z', 36).name = 'Rouleau_Tambour';
    cyl(0.022, 0.62, MAT.acierSombre, conv, dx, BELT_Y - 0.075, 0, 'z', 20, 0.022);
  }
  // Profilés latéraux en U inox + rebord plié supérieur
  for (const sz of [-1, 1]) {
    const zc = sz * 0.265;
    box(L + 0.08, 0.13, 0.012, MAT.inox, conv, 0, BELT_Y - 0.045, zc, 'Profil_Lateral_Inox');
    box(L + 0.08, 0.012, 0.036, MAT.inoxClair, conv, 0, BELT_Y + 0.022, zc - sz * 0.012, 'Rebord_Superieur_Inox');
    // longeron inférieur carré
    squareTube(L - 0.06, 0.04, 0.003, MAT.inox, conv, 0, BELT_Y - 0.125, zc - sz * 0.006, 'x');
    // Petites galets / vis latérales visibles sur le flanc comme sur le plan CAO
    for (let i = 0; i <= 26; i++) {
      const gx = -L / 2 + 0.12 + i * ((L - 0.24) / 26);
      cyl(0.013, 0.018, MAT.inoxClair, conv, gx, BELT_Y + 0.012, zc + sz * 0.014, 'z', 16);
    }
  }
  // Pieds doubles, entretoises basses et diagonales en tube carré inox
  const legXs = [-1.95, -1.17, -0.39, 0.39, 1.17, 1.95];
  for (const lx of legXs) {
    // traverse haute sous la bande
    squareTube(0.53, 0.04, 0.003, MAT.inox, conv, lx, BELT_Y - 0.14, 0, 'z');
    for (const sz of [-1, 1]) {
      squareTube(0.79, 0.045, 0.003, MAT.inox, conv, lx, 0.405, sz * 0.235, 'y');
      footplate(conv, lx, 0, sz * 0.235, 0.11);
    }
  }
  for (let k = 0; k < legXs.length - 1; k++) {
    const x1 = legXs[k], x2 = legXs[k + 1], xm = (x1 + x2) / 2;
    for (const sz of [-1, 1]) {
      squareTube(x2 - x1, 0.03, 0.0025, MAT.inox, conv, xm, 0.24, sz * 0.235, 'x');
      barBetween([x1, 0.25, sz * 0.235], [xm, BELT_Y - 0.16, sz * 0.235], 0.026, MAT.inox, conv, true);
      barBetween([x2, 0.25, sz * 0.235], [xm, BELT_Y - 0.16, sz * 0.235], 0.026, MAT.inox, conv, true);
    }
  }
  // Motoréducteur inox à l'extrémité +X
  const mot = group('Motoréducteur_Inox', conv);
  rbox(0.24, 0.2, 0.19, MAT.moteur, mot, L / 2 + 0.13, BELT_Y - 0.08, -0.36, 0.02);
  cyl(0.08, 0.24, MAT.moteur, mot, L / 2 + 0.34, BELT_Y - 0.08, -0.36, 'x', 32);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    box(0.18, 0.006, 0.014, MAT.acierSombre, mot, L / 2 + 0.34, BELT_Y - 0.08 + Math.sin(a) * 0.082, -0.36 + Math.cos(a) * 0.082);
  }

  // --- Plaque support et 5 moules oblongs sur le convoyeur (z = 0) ---
  const trayGroup = group('Ensemble_5_Moules_Oblongs', root);
  const trayY = BELT_Y + 0.0175;
  rbox(0.94, 0.035, 0.235, MAT.inoxClair, trayGroup, 0, trayY, 0, 0.025, 'Plaque_Support_Inox');
  const moldGeo = makeMoldGeoChecked(0.132, 0.084, 0.085, 0.0048, 0.1, 0.012);
  for (let i = 0; i < 5; i++) {
    const m = addMesh(moldGeo, MAT.inoxSatin, trayGroup, M_XS[i], trayY + 0.0175, 0, `Moule_Oblong_${i + 1}`);
    m.castShadow = true;
    m.receiveShadow = true;
  }

  // --- Bac à huile inox à 5 compartiments sur le côté +Z du convoyeur ---
  const bath = group('Bac_Huile_5_Compartiments', root);
  const BLX = 0.86, BWZ = 0.38, Z_RIM = 0.97, Z_BOT = 0.79, T = 0.01;
  const bathCenterY = (Z_BOT + Z_RIM) / 2;
  const bathH = Z_RIM - Z_BOT;
  // Parois extérieures (bac réellement ouvert)
  box(BLX, bathH, T, MAT.inox, bath, 0, bathCenterY, Z_BATH - BWZ / 2 + T / 2, 'Paroi_Bac_Arriere');
  box(BLX, bathH, T, MAT.inox, bath, 0, bathCenterY, Z_BATH + BWZ / 2 - T / 2, 'Paroi_Bac_Avant');
  box(T, bathH, BWZ - 2 * T, MAT.inox, bath, -BLX / 2 + T / 2, bathCenterY, Z_BATH, 'Paroi_Bac_Gauche');
  box(T, bathH, BWZ - 2 * T, MAT.inox, bath, BLX / 2 - T / 2, bathCenterY, Z_BATH, 'Paroi_Bac_Droite');
  box(BLX - 2 * T, 0.008, BWZ - 2 * T, MAT.inoxSatin, bath, 0, Z_BOT + 0.004, Z_BATH, 'Fond_Bac_Inox');
  // Rebord plié périphérique (collerette inox)
  const rimY = Z_RIM + 0.004;
  box(BLX + 0.05, 0.008, 0.03, MAT.inoxClair, bath, 0, rimY, Z_BATH - BWZ / 2 - 0.007, 'Collerette_Bac');
  box(BLX + 0.05, 0.008, 0.03, MAT.inoxClair, bath, 0, rimY, Z_BATH + BWZ / 2 + 0.007, 'Collerette_Bac');
  box(0.03, 0.008, BWZ + 0.036, MAT.inoxClair, bath, -BLX / 2 - 0.017, rimY, Z_BATH, 'Collerette_Bac');
  box(0.03, 0.008, BWZ + 0.036, MAT.inoxClair, bath, BLX / 2 + 0.017, rimY, Z_BATH, 'Collerette_Bac');
  // 4 cloisons internes en inox formant les 5 compartiments d'huile
  for (const dx of [-0.24, -0.08, 0.08, 0.24]) {
    box(0.006, 0.148, BWZ - 2 * T, MAT.inoxClair, bath, dx, Z_BOT + 0.074, Z_BATH, 'Cloison_Compartiment');
  }
  // Huile ambrée sombre dans le bac (visible dans chacune des 5 cases)
  box(BLX - 2 * T - 0.002, 0.004, BWZ - 2 * T - 0.002, MAT.huile, bath, 0, 0.935, Z_BATH, 'Surface_Huile_Ambree');
  // Pieds du bain d'huile et barres de liaison
  for (const lx of [-0.37, 0.37]) {
    squareTube(Z_BOT - 0.01, 0.04, 0.003, MAT.inox, bath, lx, (Z_BOT - 0.01) / 2, Z_BATH - 0.14, 'y');
    squareTube(Z_BOT - 0.01, 0.04, 0.003, MAT.inox, bath, lx, (Z_BOT - 0.01) / 2, Z_BATH + 0.14, 'y');
    footplate(bath, lx, 0, Z_BATH - 0.14, 0.1);
    footplate(bath, lx, 0, Z_BATH + 0.14, 0.1);
    squareTube(0.32, 0.025, 0.002, MAT.inox, bath, lx, 0.18, Z_BATH, 'z');
  }
  // Coffret de thermostatage inox sur le côté +X du bac (sans texte)
  rbox(0.11, 0.23, 0.26, MAT.inox, bath, BLX / 2 + 0.058, 0.89, Z_BATH, 0.012, 'Coffret_Thermostatage');
  box(0.004, 0.075, 0.12, MAT.ecran, bath, BLX / 2 + 0.115, 0.94, Z_BATH, 'Ecran_Afficheur');
  cyl(0.013, 0.012, MAT.vert, bath, BLX / 2 + 0.117, 0.86, Z_BATH - 0.05, 'x', 20);
  cyl(0.013, 0.012, MAT.rouge, bath, BLX / 2 + 0.117, 0.86, Z_BATH + 0.05, 'x', 20);
  // Sonde de température et robinet de vidange
  cyl(0.006, 0.16, MAT.chrome, bath, BLX / 2 - 0.05, Z_RIM + 0.04, Z_BATH - 0.13, 'y', 16);
  cyl(0.018, 0.09, MAT.inoxClair, bath, 0.22, Z_BOT + 0.035, Z_BATH + BWZ / 2 + 0.04, 'z', 20);
  cyl(0.022, 0.01, MAT.acierSombre, bath, 0.22, Z_BOT + 0.06, Z_BATH + BWZ / 2 + 0.07, 'y', 20);

  // --- Portique inox à 4 montants enjambant le convoyeur et le bac d'huile ---
  const gantry = group('Portique_Inox', root);
  const GX = 0.78, ZF = -0.44, ZN = 0.92, GY_TOP = 2.14;
  for (const px of [-GX, GX]) {
    for (const pz of [ZF, ZN]) {
      squareTube(GY_TOP, 0.06, 0.0035, MAT.inox, gantry, px, GY_TOP / 2, pz, 'y', 'Montant_Portique');
      footplate(gantry, px, 0, pz, 0.14);
    }
  }
  // Ceinture supérieure (tubes carrés inox)
  const zcRing = (ZF + ZN) / 2;
  squareTube(GX * 2 + 0.06, 0.065, 0.0035, MAT.inox, gantry, 0, GY_TOP, ZF, 'x', 'Longeron_Top_X');
  squareTube(GX * 2 + 0.06, 0.065, 0.0035, MAT.inox, gantry, 0, GY_TOP, ZN, 'x', 'Longeron_Top_X');
  squareTube(ZN - ZF, 0.065, 0.0035, MAT.inox, gantry, -GX, GY_TOP, zcRing, 'z', 'Traverse_Top_Z');
  squareTube(ZN - ZF, 0.065, 0.0035, MAT.inox, gantry, GX, GY_TOP, zcRing, 'z', 'Traverse_Top_Z');
  // 2 traverses intermédiaires à x = ±0.20 supportant les rails de translation Z
  for (const rx of [-0.2, 0.2]) {
    squareTube(ZN - ZF, 0.06, 0.0035, MAT.inox, gantry, rx, GY_TOP - 0.005, zcRing, 'z', 'Traverse_Rail_Z');
  }
  // Équerres diagonales de renfort en tête de montants
  for (const px of [-GX, GX]) {
    barBetween([px, GY_TOP - 0.32, ZF + 0.03], [px, GY_TOP - 0.03, ZF + 0.3], 0.028, MAT.inox, gantry, true);
    barBetween([px, GY_TOP - 0.32, ZN - 0.03], [px, GY_TOP - 0.03, ZN - 0.3], 0.028, MAT.inox, gantry, true);
  }
  // Rails linéaires de translation transversale (le long de Z, entre bain z=0.50 et moules z=0)
  for (const rx of [-0.2, 0.2]) {
    const railLen = 1.16; // de z = -0.38 à z = +0.78
    box(0.034, 0.034, railLen, MAT.acierSombre, gantry, rx, 1.99, 0.2, 'Rail_Lineaire_Z');
    box(0.016, 0.008, railLen, MAT.chrome, gantry, rx, 1.972, 0.2, 'Guidage_Chrome_Z');
    // supports rails sous les traverses
    for (const sz of [-0.32, 0.2, 0.72]) {
      rbox(0.08, 0.1, 0.04, MAT.inox, gantry, rx, 2.07, sz, 0.006);
    }
  }

  // --- Chariot mobile au-dessus du bain (position initiale : Z = Z_BATH = 0.50, Y repère = 1.84) ---
  const porteMobile = group('PorteLamesMobile', root);
  porteMobile.position.set(0, 1.84, Z_BATH);

  // Pattins sur les rails (coordonnées locales autour de (0,0,0) du groupe mobile)
  for (const rx of [-0.2, 0.2]) {
    rbox(0.082, 0.07, 0.13, MAT.acierSombre, porteMobile, rx, 0.12, 0, 0.008, 'Patin_Rail');
    box(0.095, 0.014, 0.17, MAT.inoxClair, porteMobile, rx, 0.075, 0, 'Semelle_Patin');
  }
  // Tableau / pont transversal du chariot
  rbox(0.86, 0.034, 0.2, MAT.inox, porteMobile, 0, 0.04, 0, 0.01, 'Pont_Chariot_Mobile');
  // Douilles à billes sur le pont
  for (const dx of [-0.35, 0.35]) {
    for (const dz of [-0.045, 0.045]) {
      cyl(0.022, 0.06, MAT.acierSombre, porteMobile, dx, 0.02, dz, 'y', 20);
    }
  }
  // Vérin électro-pneumatique central inox monté sur le chariot (entre les rails x = ±0.20)
  rbox(0.12, 0.03, 0.12, MAT.acierSombre, porteMobile, 0, 0.07, 0, 0.008, 'Bride_Verin');
  cyl(0.052, 0.24, MAT.inoxClair, porteMobile, 0, 0.2, 0, 'y', 32).name = 'Corps_Verin_Inox';
  cyl(0.058, 0.022, MAT.acierSombre, porteMobile, 0, 0.325, 0, 'y', 32);
  cyl(0.03, 0.05, MAT.acierSombre, porteMobile, 0, 0.37, 0, 'y', 24, 0.025);

  // Ensemble descendant "LamesPlongeur" (enfant du chariot mobile — se déplace en Y)
  const plongeur = group('LamesPlongeur', porteMobile);
  // Traverse porte-lames à Y local -0.36 (soit y monde = 1.48 au repos)
  rbox(0.88, 0.04, 0.095, MAT.inox, plongeur, 0, -0.36, 0, 0.008, 'Traverse_Porte_Lames');
  // Tige de piston chromée reliant traverse et vérin
  cyl(0.017, 0.34, MAT.chrome, plongeur, 0, -0.18, 0, 'y', 24);
  // 4 colonnes de guidage chromées
  for (const dx of [-0.35, 0.35]) {
    for (const dz of [-0.045, 0.045]) {
      cyl(0.012, 0.38, MAT.chrome, plongeur, dx, -0.17, dz, 'y', 20);
      cyl(0.016, 0.014, MAT.acierSombre, plongeur, dx, 0.022, dz, 'y', 20);
    }
  }
  // 5 lames verticales inox avec serre-lames et fusées de fixation
  for (let i = 0; i < 5; i++) {
    const bx = M_XS[i];
    // serre-lame boulonné sous la traverse
    rbox(0.056, 0.024, 0.06, MAT.inoxClair, plongeur, bx, -0.39, 0, 0.004, `Serre_Lame_${i + 1}`);
    cyl(0.008, 0.075, MAT.acierSombre, plongeur, bx, -0.44, 0, 'y', 16, 0.008);
    // lame oblongue verticale (épaisseur fine en Z = 12 mm, largeur X = 98 mm, hauteur Y = 0.20 m)
    // Sommet de lame à y local -0.43, pointe basse à y local -0.63 => y monde au repos = 1.84 - 0.63 = 1.21 m
    const blade = rbox(0.088, 0.2, 0.012, MAT.inox, plongeur, bx, -0.53, 0, 0.005, `Lame_Inox_${i + 1}`);
    blade.castShadow = true;
  }

  // Petit pupitre de commande posé sur le pied avant gauche du portique (écran + boutons)
  const ctrl = group('Pupitre_Commande_Portique', root);
  rbox(0.2, 0.26, 0.09, MAT.inoxClair, ctrl, -GX, 1.25, ZN + 0.075, 0.012, 'Boitier_Boutons');
  box(0.11, 0.08, 0.006, MAT.ecran, ctrl, -GX, 1.31, ZN + 0.123);
  cyl(0.018, 0.015, MAT.rouge, ctrl, -GX - 0.045, 1.2, ZN + 0.127, 'z', 24);
  cyl(0.013, 0.015, MAT.vert, ctrl, GX - GX - GX + 0.045 + (-GX * 0), 1.2, ZN + 0.127, 'z', 24); // x = -GX + 0.045
  return root;
}

// Fix bouton vert position propre (corrigé directement après création)
const origBuildLigne = buildLigneTrempage;
buildLigneTrempage = function () {
  const r = origBuildLigne();
  r.traverse((o) => {
    if (o.isMesh && o.material === MAT.vert) {
      const wp = new THREE.Vector3();
      o.getWorldPosition(wp);
      // repositionner uniquement le bouton vert du pupitre (celui proche de y=1.2)
      if (Math.abs(wp.y - 1.2) < 0.03) {
        o.position.x = -0.78 + 0.045;
      }
    }
  });
  return r;
};

// ---------------------------------------------------------------------------
// 2. CONVOYEUR À BANDE MODULAIRE INOX 304 (3,6 m, réglettes latérales, variateur)
// ---------------------------------------------------------------------------
function buildConvoyeurModulaire() {
  const root = group('ConvoyeurModulaire3SI');
  const L = 3.6, BELT_Y = 0.88;
  box(L - 0.14, 0.034, 0.52, MAT.bande, root, 0, BELT_Y - 0.017, 0, 'Bande_Modulaire_Noire');
  box(L - 0.14, 0.022, 0.52, MAT.bande, root, 0, BELT_Y - 0.13, 0, 'Brin_Retour');
  for (const dx of [-L / 2 + 0.07, L / 2 - 0.07]) {
    cyl(0.066, 0.53, MAT.inoxClair, root, dx, BELT_Y - 0.073, 0, 'z', 40).name = 'Tambour_Convoyeur';
    cyl(0.02, 0.68, MAT.chrome, root, dx, BELT_Y - 0.073, 0, 'z', 20);
  }
  for (const sz of [-1, 1]) {
    const zc = sz * 0.292;
    box(L + 0.12, 0.14, 0.014, MAT.inox, root, 0, BELT_Y - 0.04, zc, 'Profil_Lateral_304');
    box(L + 0.12, 0.014, 0.04, MAT.inoxClair, root, 0, BELT_Y + 0.032, zc - sz * 0.013);
    // réglettes de guidage inox au-dessus de la bande sur supports réglables
    rbox(L - 0.3, 0.032, 0.012, MAT.inoxClair, root, 0, BELT_Y + 0.062, sz * 0.22, 0.003, 'Reglette_Guidage');
    for (let i = 0; i < 7; i++) {
      const px = -L / 2 + 0.3 + i * ((L - 0.6) / 6);
      // potence verticale + bride de réglage
      cyl(0.011, 0.19, MAT.inoxClair, root, px, BELT_Y + 0.055, zc + sz * 0.025, 'y', 16);
      rbox(0.03, 0.025, 0.09, MAT.inox, root, px, BELT_Y + 0.062, sz * 0.255, 0.004);
      rbox(0.055, 0.07, 0.02, MAT.inoxClair, root, px, BELT_Y - 0.04, zc + sz * 0.016, 0.003);
    }
    // longeron bas de châssis
    squareTube(L - 0.1, 0.045, 0.003, MAT.inox, root, 0, BELT_Y - 0.13, sz * 0.27, 'x');
  }
  const legXs = [-1.55, -0.78, 0, 0.78, 1.55];
  for (const lx of legXs) {
    squareTube(0.58, 0.045, 0.003, MAT.inox, root, lx, BELT_Y - 0.15, 0, 'z');
    for (const sz of [-1, 1]) {
      squareTube(0.69, 0.045, 0.003, MAT.inox, root, lx, 0.365, sz * 0.25, 'y');
      // vérins de pied réglables (filetage chromé + semelle inox)
      cyl(0.012, 0.05, MAT.chrome, root, lx, 0.04, sz * 0.25, 'y', 16);
      cyl(0.042, 0.016, MAT.inoxClair, root, lx, 0.008, sz * 0.25, 'y', 28, 0.034);
      cyl(0.032, 0.008, MAT.caoutchouc, root, lx, 0.004, sz * 0.25, 'y', 24);
    }
  }
  for (let k = 0; k < legXs.length - 1; k++) {
    for (const sz of [-1, 1]) {
      squareTube(legXs[k + 1] - legXs[k], 0.03, 0.0025, MAT.inox, root, (legXs[k] + legXs[k + 1]) / 2, 0.2, sz * 0.25, 'x');
    }
  }
  // Motoréducteur sur le côté -Z côté +X
  const mot = group('Motoréducteur_a_Couple', root);
  rbox(0.26, 0.22, 0.2, MAT.moteur, mot, L / 2 - 0.05, BELT_Y - 0.06, -0.42, 0.024);
  cyl(0.092, 0.28, MAT.moteur, mot, L / 2 - 0.05, BELT_Y - 0.06, -0.64, 'z', 36);
  cyl(0.096, 0.03, MAT.acierSombre, mot, L / 2 - 0.05, BELT_Y - 0.06, -0.79, 'z', 36);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = box(0.01, 0.19, 0.24, MAT.acierSombre, mot, L / 2 - 0.05, BELT_Y - 0.06, -0.64);
    fin.rotation.z = a;
  }
  // Armoire de variateur en inox montée sur pied avec voyants (sans texte)
  const cab = group('Armoire_Variateur', root);
  rbox(0.34, 0.46, 0.2, MAT.inoxClair, cab, -1.1, 1.32, -0.45, 0.015, 'Armoire_Electrique');
  squareTube(0.42, 0.04, 0.003, MAT.inox, cab, -1.1, 1.0, -0.45, 'y');
  box(0.2, 0.11, 0.006, MAT.ecran, cab, -1.1, 1.42, -0.348);
  cyl(0.022, 0.022, MAT.rouge, cab, -1.2, 1.25, -0.345, 'z', 24);
  cyl(0.015, 0.022, MAT.vert, cab, -1.09, 1.25, -0.345, 'z', 20);
  cyl(0.015, 0.022, MAT.inox, cab, -1.0, 1.25, -0.345, 'z', 20);
  pipeAlong([
    [-1.1, 1.09, -0.45],
    [-1.1, 0.78, -0.45],
    [L / 2 - 0.2, 0.55, -0.42],
    [L / 2 - 0.05, BELT_Y - 0.17, -0.45],
  ], 0.012, MAT.caoutchouc, cab, 'Cable_Gaine_Moteur');
  return root;
}

// ---------------------------------------------------------------------------
// 3. PLAQUE MULTI-MOULES 5 EMPREINTES OBLONGUES + MOULES DÉTAIL (inox embouti)
// ---------------------------------------------------------------------------
function buildPlaqueMoules() {
  const root = group('PlaqueMoules3SI');
  // Présentation posée sur un banc / piètement de démonstration inox à hauteur 0.85 m
  const tableY = 0.86;
  rbox(1.36, 0.03, 0.68, MAT.inox, root, 0, tableY - 0.015, 0, 0.02, 'Plateau_Table_Etude');
  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-0.26, 0.26]) {
      squareTube(tableY - 0.03, 0.035, 0.0025, MAT.inox, root, lx, (tableY - 0.03) / 2, lz, 'y');
      footplate(root, lx, 0, lz, 0.08);
    }
  }
  // Plaque inox de transfert avec rebords roulés
  rbox(0.94, 0.012, 0.28, MAT.inoxClair, root, 0, tableY + 0.006, 0, 0.03, 'Plaque_Transfert_5_Empreintes');
  // 5 moules oblongs emboutis alignés sur la plaque
  const moldGeo = makeMoldGeoChecked(0.135, 0.092, 0.072, 0.0045, 0.13, 0.012);
  const xs = [-0.32, -0.16, 0, 0.16, 0.32];
  for (let i = 0; i < 5; i++) {
    addMesh(moldGeo, MAT.inoxSatin, root, xs[i], tableY + 0.012, 0, `Moule_Empreinte_${i + 1}_Inox304`);
  }
  // Deux poignées tubulaires de préhension sur les extrémités de la plaque (axis X)
  for (const sx of [-1, 1]) {
    const hx = sx * 0.49;
    pipeAlong([
      [sx * 0.46, tableY + 0.01, -0.075],
      [hx + sx * 0.02, tableY + 0.055, -0.075],
      [hx + sx * 0.025, tableY + 0.06, 0],
      [hx + sx * 0.02, tableY + 0.055, 0.075],
      [sx * 0.46, tableY + 0.01, 0.075],
    ], 0.007, MAT.inoxClair, root, 'Poignee_Inox');
  }
  // Deux moules présentés sur l'avant du plateau : un droit et un retourné montrant le dos extérieur oblong
  addMesh(moldGeo, MAT.inoxSatin, root, 0.52, tableY, 0.235, 'Moule_Presentation_Face');
  const invGeo = moldGeo.clone().rotateX(Math.PI);
  invGeo.computeBoundingBox();
  addMesh(invGeo, MAT.inoxSatin, root, -0.52, tableY - invGeo.boundingBox.min.y, 0.235, 'Moule_Presentation_Inverse');
  return root;
}

// ---------------------------------------------------------------------------
// 4. BAC D'HUILE THERMOSTATÉ AVEC GROUPE DE FILTRATION ET POMPE INOX (station autonome)
// ---------------------------------------------------------------------------
function buildBacThermostate() {
  const root = group('StationBainHuile3SI');
  const Z_RIM = 0.92, Z_BOT = 0.42, H = Z_RIM - Z_BOT;
  const LX = 1.06, WZ = 0.62, T = 0.012;
  // Double enveloppe inox (habillage extérieur isolé) + cuvette intérieure
  const midY = (Z_BOT + Z_RIM) / 2;
  box(LX, H, T, MAT.inox, root, 0, midY, -WZ / 2 + T / 2, 'Paroi_Double_Enveloppe');
  box(LX, H, T, MAT.inox, root, 0, midY, WZ / 2 - T / 2, 'Paroi_Double_Enveloppe');
  box(T, H, WZ, MAT.inox, root, -LX / 2 + T / 2, midY, 0, 'Paroi_Double_Enveloppe');
  box(T, H, WZ, MAT.inox, root, LX / 2 - T / 2, midY, 0, 'Paroi_Double_Enveloppe');
  // bandeau de renfort ceinturant la cuve (inox poli)
  box(LX + 0.022, 0.045, WZ + 0.022, MAT.inoxClair, root, 0, Z_BOT + 0.06, 0, 'Bandeau_Ceinture_Inox').geometry = hollowBand(LX + 0.024, WZ + 0.024, 0.012, 0.045);
  // rebord supérieur plat large
  box(LX + 0.06, 0.012, 0.045, MAT.inoxClair, root, 0, Z_RIM + 0.006, -WZ / 2 - 0.012);
  box(LX + 0.06, 0.012, 0.045, MAT.inoxClair, root, 0, Z_RIM + 0.006, WZ / 2 + 0.012);
  box(0.045, 0.012, WZ, MAT.inoxClair, root, -LX / 2 - 0.018, Z_RIM + 0.006, 0);
  box(0.045, 0.012, WZ, MAT.inoxClair, root, LX / 2 + 0.018, Z_RIM + 0.006, 0);
  box(LX - 0.02, 0.01, WZ - 0.02, MAT.inoxSatin, root, 0, Z_BOT + 0.005, 0, 'Fond_Cuve');
  // 4 cloisons intérieures => 5 compartiments d'huile
  for (const dx of [-0.32, -0.16, 0.16, 0.32]) {
    // centrer les 5 cases de largeur 0.20 : cloisons à ±0.1 et ±0.3 ?
  }
  // 5 compartiments réguliers : centres X = -0.4, -0.2, 0, +0.2, +0.4 (pas 0.20 m)
  for (const dx of [-0.3, -0.1, 0.1, 0.3]) {
    box(0.008, H - 0.03, WZ - 2 * T, MAT.inoxClair, root, dx, Z_BOT + (H - 0.03) / 2, 0, 'Cloison_Inox_Comp');
  }
  box(LX - 2 * T - 0.002, 0.004, WZ - 2 * T - 0.002, MAT.huile, root, 0, Z_RIM - 0.055, 0, 'Bain_Huile_Ambree');
  // Piètement tubulaire carré inox réglable
  for (const px of [-LX / 2 + 0.06, LX / 2 - 0.06]) {
    for (const pz of [-WZ / 2 + 0.06, WZ / 2 - 0.06]) {
      squareTube(Z_BOT - 0.02, 0.045, 0.003, MAT.inox, root, px, (Z_BOT - 0.02) / 2, pz, 'y');
      cyl(0.012, 0.05, MAT.chrome, root, px, 0.035, pz, 'y', 16);
      cyl(0.045, 0.016, MAT.inoxClair, root, px, 0.01, pz, 'y', 28);
    }
    squareTube(WZ - 0.12, 0.03, 0.0025, MAT.inox, root, px, 0.14, 0, 'z');
  }
  // Flasques de résistances immergées sur la paroi -X avec brides boulonnées
  for (const pz of [-0.18, 0, 0.18]) {
    rbox(0.02, 0.09, 0.12, MAT.inoxClair, root, -LX / 2 - 0.012, 0.56, pz, 0.006, 'Bride_Resistance');
    for (const by of [0.525, 0.595]) {
      for (const bz of [pz - 0.042, pz + 0.042]) {
        cyl(0.005, 0.02, MAT.chrome, root, -LX / 2 - 0.025, by, bz, 'x', 6);
      }
    }
    // presse-étoupe et câble blindé remontant vers le coffret
    cyl(0.012, 0.035, MAT.acierSombre, root, -LX / 2 - 0.035, 0.56, pz, 'x', 16);
  }
  // Coffret de régulation numérique sur le côté avant (+Z) gauche
  rbox(0.28, 0.3, 0.13, MAT.inoxClair, root, -0.28, 1.13, WZ / 2 + 0.085, 0.014, 'Regulateur_Numerique');
  box(0.14, 0.075, 0.008, MAT.ecran, root, -0.28, 1.2, WZ / 2 + 0.153, 'Ecran_Temperature');
  // touche rotative de réglage
  cyl(0.026, 0.022, MAT.acierSombre, root, -0.35, 1.06, WZ / 2 + 0.16, 'z', 28);
  cyl(0.015, 0.018, MAT.vert, root, -0.27, 1.06, WZ / 2 + 0.155, 'z', 20);
  cyl(0.015, 0.018, MAT.inox, root, -0.2, 1.06, WZ / 2 + 0.155, 'z', 20);
  // Pied de support inox du coffret (du sol jusqu'à la base du boîtier, posé sur platine)
  squareTube(0.99, 0.035, 0.0025, MAT.inox, root, -0.28, 0.495, WZ / 2 + 0.06, 'y', 'Pied_Support_Regulateur');
  footplate(root, -0.28, 0, WZ / 2 + 0.06, 0.11);
  box(0.03, 0.03, 0.1, MAT.inox, root, -0.28, 0.91, WZ / 2 + 0.05, 'Console_Fixation_Coffret');

  // Groupe pompe & filtration en circuit fermé sur châssis inox latéral (+X)
  const skid = group('Groupe_Filtration_Pompe', root);
  rbox(0.58, 0.03, 0.62, MAT.inox, skid, LX / 2 + 0.31, 0.2, 0, 0.008, 'Chassis_Pompe_Filtration');
  for (const sx of [-0.25, 0.25]) {
    for (const sz of [-0.25, 0.25]) {
      squareTube(0.19, 0.03, 0.002, MAT.inox, skid, LX / 2 + 0.31 + sx, 0.095, sz, 'y');
      footplate(skid, LX / 2 + 0.31 + sx, 0, sz, 0.08);
    }
  }
  // Cartouche de filtration inox verticale (corps cylindrique brossé + couvercle à collerette boulonnée)
  const fx = LX / 2 + 0.18, fz = -0.14;
  cyl(0.075, 0.42, MAT.inox, skid, fx, 0.445, fz, 'y', 40).name = 'Corps_Filtre_Inox';
  cyl(0.094, 0.024, MAT.inoxClair, skid, fx, 0.665, fz, 'y', 40);
  cyl(0.085, 0.026, MAT.inoxClair, skid, fx, 0.688, fz, 'y', 40, 0.06);
  cyl(0.024, 0.05, MAT.inoxClair, skid, fx, 0.725, fz, 'y', 24);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(0.005, 0.045, MAT.chrome, skid, fx + Math.cos(a) * 0.085, 0.672, fz + Math.sin(a) * 0.085, 'y', 6);
  }
  // Pompe centrifuge + moteur électrique inox à côté du filtre
  const px = LX / 2 + 0.38, pz = 0.12;
  rbox(0.22, 0.025, 0.24, MAT.acierSombre, skid, px, 0.227, pz, 0.004, 'Socle_Pompe');
  cyl(0.072, 0.05, MAT.inoxClair, skid, px - 0.06, 0.33, pz, 'x', 36); // corps volute simplifié
  cyl(0.068, 0.22, MAT.moteur, skid, px + 0.07, 0.33, pz, 'x', 36).name = 'Moteur_Pompe';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const fin = box(0.19, 0.005, 0.018, MAT.moteur, skid, px + 0.07, 0.33 + Math.sin(a) * 0.069, pz + Math.cos(a) * 0.069);
    fin.rotation.x = -a;
  }
  // Tuyauterie inox de circulation (aspiration, refoulement, retour filtre -> cuve)
  pipeAlong([
    [LX / 2, Z_BOT + 0.06, 0.18],
    [LX / 2 + 0.14, Z_BOT + 0.06, 0.18],
    [px - 0.08, Z_BOT + 0.06, 0.14],
    [px - 0.08, 0.33, pz],
  ], 0.021, MAT.inoxClair, skid, 'Aspiration_Inox');
  pipeAlong([
    [fx, 0.63, fz + 0.07],
    [fx - 0.05, 0.63, fz + 0.16],
    [0.25, 1.03, -0.18],
    [0.25, Z_RIM - 0.01, -0.18],
  ], 0.019, MAT.inoxClair, root, 'Retour_Filtre_Cuve');
  pipeAlong([
    [px - 0.06, 0.4, pz],
    [fx + 0.07, 0.4, pz - 0.03],
    [fx + 0.06, 0.4, fz],
  ], 0.018, MAT.inoxClair, skid, 'Liaison_Pompe_Filtre');
  // Poignées de levage tubulaires sur les flancs
  for (const sx of [-1, 1]) {
    pipeAlong([
      [sx * (LX / 2), Z_RIM - 0.08, -0.11],
      [sx * (LX / 2 + 0.075), Z_RIM - 0.08, -0.11],
      [sx * (LX / 2 + 0.075), Z_RIM - 0.08, 0.11],
      [sx * (LX / 2), Z_RIM - 0.08, 0.11],
    ], 0.01, MAT.inoxClair, root, 'Poignee_Levage');
  }
  return root;
}

function hollowBand(w, d, wall, h) {
  // anneau rectangulaire simple par 4 plaques fusionnées géométriquement (on renvoie géométrie simple d'un panneau plat si besoin)
  // Ici utilisé uniquement pour la bande d'habillage : on retourne une géométrie de tube carré rectangulaire extrudé en Y
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-w / 2 + wall, -d / 2 + wall); hole.lineTo(-w / 2 + wall, d / 2 - wall);
  hole.lineTo(w / 2 - wall, d / 2 - wall); hole.lineTo(w / 2 - wall, -d / 2 + wall); hole.closePath();
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 1 });
  g.center();
  g.rotateX(-Math.PI / 2);
  return g;
}

// ---------------------------------------------------------------------------
// Export GLB binaire
// ---------------------------------------------------------------------------
async function exportGLB(sceneRoot, filename) {
  sceneRoot.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  const arrayBuffer = await exporter.parseAsync(sceneRoot, {
    binary: true,
    onlyVisible: true,
    trs: true,
  });
  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));
  let meshes = 0, tris = 0;
  sceneRoot.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const g = o.geometry;
      tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    }
  });
  console.log(`${filename.padEnd(34)} ${(arrayBuffer.byteLength / 1024).toFixed(0).padStart(6)} Ko | ${String(meshes).padStart(3)} meshes | ${Math.round(tris).toLocaleString('fr-FR')} tris`);
}

const models = [
  ['ligne-trempe-5-moules.glb', buildLigneTrempage],
  ['convoyeur-inox-modulaire.glb', buildConvoyeurModulaire],
  ['plaque-5-moules-oblongs.glb', buildPlaqueMoules],
  ['station-bac-huile-thermostate.glb', buildBacThermostate],
];

for (const [file, builder] of models) {
  const root = builder();
  // Vérifier que les modèles n'ont pas de NaN et que le sol min Y est raisonnable
  const bbox = new THREE.Box3().setFromObject(root);
  console.log(`${file} bbox min=(${bbox.min.x.toFixed(2)}, ${bbox.min.y.toFixed(2)}, ${bbox.min.z.toFixed(2)}) max=(${bbox.max.x.toFixed(2)}, ${bbox.max.y.toFixed(2)}, ${bbox.max.z.toFixed(2)})`);
  await exportGLB(root, file);
}
