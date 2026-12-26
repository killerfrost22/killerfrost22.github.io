import { OrbitControls } from "./vendor/OrbitControls.js?v=8f9f867e7e";
import { PLACES, BUILDINGS } from "./places.js?v=8f9f867e7e";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const night = matchMedia("(prefers-color-scheme: dark)");
const theme = () => root.dataset.theme === "dark" || (root.dataset.theme !== "light" && night.matches) ? "dark" : "light";
const clock = (h) => {
  const m = Math.round(h * 4) * 15, hour = Math.floor(m / 60);
  return `${(hour + 11) % 12 + 1}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
};
const feet = (n) => `${Math.round(n).toLocaleString("en-US")} ft`;

/* ---------------------------------------------------------------- the list and the plan, which need no 3D */

const list = $("list");
function choose(key) {
  for (const b of list.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.b === key);
  for (const p of document.querySelectorAll("#plan [data-b]")) p.classList.toggle("on", p.dataset.b === key);
}
for (const key of BUILDINGS) {
  const [name, year, line] = PLACES[key];
  const li = document.createElement("li"), b = document.createElement("button");
  b.type = "button";
  b.dataset.b = key;
  b.setAttribute("aria-pressed", "false");
  b.innerHTML = '<span class="y"></span><b></b><span class="t"></span>';
  b.children[0].textContent = year ?? "";
  b.children[1].textContent = name;
  b.children[2].textContent = key === "health" ? "No date found for it." : line;
  b.onclick = () => choose(b.getAttribute("aria-pressed") === "true" ? null : key);
  li.append(b);
  list.append(li);
}
$("plan")?.addEventListener("click", (e) => {
  const key = e.target.dataset?.b;
  if (!key) return;
  choose(key);
  list.querySelector(`[data-b="${key}"]`).scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
});

/* ---------------------------------------------------------------- the ruler */

const stops = [...document.querySelectorAll(".stop")];
const END = 1343;
for (const s of stops.slice(1)) {
  const a = document.createElement("a"), at = s.dataset.ft / END;
  a.href = `#${s.id}`;
  a.textContent = s.dataset.name;
  // Names near each other lean apart: one ends at its mark, the next begins at its own.
  const lean = { library: 0, oaks: 0, sundial: -1, fountain: 0, peace: -1, admin: -1 }[s.id];
  a.style.left = `${100 * at}%`;
  a.style.transform = `translateX(${lean * 100}%)`;
  if (s.id === "oaks") a.style.left = `calc(${100 * at}% + 4.5rem)`;
  if (s.id === "peace") a.style.left = "calc(100% - 9.5rem)";
  $("scale").append(a);
}

/* ---------------------------------------------------------------- the stage */

// Where the camera stands and looks at each stop, in the scene's meters; `tall` is for upright screens.
const VIEWS = [
  { pos: [-70, 165, 235], at: [52, 8, -6], tall: { pos: [-385, 205, 4], at: [20, -18, 0] } },
  { pos: [-134, 23, 40], at: [-203, 15, -4], lift: 60, tall: { pos: [-112, 23, 32], at: [-204, 15, -3] } },
  { pos: [-178, 14.5, -61], at: [60, 3, -60], lift: 26 },
  { pos: [-50, 20, 25], at: [-22, 6, -1], lift: 34, tall: { pos: [-56, 24, 32], at: [-22, 6, -2] } },
  { pos: [-16, 14, 13], at: [70, 2, 0], lift: 4 },
  { pos: [131, 11, 13], at: [186, 4, -1], lift: 6, tall: { pos: [122, 13, 16], at: [190, 5, 0] } },
  { pos: [150, 14, -17], at: [213, 8, 4], lift: 4, tall: { pos: [147, 12, -11], at: [213, 9, 2] } },
];
const SHOTS = {
  all: { pos: [-30, 210, 330], at: [8, 0, 6], tall: { pos: [-420, 260, 60], at: [0, 0, 0] } },
  library: { pos: [-112, 34, 30], at: [-206, 20, -2], hour: 9.5 },
  fountain: { pos: [-20, 28, 42], at: [34, 3, 0], hour: 14.5 },
  admin: { pos: [140, 26, -46], at: [217, 7, 2], hour: 16.5 },
};

