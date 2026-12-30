/* Maker's Mark Feedback — static site, no build step. */
const SUPABASE_URL = "https://sdntihnasnnvvhyvkbni.supabase.co/rest/v1/maker_feedback";
const SUPABASE_KEY = "sb_publishable_9IhTFxWVdHZUpcwn44AccA_ZYCNX87-";

const els = {
  now: document.getElementById("nowPreviewing"),
  lidButtons: [...document.querySelectorAll(".lid-btn")],
  markGrid: document.getElementById("markGrid"),
  schemeGrid: document.getElementById("schemeGrid"),
  form: document.getElementById("feedbackForm"),
  favMark: document.getElementById("favoriteMark"),
  favScheme: document.getElementById("favoriteScheme"),
  stars: document.getElementById("stars"),
  ratingError: document.getElementById("ratingError"),
  firstName: document.getElementById("firstName"),
  comment: document.getElementById("comment"),
  submit: document.getElementById("submitBtn"),
  copy: document.getElementById("copyBtn"),
  status: document.getElementById("formStatus"),
};

const state = {
  marks: [],
  schemes: [],
  mark: null,
  scheme: null,
  rating: 0,
  lid: "inset",
  colorRotation: 0,
};

const viewers = { case: null, clip: null };

function isGold(part) {
  return part && (part.color_name === "Gold" || String(part.hex).toLowerCase() === "#e4bd68");
}
function markById(id) { return state.marks.find((m) => m.id === id) || null; }
function schemeById(id) { return state.schemes.find((s) => s.id === id) || null; }

/* ---------- pickers ---------- */
function renderMarkPicker() {
  els.markGrid.innerHTML = "";
  for (const mark of state.marks) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mark-btn";
    btn.dataset.id = mark.id;
    btn.setAttribute("aria-pressed", String(state.mark?.id === mark.id));
    const img = document.createElement("img");
    img.src = mark.file;
    img.alt = "";
    const label = document.createElement("span");
    label.className = "mark-name";
    label.textContent = mark.name;
    btn.append(img, label);
    btn.addEventListener("click", () => selectCombo(mark.id, state.scheme.id, true));
    els.markGrid.appendChild(btn);
  }
}

function swatchBar(scheme) {
  const bar = document.createElement("div");
  bar.className = "swatch-bar";
  bar.setAttribute("aria-hidden", "true");
  for (const key of ["main", "secondary", "accent"]) {
    const s = document.createElement("span");
    s.style.background = scheme[key].hex;
    bar.appendChild(s);
  }
  return bar;
}

function renderSchemePicker() {
  els.schemeGrid.innerHTML = "";
  for (const scheme of state.schemes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scheme-btn";
    btn.dataset.id = scheme.id;
    btn.dataset.name = scheme.name;
    btn.title = scheme.name;
    btn.setAttribute("aria-label", scheme.name);
    btn.setAttribute("aria-pressed", String(state.scheme?.id === scheme.id));
    btn.appendChild(swatchBar(scheme));
    btn.addEventListener("click", () => selectCombo(state.mark.id, scheme.id, true));
    els.schemeGrid.appendChild(btn);
  }
}

const COLOR_ARRANGEMENTS = [
  "original",
  "base-to-lid, lid-to-accent, accent-to-base",
  "base-to-accent, lid-to-base, accent-to-lid",
];

function rotatedScheme(scheme, rotation = state.colorRotation) {
  const colors = [scheme.main, scheme.secondary, scheme.accent];
  return {
    ...scheme,
    main: colors[(3 - rotation) % 3],
    secondary: colors[(4 - rotation) % 3],
    accent: colors[(5 - rotation) % 3],
  };
}
function activeScheme() { return rotatedScheme(state.scheme); }

function updateSwatches() {
  for (const b of els.schemeGrid.querySelectorAll(".scheme-btn")) {
    const scheme = schemeById(b.dataset.id);
    const sc = state.scheme?.id === scheme.id ? activeScheme() : scheme;
    const old = b.querySelector(".swatch-bar");
    ["main", "secondary", "accent"].forEach((key, i) => {
      old.children[i].style.background = sc[key].hex;
    });
  }
  if (!state.scheme) return;
  const sc = activeScheme();
  const description = "Base: " + sc.main.color_name + "; lid: " + sc.secondary.color_name + "; accent: " + sc.accent.color_name;
  document.getElementById("swapColors").title = "Swap colors. " + description;
  document.getElementById("swapStatus").title = description;
}

