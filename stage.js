import * as T from "three";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { worlds } from "./worlds.js";
import { island } from "./islands.js";

const $ = (s) => document.querySelector(s);
const stage = $("#stage");
const rendererCanvas = $("#model");
const camera = new T.PerspectiveCamera(32, 1, 0.1, 55);
const scene = new T.Scene();
const focus = new T.Vector3();
let revision = 0;
let controls, renderer, artifact, displayed, orb;
let region = 0,
  mode = "profile",
  baseDistance = 11,
  elapsed = 0,
  lastFrame = 0,
  frameId;
let paused = false,
  contextLost = false;
const colors = [
  ["#4c13cd", "#e2a2ff", "#a36cff"],
  ["#036c80", "#74ffe9", "#37c7b5"],
  ["#bc4e03", "#ffe984", "#f4a642"],
];

// A studio panorama keeps the bright reflections on the bevels as the camera moves.
function lighting() {
  const w = 512,
    h = 256;
  const pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const strip = (a, b, c, d) => Math.exp(-(((u - a) / b) ** 6 + ((v - c) / d) ** 6));
      const warm = strip(0.19, 0.055, 0.57, 0.27) * 4 + strip(0.8, 0.082, 0.69, 0.22) * 3;
      const cool =
        strip(0.42, 0.078, 0.62, 0.22) * 3.3 +
        strip(0.62, 0.016, 0.49, 0.33) * 4 +
        strip(0.9, 0.11, 0.23, 0.032) * 1.3;
      const ambient = 0.07 + 0.28 * v + 0.43 * Math.max(0, v - 0.65);
      pixels.set(
        [
          ambient + warm + cool * 0.56,
          ambient * 0.85 + warm * 0.82 + cool * 0.69,
          ambient * 1.3 + warm * 0.58 + cool,
          1,
        ],
        4 * (y * w + x),
      );
    }
  const tex = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  scene.environment = tex;
  scene.userData.panorama = tex;
  const main = new T.DirectionalLight(0xffebcf, 2.35);
  main.position.set(-4, 7, 5);
  main.castShadow = true;
  main.shadow.mapSize.set(1536, 1536);
  Object.assign(main.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 27 });
  main.shadow.normalBias = 0.014;
  main.shadow.bias = -0.00012;
  const edge = new T.DirectionalLight(0xc4abff, 2.65);
  edge.position.set(4, 2, -4);
  scene.add(main, edge, new T.HemisphereLight(0xfff9ff, 0x9d90df, 1.2));
}

