import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { STLLoader } from "./vendor/STLLoader.js";

// The six color parts, as tools/build_print.py's PARTS names them, with its preview colors. Together they fill
// the one-color STL exactly, so the one-color view is the same parts in the one-color preview's gray.
const PARTS = [
  ["01-site-base", "green", [0.47, 0.62, 0.36], "the plinth and the lawns"],
  ["02-brick", "brick red", [0.69, 0.29, 0.22], "the walls"],
  ["03-white-trim", "white", [0.97, 0.96, 0.93], "columns, cornices, stair, sidewalks"],
  ["04-copper-roofs", "verdigris green", [0.50, 0.73, 0.66], "the copper roofs"],
  ["05-slate-glass-asphalt", "dark gray", [0.34, 0.35, 0.37], "slate, glass, the drives"],
  ["06-trees", "green", [0.29, 0.45, 0.25], "the seven trees"],
];
const GRAY = [0.98, 0.97, 0.94];
// tools/build_print.py's BEDS: (name, x, y, z) in mm.
const BEDS = [
  ["Bambu Lab A1 mini / Prusa MINI+", 180, 180, 180],
  ["Ender-3 class", 220, 220, 250],
  ["Prusa MK3S+ / MK4 (Terrapin Works)", 250, 210, 210],
  ["Bambu Lab A1 / P1S / P1P / X1", 256, 256, 256],
  ["Prusa XL", 360, 360, 360],
];
const SCALES = ["1:300", "1:350", "1:500", "1:600"];

// On a phone or tablet the controls start folded under their button, which opens and closes them; Escape closes
// them too. Wired before the 3D view is made, so the button works where the view can't be.
const panel = document.getElementById("panel");
const panelToggle = document.getElementById("paneltoggle");
const openPanel = (open) => { panel.classList.toggle("open", open); panelToggle.setAttribute("aria-expanded", open); };
panelToggle.onclick = () => openPanel(!panel.classList.contains("open"));
addEventListener("keydown", (e) => { // on the window: Safari doesn't focus a button that is clicked
  if (e.key !== "Escape" || !panel.classList.contains("open") || getComputedStyle(panelToggle).display === "none") return;
  openPanel(false);
  panelToggle.focus();
});

// ?scale=1:500 views another scale once tools/build_print.py --scale 1:500 has written it.
const asked = new URLSearchParams(location.search).get("scale") || "1:350";
const scale = SCALES.includes(asked) ? asked : "1:350";
const exportsDir = document.querySelector('meta[name="exports"]')?.content || "../exports/";
const stem = `${exportsDir}miller-admin-1to${scale.slice(2)}`;
document.getElementById("scaleline").textContent = `The print at ${scale}`;

const status = document.getElementById("status");
const say = (text, error = false) => { status.textContent = text; status.classList.toggle("error", error); };

// Say what went wrong on the page, where it can be seen, rather than only in the console.
let stopped = false; // set once a message says why the model can't be shown
addEventListener("error", (e) => { if (!stopped) say(`Something went wrong: ${e.message}`, true); });
addEventListener("unhandledrejection", (e) => say(`Something went wrong: ${e.reason?.message || e.reason}`, true));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (error) {
  say("This browser can't draw 3D here: WebGL is turned off or not available. Try another browser, or turn on hardware acceleration in this one.", true);
  stopped = true;
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.getElementById("view").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const dark = matchMedia("(prefers-color-scheme: dark)");
const paintBackground = () => { scene.background = new THREE.Color(dark.matches ? 0x1b1c1f : 0xeceae4); };
paintBackground();
dark.addEventListener("change", paintBackground);

// The STLs are Z up, in millimeters, flat on the bed.
const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// For the keyboard and screen readers: Tab reaches the view, the arrow keys pan it, Shift and the arrow keys
// turn it, and + and - zoom.
const canvas = renderer.domElement;
canvas.tabIndex = 0;
canvas.setAttribute("role", "application");
canvas.setAttribute("aria-label", "3D view of the print. Arrow keys pan it, Shift and the arrow keys turn it, plus and minus zoom.");
canvas.addEventListener("keydown", (e) => {
  // Ctrl, Cmd and Alt with a key are the browser's own (Back, zoom), and OrbitControls would take them.
  if (e.ctrlKey || e.metaKey || e.altKey) return e.stopImmediatePropagation();
  const step = { "+": 0.85, "=": 0.85, "-": 1 / 0.85, "_": 1 / 0.85 }[e.key];
  if (!step) return;
  e.preventDefault();
  camera.position.sub(controls.target).multiplyScalar(step).add(controls.target);
  controls.update();
});
controls.listenToKeyEvents(canvas); // after the listener above, which keeps the browser's keys from it

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-300, -450, 600); // from the southwest and high, as the previews are lit
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.6);
fill.position.set(400, 300, 250);
scene.add(fill);