/* ---------- selection ---------- */
function selectCombo(markId, schemeId, updateUrl) {
  state.mark = markById(markId) || state.marks[0];
  state.scheme = schemeById(schemeId) || state.schemes[0];

  for (const b of els.markGrid.querySelectorAll(".mark-btn")) {
    b.setAttribute("aria-pressed", String(b.dataset.id === state.mark.id));
  }
  for (const b of els.schemeGrid.querySelectorAll(".scheme-btn")) {
    b.setAttribute("aria-pressed", String(b.dataset.id === state.scheme.id));
  }
  els.now.innerHTML = "";
  const lead = document.createTextNode("Now previewing: ");
  const strong = document.createElement("strong");
  strong.textContent = state.mark.name;
  els.now.append(lead, strong, document.createTextNode(` · ${state.scheme.name}`));

  els.favMark.value = state.mark.id;
  els.favScheme.value = state.scheme.id;

  updateSwatches();
  for (const viewer of Object.values(viewers)) {
    viewer?.setScheme(activeScheme());
    viewer?.setMark(state.mark);
  }

  if (updateUrl) {
    const params = new URLSearchParams(location.search);
    params.set("mark", state.mark.id);
    params.set("scheme", state.scheme.id);
    history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
  }
}

/* ---------- form ---------- */
function buildFormSelects() {
  for (const mark of state.marks) {
    const opt = document.createElement("option");
    opt.value = mark.id;
    opt.textContent = mark.name;
    els.favMark.appendChild(opt);
  }
  for (const scheme of state.schemes) {
    const opt = document.createElement("option");
    opt.value = scheme.id;
    opt.textContent = scheme.name;
    els.favScheme.appendChild(opt);
  }
}

function paintStars() {
  for (const b of els.stars.querySelectorAll(".star-btn")) {
    const n = Number(b.dataset.value);
    b.setAttribute("aria-checked", String(n === state.rating));
    b.classList.toggle("lit", n <= state.rating);
  }
}
function buildStars() {
  for (let n = 1; n <= 5; n += 1) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "star-btn";
    b.dataset.value = String(n);
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", "false");
    b.setAttribute("aria-label", `${n} star${n > 1 ? "s" : ""}`);
    b.textContent = "★";
    b.addEventListener("click", () => {
      state.rating = n;
      els.ratingError.hidden = true;
      paintStars();
    });
    b.addEventListener("mouseenter", () => {
      for (const x of els.stars.querySelectorAll(".star-btn")) {
        x.classList.toggle("lit", Number(x.dataset.value) <= n);
      }
    });
    b.addEventListener("mouseleave", paintStars);
    els.stars.appendChild(b);
  }
}

function setStatus(text, kind) {
  els.status.textContent = text;
  els.status.className = `form-status${kind ? ` ${kind}` : ""}`;
}

function feedbackPayload() {
  return {
    favorite_mark: els.favMark.value,
    favorite_scheme: els.favScheme.value,
    color_arrangement: COLOR_ARRANGEMENTS[state.colorRotation],
    rating: Number(state.rating),
    comment: els.comment.value.trim() || null,
    first_name: els.firstName.value.trim() || null,
  };
}

async function onSubmit(event) {
  event.preventDefault();
  if (!state.rating) {
    els.ratingError.hidden = false;
    setStatus("Please choose a star rating before sending.", "err");
    els.stars.querySelector(".star-btn")?.focus();
    return;
  }
  els.ratingError.hidden = true;
  els.submit.disabled = true;
  setStatus("Sending your feedback…", "");
  try {
    const res = await fetch(SUPABASE_URL, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(feedbackPayload()),
    });
    if ([200, 201, 204].includes(res.status)) {
      setStatus("Thanks — your feedback was sent.", "ok");
    } else {
      throw new Error(`Request failed (${res.status})`);
    }
  } catch (err) {
    console.error(err);
    setStatus("Couldn't send just now. Please try again, or use “Copy my feedback” below.", "err");
  } finally {
    els.submit.disabled = false;
  }
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
}

