import * as T from "three";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./vendor/meshopt_decoder.mjs";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
function haloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "#fffffff0");
  grad.addColorStop(0.24, "#ffffff7a");
  grad.addColorStop(0.5, "#ffffff23");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}
const halo = haloTexture();
function lanterns(root, positions) {
  const glow = new T.SpriteMaterial({
    map: halo,
    color: 0xffaa47,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.76,
    depthWrite: false,
    toneMapped: false,
  });
  for (const [x, y, z, s] of positions) {
    const sprite = new T.Sprite(glow);
    sprite.position.set(x, y, z);
    sprite.scale.set(s, s, 1);
    root.add(sprite);
  }
  return (t) => (glow.opacity = 0.74 + 0.06 * Math.sin(2.6 * t) + 0.027 * Math.cos(t * 6.1));
}
function leaves(root, region) {
  const pink = region === "inazuma";
  const count = pink ? 74 : 36;
  const geo = new T.SphereGeometry(1, 6, 4);
  const mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ toneMapped: false }), count);
  const dummy = new T.Object3D();
  const seeds = Array.from({ length: count }, (_, i) => {
    const offset = i * 2.39996;
    const color = pink ? ["#ffaddc", "#ffdaee", "#f99bc0"] : ["#ffcb5a", "#ffe598", "#ff972f"];
    mesh.setColorAt(i, new T.Color(color[i % 3]));
    return {
      offset,
      x: Math.sin(offset) * 2.41,
      z: Math.cos(i * 1.145) * 1.91,
      fall: 0.08 + (i % 7) * 0.008,
    };
  });
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  root.add(mesh);
  return (t) => {
    seeds.forEach(({ offset, x, z, fall }, i) => {
      const k = (t * fall + i / count) % 1;
      const a = t * 1.36 + offset;
      const s = 0.048 * Math.min(1, k * 9, (1 - k) * 8);
      dummy.position.set(
        x + 0.34 * Math.sin(a) + (0.5 - k) * (pink ? 1.25 : -1.12),
        4.04 - 4.37 * k,
        z + 0.28 * Math.cos(a),
      );
      dummy.rotation.set(a, offset + t * 0.86, a * 1.89);
      dummy.scale.set(s * 0.61, s * 0.13, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
async function loadIsland(key) {
  const { scene: root } = await loader.loadAsync("assets/" + key + ".glb");
  const animations = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const lamps = obj.material.name.startsWith("Lamps");
    obj.castShadow = !lamps;
    obj.receiveShadow = !lamps;
    if (lamps) {
      obj.material.emissive.set(0xff7618);
      obj.material.emissiveIntensity = 1.27;
    }
  });
  if (key === "mondstadt") {
    const rotor = root.getObjectByName("WindRotor");
    animations.push((t) => {
      rotor.rotation.z = -t * 0.26;
    });
    animations.push(lanterns(root, [[0.425, 0.914, 0.85, 0.78]]));
  } else {
    animations.push(leaves(root, key));
    animations.push(
      lanterns(
        root,
        key === "inazuma"
          ? [
              [-1.68, 1.14, 1.31, 0.99],
              [0.72, 0.96, 1.31, 0.87],
              [-2.31, 2.7, 0.39, 1.14],
              [1.35, 2.7, 0.39, 1.14],
            ]
          : [
              [1.5, 1.92, 1.23, 1.15],
              [-1.033, 1.92, 1.23, 1.15],
              [-0.84, 0.636, 1.757, 0.68],
              [1.31, 0.636, 1.757, 0.68],
            ],
      ),
    );
  }
  for (const animate of animations) animate(0);
  return { root, animations };
}
export function island(key) {
  if (!cache.has(key)) {
    cache.set(
      key,
      loadIsland(key).catch((error) => {
        cache.delete(key);
        throw error;
      }),
    );
  }
  return cache.get(key);
}