function crystal() {
  return new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      base: { value: new T.Color() },
      fire: { value: new T.Color() },
      element: { value: 0 },
    },
    vertexShader: `
      varying vec3 point;
      varying vec3 normalV;
      varying vec3 view;
      void main(){
        point=normalize(position);
        normalV=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        view=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 point;
      varying vec3 normalV;
      varying vec3 view;
      uniform vec3 base;
      uniform vec3 fire;
      uniform float time;
      uniform int element;
      mat2 rot(float a) {return mat2(cos(a),-sin(a),sin(a),cos(a));}
      float hash(vec2 p){return fract(sin(dot(p,vec2(133.1,281.9)))*43758.5453);}
      float noise(vec2 p){
        vec2 f=fract(p); vec2 i=floor(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p){
        float f=0.;float w=.53;
        for(int i=0;i<5;i++){f+=w*noise(p);p=rot(.93)*p*2.09+vec2(.8,.02*time);w*=.54;}
        return f;
      }
      float glyph(vec2 p) {
        float r=length(p);
        if(element==2){
          vec2 q=abs(rot(.785)*p); float d=max(q.x,q.y);
          return min(abs(d-.319)-.041,min(d-.112,abs(d-.205)-.024));
        }
        float count=element==1?4.:3.;
        float a=atan(p.y,p.x)+.37;
        float seg=6.283185/count;
        a=mod(a+seg*.5,seg)-seg*.5;
        vec2 q=vec2(cos(a),sin(a))*r;
        float outer=length(q-vec2(.27,.015))-.204;
        float inner=length(q-vec2(.22,-.104))-.163;
        if(element==1)return max(abs(q.y+.025-.068*sin(q.x*8.))-.053,abs(q.x-.29)-.223);
        return min(max(outer,-inner),length(q-vec2(.302,.117))-.096);
      }
      void main(){
        vec3 n=normalize(normalV);
        float fresnel=1.-max(dot(n,normalize(view)),0.);
        vec2 p=point.xy;
        p.x*=sign(point.z);
        float r=length(p);
        vec2 q=rot(.17*time+2.4*r)*p;
        float flow=fbm(3.*q+fbm(4.*q+time*.066));
        float vein=abs(fbm(q*3.+flow*2.)-.515);
        vec3 col=base*(.32+flow*1.52)+fire*(.025+.28*pow(flow,4.));
        col+=fire*(.13*exp(-vein*32.)+.4*pow(fresnel,1.4));
        col*=1.-.65*smoothstep(.59,.94,r);
        col+=fire*(.27*exp(-abs(r-.88)*35.)+.83*pow(fresnel,3.));
        float sigil=min(glyph(rot(-.09*time)*p),length(p)-.062);
        col+=fire*.8*exp(-max(sigil,0.)*17.);
        col=mix(col,vec3(1.,.97,1.),1.-smoothstep(-.005,.007,sigil));
        vec2 reflection=(n.xy-vec2(-.37,.68))*vec2(1.,1.9);
        col+=vec3(.79,.75,1.)*exp(-24.*dot(reflection,reflection));
        col+=vec3(.34,.29,.49)*pow(max(dot(n,normalize(vec3(.82,-.4,.26))),0.),15.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
}
function tint() {
  const [dark, bright, gem] = colors[region];
  orb.uniforms.base.value.set(dark);
  orb.uniforms.fire.value.set(bright);
  orb.uniforms.element.value = region;
  artifact.traverse((obj) => {
    if (!obj.isMesh) return;
    const m = obj.material;
    if (["Gem", "Royal amethyst", "Silk", "Rose silk", "Midnight enamel", "Edge light"].includes(m.name)) {
      m.color.set(m.name === "Edge light" ? bright : gem);
      if (m.name === "Midnight enamel") m.color.multiplyScalar(0.067);
      if (m.name === "Royal amethyst" || m.name === "Silk") m.color.multiplyScalar(0.43);
      m.emissive.copy(m.color);
      m.emissiveIntensity = m.name === "Edge light" ? 1.5 : m.name === "Gem" ? 0.16 : 0.01;
    }
  });
}
function updateFallback() {
  const photo = $("#poster");
  photo.src = mode === "projects" ? "assets/preview-" + worlds[region].key + ".webp" : "assets/astral.webp";
  photo.alt = mode === "projects" ? worlds[region].title : "Pháp khí Thiên Tinh";
  stage.classList.toggle("ready", Boolean(displayed && renderer && !contextLost));
}
function distance() {
  const wide = camera.aspect;
  if (mode === "projects") return Math.max(15.2, 15.42 / wide);
  return Math.max(10.92, 9.48 / wide);
}
function render() {
  if (!contextLost && renderer && displayed) renderer.render(scene, camera);
}
export function resetCamera() {
  if (!controls) return;
  const isProject = mode === "projects";
  const angle = isProject
    ? [
        [-0.33, 0.31, 1],
        [0.41, 0.305, 1],
        [0.48, 0.34, 1],
      ][region]
    : [0.172, 0.055, 1];
  focus.set(0, isProject ? (region === 1 ? 1.47 : 1.29) : -0.395, 0);
  baseDistance = distance();
  controls.target.copy(focus);
  controls.minDistance = baseDistance * 0.54;
  controls.maxDistance = baseDistance * 1.45;
  camera.position
    .set(...angle)
    .normalize()
    .multiplyScalar(baseDistance)
    .add(focus);
  controls.update();
  render();
}
function size() {
  if (!renderer || !stage.clientHeight || !stage.clientWidth) return;
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  const newDistance = distance();
  camera.position
    .sub(focus)
    .multiplyScalar(newDistance / baseDistance)
    .add(focus);
  baseDistance = newDistance;
  controls.minDistance = baseDistance * 0.54;
  controls.maxDistance = baseDistance * 1.45;
  controls.update();
  render();
}
function move(azimuth, elevation = 0, multiplier = 1) {
  if (!controls) return;
  const s = new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
  s.theta += azimuth;
  s.phi += elevation;
  s.radius *= multiplier;
  camera.position.setFromSpherical(s).add(focus);
  controls.update();
  render();
}
export async function show(section, element) {
  const same = (mode === "projects") === (section === "projects") && region === element;
  mode = section;
  region = element;
  if (!renderer) {
    updateFallback();
    return;
  }
  if (same && displayed) return;
  const request = ++revision;
  if (displayed) scene.remove(displayed.root);
  displayed = null;
  stage.classList.remove("load-error");
  updateFallback();
  if (mode === "projects") {
    try {
      const model = await island(worlds[region].key);
      if (request !== revision) return;
      displayed = model;
    } catch (error) {
      if (request === revision) stage.classList.add("load-error");
      console.error("Could not load the island model", error);
      return;
    }
  } else {
    displayed = artifact ? { root: artifact } : null;
    if (artifact) tint();
  }
  updateFallback();
  if (!displayed) return;
  renderer.shadowMap.enabled = mode === "projects";
  scene.environment = mode === "projects" ? null : scene.userData.panorama;
  renderer.toneMappingExposure = mode === "projects" ? 1.1 : 0.94;
  scene.add(displayed.root);
  resetCamera();

  if (!paused)
    rendererCanvas.animate(
      [
        { opacity: 0.2, transform: "scale(.91)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 390, easing: "ease-out" },
    );
  resume();
}
function tick(t) {
  frameId = 0;
  if (!renderer || !displayed || document.hidden || contextLost) return;
  const dt = Math.min(0.06, (t - lastFrame) / 1000);
  lastFrame = t;
  if (!paused) elapsed += dt;
  if (displayed.root === artifact) {
    orb.uniforms.time.value = elapsed;
    artifact.position.y = 0.049 * Math.sin(elapsed * 1.44);
    artifact.rotation.y = Math.sin(elapsed * 0.56) * 0.23;
    const halo = artifact.getObjectByName("Ecliptic");
    halo.rotation.set(0.37, 0.22, 0.15 * elapsed);
    artifact.getObjectByName("Inner").rotation.z = -elapsed * 0.14;
    artifact.getObjectByName("Chains").rotation.z = 0.012 * Math.sin(elapsed * 1.6);
  } else {
    for (const update of displayed.animations) update(elapsed);
    displayed.root.position.y = 0.048 * Math.sin(elapsed * 1.25);
    displayed.root.rotation.y = 0.091 * Math.sin(elapsed * 0.39);
  }
  controls.update();
  render();
  if (!paused) frameId = requestAnimationFrame(tick);
}
function resume() {
  if (frameId) cancelAnimationFrame(frameId);
  lastFrame = performance.now();
  frameId = requestAnimationFrame(tick);
}
export function pause(value) {
  paused = value;
  if (controls) {
    controls.enableDamping = !value;
    resume();
  }
}
export function initialize() {
  try {
    renderer = new T.WebGLRenderer({
      canvas: rendererCanvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    stage.classList.add("fallback");
    rendererCanvas.tabIndex = -1;
    updateFallback();
    return;
  }
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  controls = new OrbitControls(camera, rendererCanvas);
  controls.enablePan = false;
  controls.rotateSpeed = 0.63;
  controls.enableDamping = !paused;
  controls.dampingFactor = 0.105;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = Math.PI - 0.34;
  controls.addEventListener("change", () => {
    if (paused) render();
  });
  rendererCanvas.addEventListener("dblclick", resetCamera);
  rendererCanvas.addEventListener("pointerdown", () => rendererCanvas.focus({ preventScroll: true }));
  rendererCanvas.addEventListener("keydown", (e) => {
    const actions = {
      ArrowRight: () => move(0.18),
      ArrowLeft: () => move(-0.18),
      ArrowUp: () => move(0, -0.15),
      ArrowDown: () => move(0, 0.15),
      Home: resetCamera,
      "+": () => move(0, 0, 0.85),
      "=": () => move(0, 0, 0.85),
      "-": () => move(0, 0, 1.17),
    };
    if (actions[e.key]) {
      e.preventDefault();
      actions[e.key]();
    }
  });
  rendererCanvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
    updateFallback();
  });
  rendererCanvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    updateFallback();
    resume();
  });
  lighting();
  camera.position.z = 11;
  size();
  new ResizeObserver(size).observe(stage);

  document.addEventListener("visibilitychange", resume);
  new GLTFLoader().load(
    "assets/astral.glb",
    (file) => {
      artifact = file.scene;
      orb = crystal();
      artifact.getObjectByName("Heart").material = orb;
      artifact.traverse((obj) => {
        if (obj.isMesh && obj.material !== orb) {
          obj.material.side = T.DoubleSide;
          obj.material.envMapIntensity = 0.89;
        }
      });
      if (mode !== "projects") show(mode, region);
    },
    undefined,
    () => {
      stage.classList.add("load-error");
      updateFallback();
    },
  );
}