async function onCopy() {
  const mark = markById(els.favMark.value);
  const scheme = schemeById(els.favScheme.value);
  const lines = [
    "My maker's mark feedback:",
    `Favorite mark: ${mark ? mark.name : els.favMark.value}`,
    `Favorite colour scheme: ${scheme ? scheme.name : els.favScheme.value}`,
    `Colour arrangement: ` + COLOR_ARRANGEMENTS[state.colorRotation],
    `Rating: ${state.rating ? `${state.rating} / 5` : "not rated"}`,
  ];
  if (els.firstName.value.trim()) lines.push(`First name: ${els.firstName.value.trim()}`);
  if (els.comment.value.trim()) lines.push(`Comment: ${els.comment.value.trim()}`);
  try {
    await copyText(lines.join("\n"));
    setStatus("Copied — paste it wherever you'd like to send it.", "ok");
  } catch {
    setStatus("Copy didn't work in this browser — please select and copy your answers manually.", "err");
  }
}

/* ---------- 3D viewers ---------- */
/*
 * Cable clip placement (from inspecting cable_clip.stl):
 * the clip is a C-profile extruded along Y (0..18 mm). Its cleanest flat
 * outer face is the uninterrupted back face at x = 0: an 18 (Y) x 26.7 (Z)
 * mm rectangle with normal (-1, 0, 0), centre (0, 9, 13.35). The mark is
 * centred there, extruding towards -X and standing ~0.55 mm proud.
 * Field case placement: lid recess floor at (0, 0, 69.4), 28 x 28 mm;
 * the mark is centred there at 22 mm wide, 0.8 mm thick (to z = 70.2,
 * just proud of the 70.0 mm lid top).
 */
let THREE = null;
let OrbitControls = null;
let STLLoader = null;
let SVGLoader = null;
const shapeCache = new Map();

function plaMaterial(part) {
  return new THREE.MeshStandardMaterial({
    color: part.hex,
    roughness: 0.48,
    metalness: isGold(part) ? 0.22 : 0.05,
  });
}
function applySchemeToMaterial(mat, part) {
  mat.color.set(part.hex);
  mat.metalness = isGold(part) ? 0.22 : 0.05;
  mat.roughness = 0.48;
  mat.needsUpdate = true;
}

/* SVG Y points down; flip Y back and restore triangle winding. */
function flipGeometryY(geo) {
  geo.scale(1, -1, 1);
  if (geo.index) {
    const idx = geo.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
    geo.index.needsUpdate = true;
  } else if (geo.attributes.position) {
    for (const name of Object.keys(geo.attributes)) {
      const attr = geo.attributes[name];
      const size = attr.itemSize;
      for (let i = 0; i < attr.count; i += 3) {
        for (let c = 0; c < size; c += 1) {
          const a = (i + 1) * size + c;
          const b = (i + 2) * size + c;
          const tmp = attr.array[a];
          attr.array[a] = attr.array[b];
          attr.array[b] = tmp;
        }
      }
      attr.needsUpdate = true;
    }
  }
  geo.computeVertexNormals();
  return geo;
}

async function loadMarkShapes(mark) {
  if (!shapeCache.has(mark.id)) {
    shapeCache.set(mark.id, (async () => {
      const text = await (await fetch(mark.file)).text();
      const data = new SVGLoader().parse(text);
      const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
      if (!shapes.length) throw new Error(`No shapes in ${mark.file}`);
      return shapes;
    })());
  }
  return shapeCache.get(mark.id);
}