// How far off a sphere of radius 1 fills the narrower of the two fields of view, so an upright phone shows it all too.
function fit() {
  const half = THREE.MathUtils.degToRad(camera.fov / 2);
  return 1 / Math.sin(Math.min(half, Math.atan(Math.tan(half) * camera.aspect)));
}
function resize() {
  const w = innerWidth, h = innerHeight, was = fit();
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  // A phone turned on its side keeps the model as big against the screen's short side, however it has been turned.
  camera.position.sub(controls.target).multiplyScalar(fit() / was).add(controls.target);
}
addEventListener("resize", resize);
resize();

const model = new THREE.Group();
scene.add(model);
const meshes = new Map();
const box = new THREE.Box3();

function volumeMm3(geometry) {
  // Signed volume of a closed triangle soup: each triangle with the origin makes a tetrahedron.
  const p = geometry.attributes.position.array;
  let v = 0;
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(i, i + 9);
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return v / 6;
}

function paint() {
  const one = document.getElementById("onecolor").checked;
  for (const [name, , rgb] of PARTS) {
    const mesh = meshes.get(name);
    if (mesh) mesh.material.color.setRGB(...(one ? GRAY : rgb), THREE.SRGBColorSpace);
  }
}

const partsBox = document.getElementById("parts");
for (const [name, filament, rgb, what] of PARTS) {
  const label = document.createElement("label");
  label.title = `${name}: ${what}, in ${filament}`;
  label.innerHTML = `<input type="checkbox" checked data-part="${name}">
    <span class="swatch"></span><span>${name.slice(3).replaceAll("-", " ")}</span><span class="vol" data-vol="${name}"></span>`;
  label.querySelector(".swatch").style.background = `rgb(${rgb.map((c) => Math.round(c * 255)).join(",")})`;
  partsBox.appendChild(label);
}
partsBox.addEventListener("change", (e) => {
  const mesh = meshes.get(e.target.dataset.part);
  if (mesh) mesh.visible = e.target.checked;
  updateSize();
});
const setVisible = (keep) => {
  for (const input of partsBox.querySelectorAll("input")) {
    input.checked = keep(input.dataset.part);
    const mesh = meshes.get(input.dataset.part);
    if (mesh) mesh.visible = input.checked;
  }
  updateSize();
};
document.getElementById("allparts").onclick = () => setVisible(() => true);
document.getElementById("notrees").onclick = () => setVisible((name) => name !== "06-trees");
document.getElementById("onecolor").onchange = paint;

// The bed outline, centered under the model, as a slicer would place it.
const bedSelect = document.getElementById("bed");
bedSelect.innerHTML = `<option value="">None</option>` +
  BEDS.map(([name, x, y], i) => `<option value="${i}">${name}, ${x} × ${y} mm</option>`).join("");