async function start() {
  const { buildScene, places, LAST_YEAR, THREE } = await import("./scene.js?v=8f9f867e7e");
  const small = Math.min(screen.width, screen.height) < 700;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  } catch (error) {
    error.no3d = true;
    throw error;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  $("view").append(canvas);
  canvas.setAttribute("aria-hidden", "true");

  const model = buildScene({ shadowSize: small ? 2048 : 4096 });
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
  const V = (a) => new THREE.Vector3(...a);
  const spin = new THREE.Matrix4();
  const facing = (pos, at) => new THREE.Quaternion().setFromRotationMatrix(spin.lookAt(pos, at, camera.up));

  let wide = true, W = 1, H = 1, exploring = false, wake = 0, dirty = true, shadows = true;
  const draw = (sun = false) => { dirty = true; shadows ||= sun; if (!wake) wake = requestAnimationFrame(frame); };

  function resize() {
    W = $("stage").clientWidth;
    H = $("stage").clientHeight;
    wide = W >= 900;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // An upright phone sees at least 33 degrees across.
    camera.fov = Math.max(38, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(16.5)) / camera.aspect) * 180 / Math.PI);
    camera.updateProjectionMatrix();
    if (exploring) camera.setViewOffset(W, H, wide ? 0.1 * W : 0, wide ? 0 : 0.11 * H, W, H); // clear of the controls
    draw();
  }

  /* The walk: how far the page is scrolled sets how far along the camera is. */
  const pick = (v) => (wide || !v.tall ? v : { ...v, ...v.tall });
  const mix = THREE.MathUtils.lerp, ease = (f) => THREE.MathUtils.smootherstep(f, 0.12, 0.88);
  function progress() {
    // The camera stands at a stop when its words are in place: in the window's middle, or on a phone at its foot,
    // which is where a stop 1.35 windows tall has its own middle a third of the way down.
    const mid = innerHeight * (wide ? 0.5 : 0.325);
    const at = stops.map((s) => { const r = s.getBoundingClientRect(); return (r.top + r.bottom) / 2 - mid; });
    let i = at.findLastIndex((y) => y <= 0);
    if (i < 0) return 0;
    if (i >= stops.length - 1) return stops.length - 1;
    return i + at[i] / (at[i] - at[i + 1]);
  }
  let walked = 0, shown = -1;
  function stand(t) {
    const i = Math.min(Math.floor(t), VIEWS.length - 2), f = ease(t - i);
    const a = pick(VIEWS[i]), b = pick(VIEWS[i + 1]);
    const p = V(a.pos), q = V(b.pos);
    camera.position.lerpVectors(p, q, f);
    camera.position.y += (b.lift || 0) * Math.sin(Math.PI * f);
    camera.quaternion.slerpQuaternions(facing(p, V(a.at)), facing(q, V(b.at)), f);
    // The words stand beside the subject on a wide screen and under it on a phone.
    const card = i === 0 ? f : 1;
    if (wide) camera.setViewOffset(W, H, mix(-0.07, -0.13, card) * W, mix(-0.17, 0.02, card) * H, W, H);
    else camera.setViewOffset(W, H, 0, mix(-0.15, 0.2, card) * H, W, H);
    const from = stops[i].dataset, to = stops[i + 1].dataset;
    const ft = mix(+from.ft, +to.ft, f), hour = mix(+from.hour, +to.hour, f);
    if (Math.abs(hour - model.state.hour) > 0.02) { model.setHour(hour); shadows = true; }
    $("feet").textContent = feet(ft);
    $("clock").textContent = clock(hour);
    $("here").style.left = `${100 * ft / END}%`;
    root.classList.toggle("walking", t > 0.35);
    const near = Math.round(t);
    if (near !== shown) {
      shown = near;
      for (const a of $("scale").querySelectorAll("a")) a.toggleAttribute("aria-current", a.hash === `#${stops[near].id}`);
    }
  }

  /* Exploring: the camera is in the reader's hands. */
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 18;
  controls.maxDistance = 720;
  controls.maxPolarAngle = 1.5;
  controls.screenSpacePanning = false;
  controls.addEventListener("change", () => draw());
  canvas.style.touchAction = "auto";

  let flight = null;
  function fly(shot) {
    const s = pick(shot), to = V(s.pos), at = V(s.at);
    if (s.hour) setHour(s.hour);
    flight = { from: camera.position.clone(), at0: controls.target.clone(), to, at, t0: calm.matches ? -1e9 : performance.now() };
    draw();
  }
  function setHour(h) {
    $("hour").value = h;
    $("hourout").textContent = clock(h);
    $("hour").setAttribute("aria-valuetext", clock(h));
    model.setHour(h);
    draw(true);
  }
  function setYear(y) {
    const now = y >= LAST_YEAR, said = now ? "Today" : String(y);
    const newest = Math.max(...Object.values(PLACES).map((p) => p[1]).filter((n) => n && n <= y));
    const up = Object.values(PLACES).filter((p) => p[1] === newest).map((p) => p[0]);
    model.setYear(y);
    $("year").value = y;
    $("yearout").textContent = said;
    $("year").setAttribute("aria-valuetext", said);
    $("yearnote").textContent = now ? NOTE : `${up.length ? `Newest: ${up[0]}${up.length > 1 ? ` and ${up.length - 1} more` : ""}, ${newest}.` : "Nothing here yet."} Only what still stands is shown.`;
    if (card && !model.standing(card)) tell(null);
    draw(true);
  }
  const NOTE = $("yearnote").textContent;
  let filling = 0;
  $("play").onclick = () => {
    if (filling) return stop();
    let y = 1890, hold = 0;
    $("play").textContent = "Stop";
    fly(SHOTS.all);
    setYear(y);
    filling = setInterval(() => {
      if (hold-- > 0) return;
      setYear(++y);
      if (Object.values(PLACES).some((p) => p[1] === y)) hold = 8;
      if (y >= LAST_YEAR) stop();
    }, 90);
  };
  function stop() {
    clearInterval(filling);
    filling = 0;
    $("play").textContent = "Watch it fill in";
  }
  $("year").oninput = (e) => { stop(); setYear(+e.target.value); };
  $("hour").oninput = (e) => setHour(+e.target.value);
  for (const b of document.querySelectorAll("[data-shot]")) b.onclick = () => { fly(SHOTS[b.dataset.shot]); tell(PLACES[b.dataset.shot] ? b.dataset.shot : null); };

  let card = null;
  function tell(key) {
    card = key;
    $("info").hidden = !key;
    if (!key) return draw();
    const [name, year, line] = PLACES[key];
    const h = document.createElement("h2"), p = document.createElement("p");
    h.textContent = name;
    p.textContent = year && !line.includes(year) ? `${year}. ${line}` : line;
    $("info").replaceChildren(h, p);
    draw();
  }

  let opener = null;
  function open(from, shot = "all") {
    opener = from;
    exploring = true;
    root.classList.add("exploring");
    $("explore").hidden = false;
    canvas.style.touchAction = "none";
    canvas.removeAttribute("aria-hidden");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "3D model of McKeldin Mall. Drag to turn it, or use the buttons to go to a place.");
    resize();
    controls.enabled = true;
    const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    controls.target.copy(camera.position).addScaledVector(ahead, 80);
    setHour(model.state.hour);
    fly(SHOTS[shot]);
    if (shot === "admin") tell("admin");
    $("close").focus({ preventScroll: true });
  }
  function close() {
    stop();
    tell(null);
    setYear(LAST_YEAR);
    flight = null;
    exploring = false;
    controls.enabled = false;
    canvas.style.touchAction = "auto";
    canvas.setAttribute("aria-hidden", "true");
    root.classList.remove("exploring");
    $("explore").hidden = true;
    resize();
    opener?.focus({ preventScroll: true });
  }
  for (const b of document.querySelectorAll("[data-open]")) b.onclick = () => open(b, b.dataset.open || "all");
  $("close").onclick = close;
  addEventListener("keydown", (e) => { if (e.key === "Escape" && exploring) close(); });

  // A tap that didn't drag names the block under it.
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; flight = null; });
  canvas.addEventListener("pointerup", (e) => {
    if (!exploring || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(2 * e.clientX / W - 1, 1 - 2 * e.clientY / H), camera);
    const hit = ray.intersectObjects(model.pickable.filter((m) => m.parent.visible), false)[0];
    tell(hit ? hit.object.userData.key : null);
  });

  /* Names over the blocks, the more telling ones first, none over another. */
  const RANK = ["admin", "library", "fountain", "sundial", "peace", "statue", ...BUILDINGS];
  const SHORT = { admin: "Main Administration", stjohn: "Edward St. John Center", fountain: "ODK Fountain", mariemount: "Marie Mount Hall", key: "Key Hall" };
  const names = [...new Set(RANK)].filter((k) => places[k]).map((key) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = key;
    b.textContent = SHORT[key] || PLACES[key][0];
    b.hidden = true;
    b.onclick = () => tell(key);
    $("labels").append(b);
    return { key, b, at: V(places[key]), w: 0 };
  });
  const point = new THREE.Vector3();
  function label() {
    const taken = [];
    for (const n of names) {
      let show = exploring && model.standing(n.key);
      if (show) {
        point.copy(n.at).project(camera);
        const x = (point.x + 1) / 2 * W, y = (1 - point.y) / 2 * H;
        n.w ||= (n.b.hidden = false, n.b.offsetWidth);
        const r = [x - n.w / 2 - 4, y - 48, x + n.w / 2 + 4, y - 8];
        show = point.z < 1 && r[0] > 4 && r[2] < W - 4 && r[1] > 70 && r[3] < H - (wide ? 20 : 260)
          && camera.position.distanceTo(n.at) < (n.key === card || taken.length < 2 ? 900 : wide ? 560 : 420)
          && !taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]);
        if (show) {
          taken.push(r);
          n.b.style.transform = `translate(${Math.round(x - n.w / 2)}px, ${Math.round(y - 44)}px)`;
        }
      }
      n.b.hidden = !show;
    }
  }

  let last = 0;
  function frame(now) {
    wake = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    let more = false;
    if (exploring) {
      if (flight) {
        const f = Math.min(1, (now - flight.t0) / 1300), e = f * f * (3 - 2 * f);
        camera.position.lerpVectors(flight.from, flight.to, e);
        camera.position.y += 14 * Math.sin(Math.PI * e);
        controls.target.lerpVectors(flight.at0, flight.at, e);
        if (f >= 1) flight = null; else more = true;
      }
      // Stay over the slab.
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -290, 280);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -160, 150);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 25);
      if (controls.update()) more = true;
    } else {
      const want = calm.matches ? Math.round(progress()) : progress();
      walked = calm.matches || shown < 0 ? want : walked + (want - walked) * (1 - Math.exp(-dt * 7));
      if (Math.abs(want - walked) < 0.0004) walked = want; else more = true;
      stand(walked);
    }
    if (model.grow(calm.matches ? 1 : dt * 1.6)) { more = true; shadows = true; }
    if (dirty || more || shadows) {
      if (shadows) renderer.shadowMap.needsUpdate = true;
      shadows = dirty = false;
      renderer.render(model.scene, camera);
      label();
    }
    if (more && !wake) wake = requestAnimationFrame(frame);
  }

  const dress = () => { model.setTheme(theme()); draw(true); };
  night.addEventListener("change", dress);
  new MutationObserver(dress).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("scroll", () => { if (!exploring && scrollY < $("walk").offsetHeight) draw(); }, { passive: true });
  addEventListener("resize", resize);
  canvas.addEventListener("webglcontextrestored", () => draw(true));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });

  model.grow(1);
  dress();
  resize();
  frame(performance.now());
  root.classList.add("ready");
}

start().catch((error) => {
  console.error(error);
  root.classList.add("flat");
  $("notice").textContent = error.no3d
    ? "This browser can’t draw the 3D model, so here are its stops as a page, with the plan below."
    : "The 3D model didn’t load, so here are its stops as a page, with the plan below. Reloading may bring it back.";
});
