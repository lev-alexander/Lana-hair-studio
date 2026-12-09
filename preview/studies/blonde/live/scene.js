import * as T from "../../../vendor/three.min.js";
import { createFlowers } from "./flowers.js";
import { createButterflies } from "./butterflies.js";

const host = document.querySelector("#stage");
const status = document.querySelector("#status");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const renderer = new T.WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.setClearColor(0xffffff, 0);
host.append(renderer.domElement);
renderer.domElement.setAttribute(
  "aria-label",
  "Suspended blonde hair with pink flowers and floating butterflies",
);
const scene = new T.Scene();
scene.add(new T.HemisphereLight(0xffffff, 0x8d7965, 2.5));
for (const [x, y, z, power] of [
  [-3, 6, 5, 3],
  [3, 3, 2, 1.2],
]) {
  const light = new T.DirectionalLight(0xfff5e9, power);
  light.position.set(x, y, z);
  scene.add(light);
}
const camera = new T.OrthographicCamera(-1.6, 1.6, 2.5, -2.5, 0.1, 30);
camera.position.set(0, 2.45, 9);
camera.lookAt(0, 2.45, 0);
const rig = new T.Group();
scene.add(rig);
const black = new T.MeshStandardMaterial({ color: 0x242321, roughness: 0.78 });
const mannequin = new T.Group();
mannequin.position.set(0.22, 3.91, -0.12);
mannequin.rotation.z = -0.56;
const head = new T.Mesh(new T.SphereGeometry(1, 48, 32), black);
head.scale.set(0.47, 0.62, 0.37);
head.position.y = -0.25;
mannequin.add(head);
const neck = new T.Mesh(new T.CylinderGeometry(0.19, 0.26, 0.45, 32), black);
neck.position.y = 0.29;
mannequin.add(neck);
const base = new T.Mesh(new T.BoxGeometry(0.68, 0.12, 0.55), black);
base.position.y = 0.54;
mannequin.add(base);
rig.add(mannequin);
mannequin.updateMatrixWorld();
const attachment = mannequin.localToWorld(new T.Vector3(0, 0.61, 0));
const cord = new T.Line(
  new T.BufferGeometry().setFromPoints([
    attachment,
    new T.Vector3(attachment.x, 10, attachment.z),
  ]),
  new T.LineBasicMaterial({ color: 0x39342d }),
);
rig.add(cord);

let seed = 1907;
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const count = 7800,
  nodes = 45;
const rest = new Float32Array(count * nodes * 3),
  positions = new Float32Array(rest.length),
  colours = new Float32Array(rest.length);
const indices = new Uint32Array(count * (nodes - 1) * 2);

const palette = [
  0xba8d54, 0xc59a61, 0xcfa66f, 0xd8b17a, 0xe1bf8d, 0xe7c89a,
].map((c) => new T.Color(c));
// Roots cover the whole cap. Each fibre first follows its surface, then hangs under gravity.
for (let i = 0; i < count; i++) {
  const azimuth = random() * Math.PI * 2;
  const polar = Math.acos(1 - random() * 1.5);
  const rootX = 0.48 * Math.sin(polar) * Math.cos(azimuth) - 0.06;
  const rootY = 3.68 + 0.51 * Math.cos(polar);
  const rootZ = 0.34 * Math.sin(polar) * Math.sin(azimuth);
  const side = Math.cos(azimuth);
  const bottom =
    0.06 + 0.36 * Math.pow(Math.abs(rootX) / 0.56, 1.7) + random() * 0.55;
  const length = rootY - bottom + (i % 9 === 0 ? 0.2 : 0);
  const phase = rootX * 7 + rootZ * 3 + random() * 1.5;

  const shade = palette[Math.floor(random() * palette.length)];
  for (let j = 0; j < nodes; j++) {
    const t = j / (nodes - 1),
      descend = t * length;
    const shoulder = 1 - Math.exp(-t * 14);
    const wave =
      (0.02 + 0.026 * t) * Math.sin(t * 18 + phase) +
      0.009 * Math.sin(t * 39 + phase);
    const taper = 1 - 0.25 * Math.pow(t, 5);
    const x =
      (rootX +
        side * 0.17 * shoulder +
        wave * shoulder +
        0.018 * Math.sin(t * 5 + phase) * t) *
      taper;
    const y = rootY - descend;
    const z =
      rootZ +
      Math.sin(azimuth) * 0.1 * shoulder +
      0.025 * Math.sin(t * 16 + phase) * shoulder;
    const k = (i * nodes + j) * 3;
    rest.set([x, y, z], k);
    const light = 0.87 + 0.13 * Math.sin(azimuth + 1.2) ** 2;
    colours.set([shade.r * light, shade.g * light, shade.b * light], k);
    if (j < nodes - 1) {
      const e = (i * (nodes - 1) + j) * 2;
      indices[e] = i * nodes + j;
      indices[e + 1] = i * nodes + j + 1;
    }
  }
}
positions.set(rest);
const geometry = new T.BufferGeometry();
const attribute = new T.BufferAttribute(positions, 3).setUsage(
  T.DynamicDrawUsage,
);
geometry.setAttribute("position", attribute);
geometry.setAttribute("color", new T.BufferAttribute(colours, 3));
geometry.setIndex(new T.BufferAttribute(indices, 1));
const hair = new T.LineSegments(
  geometry,
  new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
  }),
);
hair.frustumCulled = false;
rig.add(hair);
const flowers = createFlowers(T);
for (const flower of flowers) rig.add(flower.object);
const butterflies = createButterflies(T, scene);
const guides = Array.from({ length: 48 }, () => ({ x: 0, v: 0, target: 0 }));
const pointer = new T.Vector2(10, 10),
  ray = new T.Raycaster(),
  point = new T.Vector3();
