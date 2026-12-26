// The Mall as a scale model: pale blocks for everything but the Main Administration Building, which keeps the
// colors of its print. Meters, X east, Y up, Z south (tools/build_mall.py has the frame). Nothing here touches the
// page, so tools/shoot_mall.mjs can draw the same scene without a browser.
import * as THREE from "./vendor/three.module.min.js?v=8f9f867e7e";
import campus from "./data/campus.js?v=8f9f867e7e";
import admin from "./data/admin.js?v=8f9f867e7e";

export const FEET = 0.3048;
export const LIBRARY_X = -204.75; // McKeldin Library's front
export const ADMIN_X = 204.25; // Main Administration's
export const LAST_YEAR = 2026;
const FOUNTAIN_YEAR = 1990, PEACE_YEAR = 2003, STATUE_YEAR = 1965, SUNDIAL_YEAR = null;
export const ADMIN_YEAR = 1940;

const PAPER = {
  light: {
    sky: 0xd5e2dc, fog: 0xd5e2dc, sun: 0xfff7ea, sunK: 2.7, up: 0xf3fbf8, down: 0x9aa892, hemiK: 1.45,
    lawn: 0xa9c08f, rest: 0xb9c8a6, walk: 0xf1ede2, road: 0xa7aaa5, skirt: 0xe4dfd1, stone: 0xf3efe4, water: 0x5d8f94,
    wall: 0xf4f0e6, roof: 0xc9ccc6, oak: 0x7f9d66, tree: 0x93ad79, trunk: 0x8d7a66, brickpave: 0xd9a58d, shade: 0.17,
  },
  dark: {
    sky: 0x122523, fog: 0x122523, sun: 0xffe9cc, sunK: 1.9, up: 0xa9d3d0, down: 0x2f4640, hemiK: 1.05,
    lawn: 0x6f9169, rest: 0x7b9678, walk: 0xd3d2c6, road: 0x66706f, skirt: 0xa3a79d, stone: 0xdad8cc, water: 0x3f8a92,
    wall: 0xd9d8ce, roof: 0x8b9896, oak: 0x55805a, tree: 0x668f69, trunk: 0x6b5b4b, brickpave: 0xb8806c, shade: 0.4,
  },
};
// The print's own colors (viewer/viewer.js), a little fuller for daylight.
const PRINT = { "brick": 0xa04a37, "white-trim": 0xf8f6ef, "copper-roofs": 0x6fb5a2, "slate-glass-asphalt": 0x4a4f55 };

function numbers(text, count) {
  const raw = atob(text), out = new Int32Array(count);
  let k = 0, last = 0;
  for (let i = 0; i < raw.length;) {
    let n = 0, shift = 0, byte;
    do { byte = raw.charCodeAt(i++); n += (byte & 127) * 2 ** shift; shift += 7; } while (byte & 128);
    last += n % 2 ? -(n + 1) / 2 : n / 2;
    out[k++] = last;
  }
  return out;
}

