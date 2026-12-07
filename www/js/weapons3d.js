// Simple toy-style 3D models for each weapon, held in the bottom-right of the screen.
// Returns { group, muzzle } where muzzle is where shots come out (in the group's space).
import * as THREE from 'three';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
function part(group, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); group.add(m); return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const H = Math.PI / 2;

export function buildWeaponModel(id) {
  const g = new THREE.Group();
  let muzzle = new THREE.Vector3(0, 0.02, -0.64);
  if (id === 'pistol') {
    const body = lam(0x3b82f6), dark = lam(0x1f2937), orange = lam(0xff8c1a);
    part(g, box(0.14, 0.16, 0.5), body);
    part(g, cyl(0.045, 0.05, 0.36), dark, 0, 0.02, -0.38, H);
    part(g, cyl(0.06, 0.06, 0.06), orange, 0, 0.02, -0.57, H);
    part(g, box(0.1, 0.22, 0.12), dark, 0, -0.15, 0.12, -0.25);
    part(g, box(0.04, 0.05, 0.08), orange, 0, 0.105, -0.15);
    part(g, cyl(0.06, 0.06, 0.22), orange, 0, 0.12, 0.08, H);
  } else if (id === 'bubble') {
    const pink = lam(0xf472b6), white = lam(0xffffff), dark = lam(0x6b21a8);
    part(g, box(0.16, 0.18, 0.44), pink);
    part(g, cyl(0.08, 0.05, 0.3), white, 0, 0.02, -0.34, H);
    part(g, new THREE.TorusGeometry(0.09, 0.025, 8, 16), dark, 0, 0.02, -0.5);
    part(g, new THREE.SphereGeometry(0.12, 14, 10), lam(0x7dd3fc, { transparent: true, opacity: 0.55 }), 0, 0.2, 0.02);
    part(g, box(0.1, 0.22, 0.12), dark, 0, -0.16, 0.1, -0.25);
    part(g, new THREE.SphereGeometry(0.07, 12, 8), lam(0xbae6fd, { transparent: true, opacity: 0.5 }), 0, 0.02, -0.62);
    muzzle = new THREE.Vector3(0, 0.02, -0.55);
  } else if (id === 'bow') {
    const wood = lam(0x8b5a2b), str = basic(0xf5f5f5), tip = lam(0x9ca3af), feather = lam(0xef4444);
    const arc = part(g, new THREE.TorusGeometry(0.42, 0.025, 6, 20, Math.PI * 0.9), wood, 0.05, 0, -0.2, 0, H, H + Math.PI * 0.05);
    arc.rotation.set(0, H, Math.PI * 0.55);
    part(g, cyl(0.004, 0.004, 0.8, 4), str, -0.02, 0, 0.0);
    part(g, cyl(0.012, 0.012, 0.75, 5), wood, 0, 0, -0.28, H);
    part(g, new THREE.ConeGeometry(0.03, 0.08, 6), tip, 0, 0, -0.68, -H);
    part(g, box(0.005, 0.05, 0.1), feather, 0, 0, 0.06);
    part(g, box(0.06, 0.12, 0.06), lam(0x4a2c14), 0.05, 0, -0.2);
    muzzle = new THREE.Vector3(0, 0, -0.7);
  } else if (id === 'smg') {
    const dark = lam(0x374151), black = lam(0x111827), orange = lam(0xf59e0b);
    part(g, box(0.13, 0.15, 0.62), dark);
    part(g, cyl(0.03, 0.03, 0.26), black, 0, 0.02, -0.43, H);
    part(g, box(0.07, 0.26, 0.09), black, 0, -0.18, -0.1, 0.15);
    part(g, box(0.09, 0.2, 0.1), black, 0, -0.14, 0.17, -0.3);
    part(g, box(0.135, 0.03, 0.5), orange, 0, 0.06, 0);
    part(g, box(0.09, 0.09, 0.22), black, 0, 0.02, 0.38);
    muzzle = new THREE.Vector3(0, 0.02, -0.58);
  } else if (id === 'laser') {
    const white = lam(0xf1f5f9), cyan = basic(0x22d3ee), dark = lam(0x1e293b);
    part(g, box(0.15, 0.15, 0.48), white);
    part(g, cyl(0.06, 0.035, 0.32), white, 0, 0.02, -0.38, H);
    for (let i = 0; i < 3; i++) part(g, new THREE.TorusGeometry(0.062, 0.012, 6, 16), cyan, 0, 0.02, -0.28 - i * 0.09);
    part(g, new THREE.SphereGeometry(0.035, 10, 8), cyan, 0, 0.02, -0.56);
    part(g, box(0.1, 0.22, 0.12), dark, 0, -0.16, 0.1, -0.25);
    part(g, box(0.155, 0.03, 0.3), cyan, 0, 0.06, 0.02);
    muzzle = new THREE.Vector3(0, 0.02, -0.58);
  } else if (id === 'sniper') {
    const green = lam(0x3f6212), black = lam(0x111827), brown = lam(0x78350f);
    part(g, box(0.12, 0.14, 0.7), green);
    part(g, cyl(0.025, 0.03, 0.55), black, 0, 0.02, -0.6, H);
    part(g, cyl(0.045, 0.045, 0.3), black, 0, 0.13, -0.05, H);
    part(g, new THREE.CircleGeometry(0.04, 12), basic(0x60a5fa), 0, 0.13, 0.105);
    part(g, box(0.1, 0.12, 0.24), brown, 0, -0.04, 0.42);
    part(g, box(0.08, 0.18, 0.1), black, 0, -0.14, 0.12, -0.3);
    muzzle = new THREE.Vector3(0, 0.02, -0.9);
  } else if (id === 'bomb') {
    const black = lam(0x1f2937), fuse = lam(0xd6c7a1);
    part(g, new THREE.SphereGeometry(0.16, 16, 12), black, 0, 0.05, -0.2);
    part(g, cyl(0.05, 0.05, 0.06), lam(0x6b7280), 0, 0.22, -0.2);
    part(g, cyl(0.01, 0.01, 0.12, 5), fuse, 0.02, 0.3, -0.2, 0, 0, -0.4);
    const spark = part(g, new THREE.SphereGeometry(0.03, 6, 5), basic(0xffd23f), 0.05, 0.36, -0.2);
    spark.userData.spark = true;
    part(g, new THREE.SphereGeometry(0.1, 10, 8), lam(0xc68642), 0.02, -0.1, -0.12); // hand
    muzzle = new THREE.Vector3(0, 0.1, -0.3);
  }
  return { group: g, muzzle };
}

// Things that fly through the air: bubble, arrow, bomb
export function buildProjectile(id) {
  if (id === 'bubble') return new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), lam(0x7dd3fc, { transparent: true, opacity: 0.55, emissive: 0x1e5a8a }));
  if (id === 'bow') {
    const g = new THREE.Group();
    part(g, cyl(0.025, 0.025, 1.0, 5), lam(0x8b5a2b), 0, 0, 0, H);
    part(g, new THREE.ConeGeometry(0.06, 0.16, 6), lam(0x9ca3af), 0, 0, -0.55, -H);
    part(g, box(0.01, 0.1, 0.18), lam(0xef4444), 0, 0, 0.45);
    return g;
  }
  const g = new THREE.Group();
  part(g, new THREE.SphereGeometry(0.28, 14, 10), lam(0x1f2937));
  part(g, new THREE.SphereGeometry(0.07, 6, 5), basic(0xffd23f), 0.1, 0.3, 0);
  return g;
}
