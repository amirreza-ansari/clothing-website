import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function material(color: number, metalness = 0.7, roughness = 0.32) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material,
  left: number, height: number, depth: number) {
  const part = new THREE.Mesh(geometry, surface);
  part.position.set(left, height, depth);
  parent.add(part);
  return part;
}

function panel(width: number, height: number, depth: number, radius: number, bevel: number) {
  const halfWidth = width / 2 - bevel;
  const halfHeight = height / 2 - bevel;
  const outline = new THREE.Shape();
  outline.moveTo(-halfWidth + radius, -halfHeight);
  outline.lineTo(halfWidth - radius, -halfHeight);
  outline.absarc(halfWidth - radius, -halfHeight + radius, radius, -Math.PI / 2, 0);
  outline.lineTo(halfWidth, halfHeight - radius);
  outline.absarc(halfWidth - radius, halfHeight - radius, radius, 0, Math.PI / 2);
  outline.lineTo(-halfWidth + radius, halfHeight);
  outline.absarc(-halfWidth + radius, halfHeight - radius, radius, Math.PI / 2, Math.PI);
  outline.lineTo(-halfWidth, -halfHeight + radius);
  outline.absarc(-halfWidth + radius, -halfHeight + radius, radius, Math.PI, 1.5 * Math.PI);
  return new THREE.ExtrudeGeometry(outline, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 5,
  }).center();
}