// Every triangle gets its own corners, so each face is lit flat, as a printed or cut one is.
function solid({ n, t, s, p, i }) {
  const at = numbers(p, n * 3), corner = numbers(i, t * 3), out = new Float32Array(t * 9);
  for (let k = 0; k < t * 3; k++) for (let a = 0; a < 3; a++) out[k * 3 + a] = at[a * n + corner[k]] * s;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
}

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A crown: a ball pushed about by a few waves, its underside flatter, of radius 1 about its middle.
function crown(rand, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  const waves = Array.from({ length: 7 }, () => [new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(2.2 + rand() * 3), rand() * 6.3]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = 1;
    waves.forEach(([w, phase], k) => { r += (k < 4 ? 0.05 : 0.028) * Math.sin(w.dot(v) * (k < 4 ? 1.5 : 3.6) + phase); });
    v.multiplyScalar(r);
    if (v.y < 0) v.y *= 0.72;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Where the sun stands over College Park (38.986 N, 76.940 W) at a UTC time: a unit vector toward it, by the
// Astronomical Almanac's low-precision formulas, good to about a hundredth of a degree.
export function sunAt(date) {
  const rad = Math.PI / 180, d = date.getTime() / 864e5 - 10957.5; // days from noon, 1 January 2000
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const hour = ((280.46062 + 360.98564737 * d - 76.94) * rad) - ra, lat = 38.986 * rad;
  const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
  const east = -Math.cos(dec) * Math.sin(hour);
  const north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(hour);
  // The outlines' grid is turned 1.22 degrees from true north here.
  const turn = 1.22 * rad;
  return new THREE.Vector3(east * Math.cos(turn) - north * Math.sin(turn), up, -(north * Math.cos(turn) + east * Math.sin(turn)));
}
// The model's day: the September equinox of 2026, by the clock in College Park (four hours behind UTC).
export const september = (hour) => new Date(Date.UTC(2026, 8, 22, 4) + hour * 36e5);

export function buildScene({ shadowSize = 2048 } = {}) {
  const scene = new THREE.Scene();
  const tint = {}; // the materials by the PAPER color they take
  const paper = (key, extra) => (tint[key] ??= new THREE.MeshLambertMaterial(extra));
  const pickable = [];

  const add = (parent, geometry, material, cast = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // The ground
  for (const name of ["lawn", "rest", "walk", "road", "skirt"]) add(scene, solid(campus.ground[name]), paper(name), name === "skirt");
  const table = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShadowMaterial({ opacity: 0.2 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = campus.foot - 0.05;
  table.receiveShadow = true;
  scene.add(table);

  // What goes up in a year: each block rises from its own foot.
  const risers = [];
  const riser = (key, year, foot) => {
    const g = new THREE.Group();
    g.userData = { key, year, foot, up: 1 };
    scene.add(g);
    risers.push(g);
    return g;
  };
  for (const b of campus.buildings) {
    const walls = solid(b.walls);
    walls.computeBoundingBox();
    const g = riser(b.key, b.year, walls.boundingBox.min.y);
    for (const mesh of [add(g, walls, paper("wall")), add(g, solid(b.roof), paper("roof"))]) {
      mesh.userData.key = b.key;
      pickable.push(mesh);
    }
  }

  // Main Administration on its own measured site
  const site = new THREE.Group();
  scene.add(site);
  add(site, solid(admin["site-base"]), paper("lawn"));
  add(site, solid(admin.walks), paper("walk"), false);
  add(site, solid(admin.drives), paper("road"), false);
  add(site, solid(admin.trees), paper("oak"));
  const main = riser("admin", ADMIN_YEAR, -0.8);
  for (const [part, color] of Object.entries(PRINT)) {
    const mesh = add(main, solid(admin[part]), new THREE.MeshLambertMaterial({ color }));
    mesh.userData.key = "admin";
    pickable.push(mesh);
  }

  // Trees
  const rand = random(1856), hold = new THREE.Object3D(), color = new THREE.Color();
  const plant = (list, key, detail, wide) => {
    const kinds = [0, 1, 2].map(() => crown(rand, detail));
    const trunk = new THREE.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0);
    const mine = kinds.map((_, k) => list.filter((_, i) => i % 3 === k));
    const trunks = new THREE.InstancedMesh(trunk, paper("trunk"), list.length);
    list.forEach(([x, y, z, h, r], i) => {
      hold.position.set(x, y - 0.3, z);
      hold.rotation.set(0, 0, 0);
      hold.scale.set(0.022 * h, h * 0.5, 0.022 * h);
      hold.updateMatrix();
      trunks.setMatrixAt(i, hold.matrix);
    });
    trunks.castShadow = trunks.receiveShadow = true;
    scene.add(trunks);
    kinds.forEach((g, k) => {
      const mesh = new THREE.InstancedMesh(g, paper(key, { flatShading: false }), mine[k].length);
      mine[k].forEach(([x, y, z, h, r], i) => {
        const tall = h * wide;
        hold.position.set(x, y + h - tall / 1.72, z);
        hold.rotation.set(0, rand() * 6.3, 0);
        hold.scale.set(r, tall / 1.72, r);
        hold.updateMatrix();
        mesh.setMatrixAt(i, hold.matrix);
        mesh.setColorAt(i, color.setScalar(0.9 + rand() * 0.2));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    });
  };
  plant(campus.oaks, "oak", 4, 0.74);
  plant(campus.trees, "tree", 3, 0.78);

  // The fountain
  const fountain = riser("fountain", FOUNTAIN_YEAR, 0);
  const basin = campus.features.basin;
  add(fountain, solid(basin.stone), paper("stone"));
  const water = add(fountain, solid(basin.water), paper("water"), false);
  water.userData.key = "fountain";
  pickable.push(water);

  // The sundial: a white dial on a brick circle, its noon mark running north, and a rod that points at the pole.
  const feature = (key, year, build) => {
    const { at, r } = campus.features[key], g = riser(key, year, at[1] - 1);
    const inner = new THREE.Group();
    inner.position.set(...at);
    build(inner, r);
    g.add(inner);
    inner.traverse((m) => { if (m.isMesh) { m.userData.key = key; pickable.push(m); } });
  };
  const disc = (r, h) => new THREE.CylinderGeometry(r, r, h, 48);
  const flat = (geometry) => { const g = geometry.toNonIndexed(); g.computeVertexNormals(); return g; };
  feature("sundial", SUNDIAL_YEAR, (g, r) => {
    add(g, disc(r, 1.6).translate(0, -0.72, 0), paper("brickpave"), false);
    add(g, disc(2.8, 0.5).translate(0, 0.1, 0), paper("stone"));
    add(g, new THREE.BoxGeometry(1.4, 0.5, 5.6).translate(0, 0.08, -5.4), paper("stone"));
    const rod = add(g, new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8).translate(0, 1.6, 0), new THREE.MeshLambertMaterial({ color: 0x3d8b7b }));
    rod.position.set(0, 0.35, 0.6);
    rod.rotation.x = -(90 - 38.986) * Math.PI / 180;
  });
  feature("peace", PEACE_YEAR, (g, r) => {
    add(g, disc(r, 1.8).translate(0, -0.65, 0), paper("stone"), false);
    add(g, disc(r - 0.6, 1.8).translate(0, -0.55, 0), paper("lawn"), false);
    for (let i = 0; i < 26; i++) {
      const a = rand() * 6.3, d = Math.sqrt(rand()) * (r - 1.2), s = 0.35 + rand() * 0.45;
      add(g, crown(rand, 1).scale(s, s, s).translate(Math.cos(a) * d, 0.35 + s * 0.6, Math.sin(a) * d), paper(i % 3 ? "oak" : "brickpave"));
    }
  });
  feature("statue", STATUE_YEAR, (g) => {
    add(g, flat(new THREE.BoxGeometry(2.4, 0.5, 3.4)).translate(0, 0.1, 0), paper("stone"));
    add(g, flat(new THREE.BoxGeometry(1.3, 1.5, 2.2)).translate(0, 1, 0), paper("stone"));
  });

  // Light
  const sky = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadowSize);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.25;
  sun.shadow.camera.near = 50;
  sun.shadow.camera.far = 1100;
  scene.add(sky, sun, sun.target);
  sun.target.position.set(-8, 0, -6);

  const state = { theme: "light", hour: 16, year: LAST_YEAR, sun };
  function light() {
    const c = PAPER[state.theme], to = sunAt(september(state.hour));
    sun.position.copy(sun.target.position).addScaledVector(to, 560);
    // The slab's four corners set how wide the sun's picture of it must be.
    const cam = sun.shadow.camera;
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    const look = new THREE.Matrix4().lookAt(sun.position, sun.target.position, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (const x of [-303, 287]) for (const z of [-167, 157]) for (const y of [campus.foot, 38]) box.expandByPoint(v.set(x, y, z).applyMatrix4(look));
    [cam.left, cam.right, cam.bottom, cam.top] = [box.min.x, box.max.x, box.min.y, box.max.y];
    cam.updateProjectionMatrix();
    // Low sun is redder and weaker, through more air.
    const low = 1 - Math.min(1, Math.max(0, to.y / 0.45));
    sun.color.set(c.sun).lerp(new THREE.Color(0xff9a52), low * 0.75);
    sun.intensity = c.sunK * (1 - 0.45 * low) * Math.min(1, Math.max(0, to.y * 14));
    sky.color.set(c.up);
    sky.groundColor.set(c.down);
    sky.intensity = c.hemiK * (1 - 0.3 * low);
  }
  function setTheme(theme) {
    state.theme = theme;
    const c = PAPER[theme];
    for (const [key, material] of Object.entries(tint)) material.color.set(c[key]);
    scene.background = new THREE.Color(c.sky);
    scene.fog = new THREE.Fog(c.fog, 420, 1300);
    table.material.opacity = c.shade;
    light();
  }
  function setHour(hour) { state.hour = hour; light(); }

  const standing = (g) => state.year >= LAST_YEAR || (g.userData.year !== null && g.userData.year <= state.year);
  // One step of the blocks toward the chosen year; true while any still moves.
  function grow(step = 1) {
    let moving = false;
    for (const g of risers) {
      const u = g.userData, want = standing(g) ? 1 : 0;
      if (u.up === want) continue;
      u.up = Math.abs(want - u.up) <= step ? want : u.up + Math.sign(want - u.up) * step;
      const s = u.key === "admin" ? Math.max(0.03, u.up) : u.up;
      g.visible = s > 0;
      g.scale.y = Math.max(s, 0.001);
      g.position.y = u.foot * (1 - g.scale.y);
      moving = true;
    }
    return moving;
  }
  setTheme("light");
  return { scene, state, pickable, print: [site, main], setTheme, setHour, setYear: (y) => { state.year = y; }, grow, standing: (key) => risers.filter((g) => g.userData.key === key).some(standing) };
}

// Where each thing's label points: its place, and how high over it.
export const places = Object.fromEntries([
  ...campus.buildings.filter((b, i, all) => all.findIndex((o) => o.key === b.key) === i).map((b) => [b.key, [b.at[0], b.top + 3, b.at[2]]]),
  ["admin", [217, 19, 2]],
  ["statue", [campus.features.statue.at[0], campus.features.statue.at[1] + 3, campus.features.statue.at[2]]],
  ["sundial", [campus.features.sundial.at[0], campus.features.sundial.at[1] + 3.5, campus.features.sundial.at[2]]],
  ["fountain", [36, 7, 0]],
  ["peace", [campus.features.peace.at[0], campus.features.peace.at[1] + 3, campus.features.peace.at[2]]],
]);
export { THREE };