async function buildMarkMesh(mark, { size, depth, material }) {
  const shapes = await loadMarkShapes(mark);
  const group = new THREE.Group();
  const geometries = shapes.map((shape) => new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 12,
  }));
  const box = new THREE.Box3();
  for (const g of geometries) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const dims = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(dims);
  box.getCenter(center);
  const scale = size / Math.max(dims.x, dims.y);
  for (const g of geometries) {
    g.translate(-center.x, -center.y, 0);
    g.scale(scale, scale, 1);
    flipGeometryY(g);
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

function clearGroup(group) {
  for (const child of [...group.children]) {
    child.traverse((node) => node.geometry?.dispose());
    group.remove(child);
  }
}

function createViewer({ boxId, statusId, resetId, cameraPos, target, minDistance, maxDistance, shadowExtent }) {
  const box = document.getElementById(boxId);
  const status = document.getElementById(statusId);
  const resetBtn = document.getElementById(resetId);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
  camera.position.copy(cameraPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8b948c, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(cameraPos.x * 0.55, Math.abs(cameraPos.y) * 1.25 + 80, cameraPos.z * 0.55);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -shadowExtent;
  key.shadow.camera.right = shadowExtent;
  key.shadow.camera.top = shadowExtent;
  key.shadow.camera.bottom = -shadowExtent;
  key.shadow.camera.far = 1200;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1de, 0.55);
  rim.position.set(-cameraPos.x * 0.7, 70, -cameraPos.z * 0.7);
  scene.add(rim);

  const groundMat = new THREE.MeshStandardMaterial({ color: 0xe2e7e1, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(shadowExtent * 10, shadowExtent * 10), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(target.x, -0.05, target.z);
  ground.receiveShadow = true;
  scene.add(ground);

  /* STL files are Z-up; rotate one group so Three.js Y becomes up. */
  const zUp = new THREE.Group();
  zUp.rotation.x = -Math.PI / 2;
  scene.add(zUp);

  const home = { pos: cameraPos.clone(), target: target.clone() };
  resetBtn.addEventListener("click", () => {
    camera.position.copy(home.pos);
    controls.target.copy(home.target);
    controls.update();
  });

  function resize() {
    const w = box.clientWidth || 600;
    const h = box.clientHeight || 380;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box);
  resize();

  return {
    box, status, resetBtn, scene, zUp, camera, controls, renderer,
    setReady() {
      status.hidden = true;
      resetBtn.disabled = false;
    },
    setFailed(message) {
      status.hidden = false;
      status.textContent = message;
    },
    render() {
      controls.update();
      renderer.render(scene, camera);
    },
  };
}

/* Subtle edge lines so the shallow 0.4 mm step between frame and panel reads in the viewer. */
function addEdgeLines(viewer, mesh, panelKey) {
  if (!mesh) return;
  const edges = new THREE.EdgesGeometry(mesh.geometry, 25);
  const lines = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 }));
  lines.userData.panel = panelKey;
  mesh.add(lines);
  viewer.edgeLines.push(lines);
}

async function addStl(viewer, url, material) {
  const loader = new STLLoader();
  const geometry = await loader.loadAsync(url);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  viewer.zUp.add(mesh);
  return mesh;
}

async function initViewers() {
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
    ({ STLLoader } = await import("three/addons/loaders/STLLoader.js"));
    ({ SVGLoader } = await import("three/addons/loaders/SVGLoader.js"));
  } catch (err) {
    console.error(err);
    const msg = "3D previews couldn't load — they need an internet connection for the Three.js library. You can still pick a mark and colours and send feedback below.";
    document.getElementById("caseStatus").textContent = msg;
    document.getElementById("clipStatus").textContent = msg;
    return;
  }
  try {
    await initViewersInner();
  } catch (err) {
    console.error(err);
    const msg = "3D previews aren't available in this browser (WebGL couldn't start). You can still pick a mark and colours and send feedback below.";
    for (const id of ["caseStatus", "clipStatus"]) {
      const el = document.getElementById(id);
      el.hidden = false;
      el.textContent = msg;
    }
  }
}

/*
 * Lid inset: the lid (case_lid_inset.stl) has a large shallow recess that
 * leaves a raised frame about 10 mm wide in the lid colour. A separate
 * drop-in panel in the base colour sits in the recess, its top 0.4 mm below
 * the frame. "Hex" swaps the panel for the hex-textured panel, which keeps a
 * smooth centre for the mark. The mark sits centred on the panel in the
 * accent colour, about 40% of the panel's shorter side.
 */
const LID_FILE = "./assets/models/case_lid_inset.stl";
const PANEL_FILES = { inset: "./assets/models/case_panel.stl", hex: "./assets/models/case_panel_hex.stl" };
const PANEL_TOP = 69.6;
const CASE_MARK_SIZE = 38.5;

function setLidStyle(style) {
  state.lid = style === "hex" ? "hex" : "inset";
  for (const b of els.lidButtons) b.setAttribute("aria-pressed", String(b.dataset.lid === state.lid));
  viewers.case?.setLid(state.lid);
}