const plane = new T.Plane(new T.Vector3(0, 0, 1), -0.35);
let active = false,
  last = 0,
  impulse = 0,
  rotation = 0,
  targetRotation = 0;
function move(event) {
  const r = host.getBoundingClientRect();
  pointer.set(
    ((event.clientX - r.left) / r.width) * 2 - 1,
    1 - ((event.clientY - r.top) / r.height) * 2,
  );
  ray.setFromCamera(pointer, camera);
  active = !!ray.ray.intersectPlane(plane, point);
}
renderer.domElement.addEventListener("pointermove", move);
renderer.domElement.addEventListener("pointerdown", move);
for (const name of ["pointerleave", "pointerup", "pointercancel"])
  renderer.domElement.addEventListener(name, () => {
    active = false;
  });
document.querySelector("#sway").addEventListener("click", () => {
  impulse = 0.12;
});
document.querySelector("#turn").addEventListener("click", () => {
  targetRotation = targetRotation === 0 ? 0.38 : 0;
});
function resize() {
  const w = host.clientWidth,
    h = host.clientHeight;
  const half = 2.48;
  camera.left = (-half * w) / h;
  camera.right = (half * w) / h;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(resize).observe(host);
resize();
function draw(time) {
  const dt = Math.min((time - last) / 1000, 0.04);
  last = time;
  const quiet = reduced.matches;
  rotation = quiet
    ? targetRotation
    : rotation + (targetRotation - rotation) * (1 - Math.exp(-dt * 5));
  rig.rotation.y = rotation;
  impulse *= Math.exp(-dt * 3);
  for (let n = 0; n < guides.length; n++) {
    const g = guides[n],
      x = (n / (guides.length - 1) - 0.5) * 1.4;
    g.target =
      !quiet && active
        ? 0.1 *
          Math.exp(-((x - point.x) ** 2) / 0.11) *
          Math.tanh((x - point.x) * 9)
        : 0;
    const target = g.target + (quiet ? 0 : impulse);
    const omega = 7 + (n % 5),
      offset = g.x - target,
      slope = g.v + omega * offset,
      decay = Math.exp(-omega * dt);
    g.x = target + (offset + slope * dt) * decay;
    g.v = (g.v - omega * slope * dt) * decay;
  }
  for (let i = 0; i < count; i++) {
    const guide =
      guides[
        Math.min(
          47,
          Math.max(0, Math.floor(((rest[i * nodes * 3] + 0.7) / 1.4) * 48)),
        )
      ];
    for (let j = 0; j < nodes; j++) {
      const k = (i * nodes + j) * 3,
        t = j / (nodes - 1),
        weight = t * t * (3 - 2 * t);
      positions[k] = rest[k] + guide.x * weight;
      positions[k + 1] = rest[k + 1];
      positions[k + 2] = rest[k + 2] + guide.x * 0.23 * weight;
    }
  }
  for (const { object, anchor } of flowers) {
    const g =
      guides[
        Math.min(47, Math.max(0, Math.floor(((anchor.x + 0.7) / 1.4) * 48)))
      ];
    const weight = Math.max(0, (4.1 - anchor.y) / 3.4);
    object.position.x = anchor.x + g.x * weight;
    object.rotation.z = g.x * 0.2;
  }
  attribute.needsUpdate = true;
  butterflies(time / 1000, quiet);
  renderer.render(scene, camera);
  requestAnimationFrame(draw);
}
status.textContent = reduced.matches
  ? "Motion reduced"
  : "Move gently through the hair";
host.classList.add("is-ready");
requestAnimationFrame(draw);