function surfaceTexture(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const rows = [
  ["esc", "☼", "☼", "▣", "⌕", "◉", "☾", "◀◀", "▶", "▶▶", "◁", "−", "+", "◯"],
  ["~", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "۰", "−", "=", "⌫"],
  ["⇥", "ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج", "چ", "|"],
  ["⇪", "ش", "س", "ی", "ب", "ل", "ا", "ت", "ن", "م", "ک", "گ", "↵"],
  ["⇧", "ظ", "ط", "ز", "ر", "ذ", "د", "پ", "و", "،", "؟", "⇧"],
  ["fn", "⌃", "⌥", "⌘", "", "⌘", "⌥", "◀", "↕", "▶"],
];
const keyWidths = [
  [1.5, 1], [1, 1.5], [1.5, 1], [1.75, 1.75], [2.25, 2.25],
  [1, 1, 1, 1.3, 5.9, 1.3, 1, 1, 1, 1],
];

function keyboard(base: THREE.Group) {
  const width = 3.02;
  const depth = 1.12;
  const center = -0.396;
  mesh(base, panel(width + 0.04, depth + 0.04, 0.012, 0.04, 0.005),
    material(0x101624, 0.38), 0, 0.003, center).rotation.x = -Math.PI / 2;
  const keys = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.184, 0.032, 0.165, 2, 0.015), material(0x151821, 0.16, 0.58), rows.flat().length,
  );
  const transform = new THREE.Object3D();
  let index = 0;
  const legends = surfaceTexture(1510, 560, context => {
    context.font = "32px Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#dbeaff";
    rows.forEach((row, line) => {
      const widths = line === 5 ? keyWidths[line]
        : [keyWidths[line][0], ...Array(row.length - 2).fill(1), keyWidths[line][1]];
      const unit = width / widths.reduce((sum, size) => sum + size, 0);
      const back = line ? 0.245 + (line - 1) * 0.194 : 0.074;
      let offset = 0;
      row.forEach((letter, column) => {
        const size = unit * widths[column];
        const left = offset + size / 2;
        transform.position.set(left - width / 2, 0.024, back + center - depth / 2);
        transform.scale.set((size - 0.022) / 0.184, 1, line ? 1 : 0.72);
        transform.updateMatrix();
        keys.setMatrixAt(index++, transform.matrix);
        context.fillText(letter, left * 500, back * 500);
        offset += size;
      });
    });
  });
  base.add(keys);
  mesh(base, new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: legends, transparent: true, depthWrite: false }),
    0, 0.041, center).rotation.x = -Math.PI / 2;

  const grille = surfaceTexture(64, 640, context => {
    context.fillStyle = "#0a0e18";
    for (let row = 0; row < 57; row++) {
      for (let column = 0; column < 6; column++) {
        context.beginPath();
        context.arc(5 + column * 10.7, 6 + row * 11.2, 3.7, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
  const perforations = new THREE.MeshBasicMaterial({ map: grille, transparent: true });
  for (const side of [-1, 1]) {
    mesh(base, new THREE.PlaneGeometry(0.115, 1.08), perforations,
      side * 1.657, 0.002, center).rotation.x = -Math.PI / 2;
  }
}

export function createLaptop(wallpaper: THREE.Texture) {
  const base = new THREE.Group();
  const metal = material(0x757e90, 0.76, 0.38);
  const grain = surfaceTexture(256, 1024, context => {
    for (let row = 0; row < 1024; row++) {
      const brightness = 232 + Math.round(23 * Math.sin(row * 138.94));
      context.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;
      context.fillRect(0, row, 256, 1);
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  metal.map = grain;
  const edge = material(0xcbd8ed, 0.86, 0.23);
  const inset = material(0x151921, 0.44);
  const glass = material(0x090a0f, 0.22, 0.15);
  const deck = (width: number, depth: number, thickness: number, radius: number, bevel: number,
    surface: THREE.Material, height: number, center = 0) => {
    mesh(base, panel(width, depth, thickness, radius, bevel), surface, 0, height, center).rotation.x = -Math.PI / 2;
  };

  deck(3.56, 2.34, 0.055, 0.105, 0.025, inset, -0.105);
  deck(3.6, 2.38, 0.096, 0.105, 0.018, metal, -0.052);
  deck(3.59, 2.37, 0.009, 0.102, 0.004, edge, -0.007);
  deck(3.58, 2.36, 0.006, 0.10, 0.002, metal, -0.003);
  deck(1.39, 0.829, 0.007, 0.052, 0.003, inset, 0.001, 0.683);
  deck(1.372, 0.812, 0.007, 0.047, 0.003, material(0x626c80, 0.72, 0.46), 0.004, 0.683);
  mesh(base, new RoundedBoxGeometry(0.68, 0.031, 0.015, 2, 0.007), inset, 0, -0.018, 1.186);
  keyboard(base);

  for (const side of [-1, 1]) {
    mesh(base, new THREE.CylinderGeometry(0.051, 0.051, 0.46, 24),
      inset, side * 1.26, 0.029, -1.127).rotation.z = Math.PI / 2;
    for (const port of [-0.83, -0.59]) {
      mesh(base, panel(0.115, 0.045, 0.006, 0.02, 0.002),
        glass, side * 1.8, -0.051, port).rotation.y = Math.PI / 2;
      mesh(base, new THREE.BoxGeometry(0.006, 0.009, 0.079), metal, side * 1.802, -0.051, port);
    }
    mesh(base, new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20),
      glass, side * 1.8, -0.05, -0.38).rotation.z = Math.PI / 2;
  }

  const lid = new THREE.Group();
  lid.position.set(0, 0.051, -1.132);
  base.add(lid);
  mesh(lid, panel(3.6, 2.375, 0.055, 0.088, 0.013), metal, 0, 1.165, -0.03);
  mesh(lid, panel(3.591, 2.36, 0.011, 0.086, 0.005), edge, 0, 1.165, -0.004);
  mesh(lid, panel(3.569, 2.342, 0.014, 0.081, 0.005), glass, 0, 1.165, 0.003);
  wallpaper.colorSpace = THREE.SRGBColorSpace;
  wallpaper.anisotropy = 4;
  const screen = new THREE.MeshStandardMaterial({
    color: 0x060811, emissive: 0xffffff, emissiveMap: wallpaper, roughness: 0.19, metalness: 0.35,
  });
  mesh(lid, new THREE.PlaneGeometry(3.46, 2.1625), screen, 0, 1.191, 0.011);
  mesh(lid, new THREE.CircleGeometry(0.0175, 24), metal, 0, 2.302, 0.012);
  mesh(lid, new THREE.CircleGeometry(0.0135, 24), glass, 0, 2.302, 0.013);
  mesh(lid, new THREE.CircleGeometry(0.006, 12), material(0x214574), 0, 2.302, 0.014);
  return { base, lid, screen };
}