/* ---------- Additional storage designs ---------- */
const LIBRARY = [
  {
    id: "sliding",
    parts: [["sliding_box_body", "base"], ["sliding_box_lid", "lid"]],
    mark: { pos: [0, 3.65, 33.65], face: "top", w: 38, h: 30 },
    center: [0, 18, 0], distance: 205,
  },
  {
    id: "gridfinity",
    parts: [["gridfinity_base", "base"], ["gridfinity_baseplate", "lid"], ["gridfinity_accent", "accent"]],
    mark: { pos: [-42, -62.15, 24.10], face: "front", w: 32, h: 19 },
    center: [0, 18, 0], distance: 275,
  },
  {
    id: "caddy",
    parts: [["caddy_body", "base"], ["caddy_baseplate", "lid"], ["caddy_accent", "accent"]],
    mark: { pos: [-21, -62.15, 20.85], face: "front", w: 40, h: 21 },
    center: [0, 16, 0], distance: 295,
  },
  {
    id: "crate",
    parts: [["crate_body", "base"], ["crate_rim", "lid"]],
    mark: { pos: [89.4, 0, 26.7], face: "right", w: 34, h: 26 },
    center: [0, 34, 0], distance: 300, direction: [1.3, 0.85, 0.6],
  },
  {
    id: "drawers",
    parts: [["drawers_base", "base"], ["drawers_lid", "lid"], ["drawers_accent", "accent"]],
    mark: { pos: [69.9, 1.9, 61.45], face: "right", w: 34, h: 34 },
    center: [2, 62, 25], distance: 355, direction: [1.05, 0.9, 1.0],
  },
  {
    id: "stand",
    parts: [["stand_base", "base"], ["stand_lid", "lid"], ["stand_accent", "accent"]],
    mark: { pos: [0, -64.3, 25.5], face: "front", w: 36, h: 16 },
    center: [0, 40, 0], distance: 315, direction: [0.62, 0.72, 1.2],
  },
  {
    id: "stool",
    parts: [["stool_base", "base"], ["stool_lid", "lid"], ["stool_accent", "accent"]],
    mark: { pos: [139.4, 0, 304], face: "right", w: 36, h: 20 },
    center: [0, 170, 0], distance: 780, direction: [0.9, 0.55, 1.15],
  },
  {
    id: "shelf",
    parts: [["shelf_base", "base"], ["shelf_lid", "lid"], ["shelf_accent", "accent"]],
    mark: { pos: [-91.7, -120, 10], face: "front", w: 34, h: 9 },
    center: [0, 150, 0], distance: 760, direction: [0.72, 0.42, 1.15],
  },
];

async function initLibraryViewers() {
  await Promise.all(LIBRARY.map(async (item) => {
    const id = item.id;
    try {
      const target = new THREE.Vector3(...item.center);
      const direction = new THREE.Vector3(...(item.direction || [0.78, 0.85, 1])).normalize();
      const base = createViewer({
        boxId: "box-" + id, statusId: "status-" + id, resetId: "reset-" + id,
        cameraPos: target.clone().addScaledVector(direction, item.distance),
        target, minDistance: 90, maxDistance: 1000, shadowExtent: 190,
      });
      if (id === "drawers" || id === "stand" || id === "stool" || id === "shelf") {
        for (const child of base.scene.children) {
          if (child.isMesh && child.geometry.type === "PlaneGeometry") child.scale.set(3, 3, 1);
        }
      }
      const scheme = activeScheme();
      const holder = new THREE.Group();
      const axes = {
        top: [[1,0,0],[0,1,0],[0,0,1]],
        front: [[1,0,0],[0,0,1],[0,-1,0]],
        right: [[0,1,0],[0,0,1],[1,0,0]],
      }[item.mark.face];
      holder.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(...axes.map((a) => new THREE.Vector3(...a)))
      );
      holder.position.set(...item.mark.pos);
      base.zUp.add(holder);
      const v = {
        ...base,
        markHolder: holder,
        markToken: 0,
        mats: {
          base: plaMaterial(scheme.main),
          lid: plaMaterial(scheme.secondary),
          accent: plaMaterial(scheme.accent),
          mark: plaMaterial(scheme.accent),
        },
        setScheme(sc) {
          applySchemeToMaterial(this.mats.base, sc.main);
          applySchemeToMaterial(this.mats.lid, sc.secondary);
          applySchemeToMaterial(this.mats.accent, sc.accent);
          applySchemeToMaterial(this.mats.mark, sc.accent);
        },
        async setMark(mark) {
          const token = ++this.markToken;
          try {
            const shapes = await loadMarkShapes(mark);
            const bounds = new THREE.Box3();
            for (const shape of shapes) {
              for (const pt of shape.getPoints()) bounds.expandByPoint(new THREE.Vector3(pt.x, pt.y, 0));
            }
            const dim = bounds.getSize(new THREE.Vector3());
            const longest = Math.max(dim.x, dim.y);
            const scale = Math.min(item.mark.w / dim.x, item.mark.h / dim.y);
            const built = await buildMarkMesh(mark, { size: longest * scale, depth: 0.7, material: this.mats.mark });
            if (token !== this.markToken) { clearGroup(built); return; }
            clearGroup(this.markHolder);
            this.markHolder.add(built);
          } catch (err) { console.error(err); }
        },
      };
      viewers[id] = v;
      await Promise.all([
        v.setMark(state.mark),
        ...item.parts.map(([file, role]) => addStl(v, "./assets/models/" + file + ".stl", v.mats[role])),
      ]);
      v.setReady();
    } catch (err) {
      console.error(err);
      const status = document.getElementById("status-" + id);
      status.hidden = false;
      status.textContent = "This model couldn't be loaded. Please check your connection and reload.";
    }
  }));
}

