import * as THREE from "three";
import { createLaptop } from "./laptop";
import { openingView } from "./view";

function reflections() {
  const strip = document.createElement("canvas");
  strip.width = 512;
  strip.height = 256;
  const context = strip.getContext("2d")!;
  context.fillStyle = "#141b2b";
  context.fillRect(0, 0, 512, 256);
  context.fillStyle = "#e3f1ff";
  context.fillRect(20, 55, 185, 40);
  context.fillRect(340, 77, 112, 19);
  context.fillRect(120, 144, 156, 4);
  context.fillStyle = "#2583ff";
  context.fillRect(260, 96, 68, 54);
  context.fillRect(418, 115, 94, 30);
  context.fillStyle = "#ffaf75";
  context.fillRect(46, 116, 6, 50);
  const texture = new THREE.CanvasTexture(strip);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStudio(context: WebGL2RenderingContext, image: HTMLImageElement, fixedCamera = false) {
  const renderer = new THREE.WebGLRenderer({ canvas: context.canvas, context, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.z = 9;
  camera.updateMatrixWorld();
  const wallpaper = new THREE.Texture(image);
  wallpaper.needsUpdate = true;
  const { base, lid, screen } = createLaptop(wallpaper);
  base.position.y = -0.8;
  const rig = new THREE.Group();
  rig.add(base);
  scene.add(rig);
  scene.environment = reflections();
  const ambient = new THREE.HemisphereLight(0xf6faff, 0x5571aa);
  scene.add(ambient);

  function spotlight(color: number, intensity: number, left: number, height: number, depth: number) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(left, height, depth);
    scene.add(light);
    return light;
  }
  const key = spotlight(0xe6f1ff, 2.65, -3, 5, 3);
  const fill = spotlight(0x8dbdff, 1.1, 4, 1, 4);
  const rim = spotlight(0x277dff, 3, 1, 0.6, -4);
  const sweep = new THREE.PointLight(0x197bff, 0, 3);
  scene.add(sweep);
  const bounds = new THREE.Box2();
  const point = new THREE.Vector3();
  const projected = new THREE.Vector2();
  const center = new THREE.Vector2();
  const radians = THREE.MathUtils.degToRad;

  function resize(width: number, height: number, pixelRatio: number) {
    renderer.setSize(Math.round(width * pixelRatio), Math.round(height * pixelRatio), false);
    camera.aspect = width / height;
    if (fixedCamera) {
      camera.zoom = 1.23;
      camera.updateProjectionMatrix();
    }
  }

  function render(view = openingView, horizontal = 0, vertical = 0) {
    lid.rotation.x = radians(90 - view.open);
    rig.rotation.set(radians(view.pitch + vertical * 3), radians(view.yaw + horizontal * 6), radians(view.roll), "ZXY");
    screen.emissiveIntensity = view.glow;
    scene.environmentRotation.y = radians(view.reflection);
    scene.environmentIntensity = 1.35 * view.light;
    ambient.intensity = 0.74 * view.light;
    key.intensity = 2.65 * view.light;
    fill.intensity = 1.1 * view.light;
    rim.intensity = view.rim;
    sweep.position.set(view.sweep, 0.15, 1.4);
    sweep.intensity = view.beam;
    if (!fixedCamera) frameModel(view.scale);
    renderer.render(scene, camera);
  }

  function frameModel(scale: number) {
    rig.updateMatrixWorld();
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    bounds.makeEmpty();
    for (const left of [-1.8, 1.8]) {
      for (const depth of [-1.19, 1.19]) {
        point.set(left, -0.12, depth).applyMatrix4(base.matrixWorld).project(camera);
        bounds.expandByPoint(projected.set(point.x, point.y));
      }
      point.set(left, 2.36, 0).applyMatrix4(lid.matrixWorld).project(camera);
      bounds.expandByPoint(projected.set(point.x, point.y));
    }
    bounds.getCenter(center);
    bounds.getSize(projected);
    camera.zoom = 2 * scale / Math.max(projected.x, projected.y);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = center.x * camera.zoom;
    camera.projectionMatrix.elements[9] = center.y * camera.zoom;
  }

  function dispose() {
    const materials = new Set<THREE.Material>();
    scene.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      if (part instanceof THREE.InstancedMesh) part.dispose();
      part.geometry.dispose();
      materials.add(part.material);
    });
    materials.forEach(surface => {
      if (surface instanceof THREE.MeshBasicMaterial || surface instanceof THREE.MeshStandardMaterial) surface.map?.dispose();
      surface.dispose();
    });
    wallpaper.dispose();
    scene.environment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { resize, render, dispose };
}