bedSelect.value = "1";
let bedLine = null;
function drawBed() {
  if (bedLine) { scene.remove(bedLine); bedLine.geometry.dispose(); bedLine = null; }
  const fits = document.getElementById("fits");
  fits.textContent = "";
  if (bedSelect.value === "" || box.isEmpty()) return;
  const [, bx, by, bz] = BEDS[+bedSelect.value];
  const c = box.getCenter(new THREE.Vector3());
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([sx, sy]) => new THREE.Vector3(c.x + sx * bx / 2, c.y + sy * by / 2, 0));
  bedLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3b82f6 }));
  scene.add(bedLine);
  const s = box.getSize(new THREE.Vector3());
  const flat = (s.x <= bx && s.y <= by) || (s.x <= by && s.y <= bx);
  const ok = flat && s.z <= bz;
  const turned = ok && !(s.x <= bx && s.y <= by);
  fits.textContent = ok ? (turned ? "Fits, turned 90° on the bed." : "Fits.") : "Doesn't fit this bed.";
}
bedSelect.onchange = drawBed;

function updateSize() {
  const shown = new THREE.Box3();
  for (const mesh of meshes.values()) if (mesh.visible) shown.expandByObject(mesh);
  const rows = [];
  if (!shown.isEmpty()) {
    const s = shown.getSize(new THREE.Vector3());
    rows.push(["X × Y × Z", `${s.x.toFixed(1)} × ${s.y.toFixed(1)} × ${s.z.toFixed(1)} mm`]);
  }
  let vol = 0, tris = 0;
  for (const mesh of meshes.values()) if (mesh.visible) { vol += mesh.userData.volume; tris += mesh.userData.triangles; }
  rows.push(["Solid", `${(vol / 1000).toFixed(1)} cm³`]);
  rows.push(["Triangles", tris.toLocaleString()]);
  document.getElementById("size").innerHTML = rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");
}

function look(view) {
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getBoundingSphere(new THREE.Sphere()).radius;
  const d = r * fit() * 0.95;
  // Plan south is +X and the Mall front (west) is -Y, so the southwest is (+X, -Y).
  const dir = { sw: [0.62, -0.62, 0.48], ne: [-0.62, 0.62, 0.48], top: [0, -0.001, 1], front: [0, -0.9, 0.42] }[view];
  const v = new THREE.Vector3(...dir).normalize().multiplyScalar(d);
  camera.position.copy(c).add(v);
  controls.target.copy(c);
  camera.near = d / 50; camera.far = d * 10;
  camera.updateProjectionMatrix();
  controls.update();
}
for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => look(b.dataset.view);

const loader = new STLLoader();
// Python's http.server, which the README suggests, queues only five connections and the viewer asks for six
// parts at once, so a part that fails is asked for twice more before it counts as missing. A missing file isn't.
async function loadPart(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await loader.loadAsync(url);
    } catch (error) {
      if (attempt === 3 || error.response?.status === 404) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    }
  }
}
const loads = PARTS.map(([name, , rgb]) =>
  loadPart(`${stem}-${name}.stl`).then((geometry) => {
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
    material.color.setRGB(...rgb, THREE.SRGBColorSpace);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.userData.volume = volumeMm3(geometry);
    mesh.userData.triangles = geometry.attributes.position.count / 3;
    document.querySelector(`[data-vol="${name}"]`).textContent = `${(mesh.userData.volume / 1000).toFixed(1)} cm³`;
    meshes.set(name, mesh);
    model.add(mesh);
  }));

const results = await Promise.allSettled(loads);
const missing = PARTS.filter((_, i) => results[i].status === "rejected").map(([name]) => name);
const absent = results.some((r) => r.reason?.response?.status === 404); // not there, so reloading won't help
box.setFromObject(model);
if (meshes.size === 0) {
  say(location.protocol === "file:"
    ? "Browsers won't load the STLs from a file. Serve the folder (python3 -m http.server) and open it through http://localhost:8000/."
    : absent
      ? `There is no ${scale} model here. python3 tools/build_print.py --scale ${scale} writes it.`
      : `Couldn't load the model at ${scale}. Check the connection and reload the page.`, true);
} else {
  const hint = matchMedia("(pointer: coarse)").matches
    ? "Drag to turn, pinch to zoom, drag with two fingers to pan."
    : "Drag to turn, scroll to zoom, right-drag to pan.";
  say(missing.length ? `Couldn't load ${missing.join(", ")}.${absent ? "" : " Reload the page to try again."}` : hint, missing.length > 0);
  paint();
  updateSize();
  drawBed();
  look("sw");
}

renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