async function initViewersInner() {
  initLibraryViewers();
  /* --- Parametric Field Case --- */
  const caseViewer = createViewer({
    boxId: "caseBox", statusId: "caseStatus", resetId: "resetCase",
    cameraPos: new THREE.Vector3(168, 148, 198),
    target: new THREE.Vector3(0, 30, 2),
    minDistance: 90, maxDistance: 650, shadowExtent: 170,
  });
  viewers.case = {
    ...caseViewer,
    mats: {
      base: plaMaterial(state.scheme.main),
      lid: plaMaterial(state.scheme.secondary),
      latch: plaMaterial(state.scheme.accent),
      mark: plaMaterial(state.scheme.accent),
      inset: plaMaterial(state.scheme.main),
    },
    markHolder: new THREE.Group(),
    markToken: 0,
    panelMeshes: {},
    lidWanted: "inset",
    edgeLines: [],
    setScheme(scheme) {
      applySchemeToMaterial(this.mats.base, scheme.main);
      applySchemeToMaterial(this.mats.lid, scheme.secondary);
      applySchemeToMaterial(this.mats.latch, scheme.accent);
      applySchemeToMaterial(this.mats.mark, scheme.accent);
      applySchemeToMaterial(this.mats.inset, scheme.main);
    },
    setLid(style) {
      this.lidWanted = style;
      for (const [key, mesh] of Object.entries(this.panelMeshes)) mesh.visible = key === style;
      // If the hex panel hasn't loaded yet, keep the plain panel visible.
      if (style === "hex" && !this.panelMeshes.hex && this.panelMeshes.inset) this.panelMeshes.inset.visible = true;
      for (const line of this.edgeLines) line.visible = !line.userData.panel || line.userData.panel === style
        || (style === "hex" && !this.panelMeshes.hex && line.userData.panel === "inset");
    },
    async setMark(mark) {
      const token = (this.markToken += 1);
      try {
        const built = await buildMarkMesh(mark, { size: CASE_MARK_SIZE, depth: 0.6, material: this.mats.mark });
        if (token !== this.markToken) { clearGroup(built); return; }
        clearGroup(this.markHolder);
        this.markHolder.add(built);
      } catch (err) { console.error(err); }
    },
  };
  viewers.case.markHolder.position.set(0, 0, PANEL_TOP);
  viewers.case.zUp.add(viewers.case.markHolder);

  /* --- Desk-Edge Cable Clip --- */
  const clipViewer = createViewer({
    boxId: "clipBox", statusId: "clipStatus", resetId: "resetClip",
    cameraPos: new THREE.Vector3(-42, 54, 50),
    target: new THREE.Vector3(16.6, 15, -9),
    minDistance: 26, maxDistance: 260, shadowExtent: 60,
  });
  const clipBasis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0), /* SVG X -> -Y (STL) */
    new THREE.Vector3(0, 0, 1),  /* SVG Y -> +Z (STL, up) */
    new THREE.Vector3(-1, 0, 0), /* extrusion -> -X (out of the back face) */
  );
  viewers.clip = {
    ...clipViewer,
    mats: {
      body: plaMaterial(state.scheme.main),
      mark: plaMaterial(state.scheme.accent),
    },
    markHolder: new THREE.Group(),
    markToken: 0,
    setScheme(scheme) {
      applySchemeToMaterial(this.mats.body, scheme.main);
      applySchemeToMaterial(this.mats.mark, scheme.accent);
    },
    async setMark(mark) {
      const token = (this.markToken += 1);
      try {
        const built = await buildMarkMesh(mark, { size: 10.5, depth: 0.8, material: this.mats.mark });
        if (token !== this.markToken) { clearGroup(built); return; }
        clearGroup(this.markHolder);
        this.markHolder.add(built);
      } catch (err) { console.error(err); }
    },
  };
  viewers.clip.markHolder.quaternion.setFromRotationMatrix(clipBasis);
  viewers.clip.markHolder.position.set(0.25, 9, 13.35);
  viewers.clip.zUp.add(viewers.clip.markHolder);

  try {
    const [, lidMesh, panelMesh] = await Promise.all([
      addStl(viewers.case, "./assets/models/case_base.stl", viewers.case.mats.base),
      addStl(viewers.case, LID_FILE, viewers.case.mats.lid),
      addStl(viewers.case, PANEL_FILES.inset, viewers.case.mats.inset),
      addStl(viewers.case, "./assets/models/case_latches.stl", viewers.case.mats.latch),
    ]);
    viewers.case.panelMeshes.inset = panelMesh;
    addEdgeLines(viewers.case, lidMesh, null);
    addEdgeLines(viewers.case, panelMesh, "inset");
    viewers.case.setLid(state.lid);
    // Hex panel loads in the background; the toggle switches to it once ready.
    addStl(viewers.case, PANEL_FILES.hex, viewers.case.mats.inset)
      .then((mesh) => {
        viewers.case.panelMeshes.hex = mesh;
        addEdgeLines(viewers.case, mesh, "hex");
        viewers.case.setLid(viewers.case.lidWanted);
      })
      .catch((err) => console.error("Hex panel failed to load", err));
    viewers.case.setReady();
  } catch (err) {
    console.error(err);
    viewers.case.setFailed("The field case model couldn't be loaded. Please check your connection and reload.");
  }
  try {
    await addStl(viewers.clip, "./assets/models/cable_clip.stl", viewers.clip.mats.body);
    viewers.clip.setReady();
  } catch (err) {
    console.error(err);
    viewers.clip.setFailed("The cable clip model couldn't be loaded. Please check your connection and reload.");
  }

  viewers.case.setScheme(activeScheme());
  viewers.clip.setScheme(activeScheme());
  viewers.case.setMark(state.mark);
  viewers.clip.setMark(state.mark);

  function loop() {
    requestAnimationFrame(loop);
    for (const viewer of Object.values(viewers)) {
      if (!viewer) continue;
      const rect = viewer.box.getBoundingClientRect();
      if (rect.bottom >= 0 && rect.top <= window.innerHeight) viewer.render();
    }
  }
  loop();
}

/* ---------- boot ---------- */
async function boot() {
  try {
    const [colorsRes, marksRes] = await Promise.all([fetch("./colors.json?v=gluon-v2"), fetch("./marks.json?v=gluon-v2")]);
    if (!colorsRes.ok || !marksRes.ok) throw new Error("Data files failed to load");
    const colors = await colorsRes.json();
    const marksData = await marksRes.json();
    state.schemes = colors.schemes;
    state.marks = marksData.marks;
    if (!state.schemes?.length || !state.marks?.length) throw new Error("Empty picker data");
  } catch (err) {
    console.error(err);
    els.now.textContent = "Couldn't load the marks and colour schemes. Please reload the page.";
    return;
  }

  buildFormSelects();
  buildStars();
  renderMarkPicker();
  renderSchemePicker();

  const params = new URLSearchParams(location.search);
  const initialMark = markById(params.get("mark"))?.id || markById("meteorite-s2")?.id || state.marks[0].id;
  const initialScheme = schemeById(params.get("scheme"))?.id || schemeById("heritage-leather")?.id || state.schemes[0].id;
  selectCombo(initialMark, initialScheme, false);

  for (const b of els.lidButtons) {
    b.addEventListener("click", () => setLidStyle(b.dataset.lid));
  }

  els.form.addEventListener("submit", onSubmit);
  document.getElementById("swapColors").addEventListener("click", () => {
    state.colorRotation = (state.colorRotation + 1) % 3;
    updateSwatches();
    for (const viewer of Object.values(viewers)) viewer?.setScheme(activeScheme());
    document.getElementById("swapStatus").textContent = (state.colorRotation + 1) + " / 3";
  });
  els.copy.addEventListener("click", onCopy);

  initViewers();
}

boot();

