import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { WorkGraph } from "@/lib/work-graph";

/**
 * The work graph in WebGL. Plain three.js, loaded lazily by GraphStage.
 *
 *  - Projects: instanced icosahedra with a hand-written rim/hemisphere shader.
 *  - Tools: round points sized by how many projects share them.
 *  - Edges: hairlines; the focused project's edges light in the accent.
 *  - Packets: points that run tool -> project along every edge, computed
 *    entirely in the vertex shader from one time uniform.
 *  - Depth: every shader fades with view depth, so the far side recedes.
 *  - Bloom (UnrealBloomPass) only in dark mode, where light can glow.
 *
 * The camera never cuts: it eases between an overview (the graph slowly
 * turning, tilted by the pointer) and a close orbit of the focused project.
 */

export type Palette = { ink: string; field: string; accent: string; paper: string; dark: boolean };

export type SceneApi = {
  setFocus(index: number | null): void;
  setHover(index: number | null): void;
  setPointer(x: number, y: number): void;
  /** Set the graph spinning (radians per second), e.g. from a swipe. */
  nudge(velocity: number): void;
  setStrength(value: number): void;
  setPalette(p: Palette): void;
  setRunning(running: boolean): void;
  resize(width: number, height: number): void;
  pick(clientX: number, clientY: number): number | null;
  screen(index: number): { x: number; y: number; z: number };
  /** Screen positions of the tools a project uses. */
  toolsOf(index: number): { label: string; x: number; y: number; z: number }[];
  onFrame(fn: () => void): void;
  dispose(): void;
};

const PROJECT_R = 0.2;

const depthFade = /* glsl */ `
  float depthFade(float viewZ) {
    // Far side fades towards the page; anything that drifts right up to
    // the lens fades too, so a close fly-by never fills the screen.
    float far = clamp(1.0 - (viewZ - uNear) / (uFar - uNear), 0.12, 1.0);
    return far * smoothstep(2.5, 6.0, viewZ);
  }
`;

export function createScene(
  canvas: HTMLCanvasElement,
  graph: WorkGraph,
  palette: Palette,
  opts: { reduced: boolean; compact?: boolean },
): SceneApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const world = new THREE.Group();
  scene.add(world);

  const projects = graph.nodes.map((n, i) => ({ n, i })).filter(({ n }) => n.kind === "project");
  const projectIndex = new Map(projects.map(({ i }, k) => [i, k]));

  const shared = {
    uTime: { value: 0 },
    uStrength: { value: 0.5 },
    uNear: { value: 14 },
    uFar: { value: 30 },
    uInk: { value: new THREE.Color() },
    uField: { value: new THREE.Color() },
    uAccent: { value: new THREE.Color() },
    uPaper: { value: new THREE.Color() },
    uDark: { value: 0 },
    /** 1 while a project is focused: the others recede. */
    uDim: { value: 0 },
    uPixel: { value: renderer.getPixelRatio() },
  };

  // ---------- Projects ----------
  const sphere = new THREE.IcosahedronGeometry(PROJECT_R, 3);
  const projFocus = new Float32Array(projects.length);
  sphere.setAttribute("aFocus", new THREE.InstancedBufferAttribute(projFocus, 1));
  const projMat = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    vertexShader: /* glsl */ `
      attribute float aFocus;
      varying vec3 vN; varying vec3 vView; varying float vZ; varying float vFocus;
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position * (1.0 + aFocus * 0.7), 1.0);
        vec4 mv = viewMatrix * wp;
        vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vView = -mv.xyz; vZ = -mv.z; vFocus = aFocus;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk; uniform vec3 uAccent; uniform vec3 uPaper; uniform vec3 uField; uniform float uStrength; uniform float uDark;
      uniform float uDim; uniform float uNear; uniform float uFar;
      varying vec3 vN; varying vec3 vView; varying float vZ; varying float vFocus;
      ${depthFade}
      void main() {
        vec3 n = normalize(vN); vec3 v = normalize(vView);
        vec3 l = normalize(vec3(-0.45, 0.75, 0.55));
        float diff = max(dot(n, l), 0.0);
        float spec = pow(max(dot(n, normalize(l + v)), 0.0), 48.0);
        float rim = pow(1.0 - max(dot(n, v), 0.0), 2.4);
        float recede = uDim * (1.0 - vFocus);
        vec3 base = mix(mix(uInk, uField, recede * 0.75), uAccent, vFocus);
        // Light theme: a glossy ink bead, lit from top-left, with a paper
        // rim so it separates from the page. Dark theme: the rim glows.
        // The accent keeps its saturation: lit less deeply than ink.
        vec3 light = base * (mix(0.38, 0.72, vFocus) + mix(0.62, 0.38, vFocus) * diff) + vec3(spec) * 0.55 + uPaper * rim * 0.35;
        vec3 dark = base * (0.25 + 0.55 * diff) + vec3(spec) * 0.6 + base * rim * 1.8;
        vec3 lit = mix(light, dark, uDark);
        float a = depthFade(vZ) * mix(clamp(uStrength * 1.6, 0.0, 1.0), 1.0, vFocus) * (1.0 - recede * 0.45);
        gl_FragColor = vec4(lit, a);
      }`,
  });
  const projMesh = new THREE.InstancedMesh(sphere, projMat, projects.length);
  const m4 = new THREE.Matrix4();
  projects.forEach(({ n }, k) => projMesh.setMatrixAt(k, m4.makeTranslation(...n.pos)));
  projMesh.instanceMatrix.needsUpdate = true;
  world.add(projMesh);

  // ---------- Tools ----------
  const tools = graph.nodes.map((n, i) => ({ n, i })).filter(({ n }) => n.kind === "tech");
  const toolPos = new Float32Array(tools.length * 3);
  const toolSize = new Float32Array(tools.length);
  const toolHi = new Float32Array(tools.length);
  const toolIndex = new Map<number, number>();
  tools.forEach(({ n, i }, k) => {
    toolPos.set(n.pos, k * 3);
    toolSize[k] = n.weight > 1 ? 7 + n.weight * 2.2 : 5;
    toolIndex.set(i, k);
  });
  const toolGeo = new THREE.BufferGeometry();
  toolGeo.setAttribute("position", new THREE.BufferAttribute(toolPos, 3));
  toolGeo.setAttribute("aSize", new THREE.BufferAttribute(toolSize, 1));
  toolGeo.setAttribute("aHi", new THREE.BufferAttribute(toolHi, 1));
  const toolMat = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aHi;
      uniform float uPixel;
      varying float vZ; varying float vHi; varying float vHub;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vZ = -mv.z; vHi = aHi; vHub = step(6.0, aSize);
        gl_PointSize = aSize * (1.0 + aHi * 0.5) * uPixel * (18.0 / vZ);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk; uniform vec3 uField; uniform vec3 uAccent; uniform float uStrength;
      uniform float uNear; uniform float uFar;
      varying float vZ; varying float vHi; varying float vHub;
      ${depthFade}
      void main() {
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        if (d > 0.5) discard;
        // Hubs (shared tools) are rings; single-use tools are dots.
        float disc = smoothstep(0.5, 0.42, d);
        float ring = disc * smoothstep(0.24, 0.32, d);
        float shape = mix(disc, max(ring, smoothstep(0.14, 0.08, d)), vHub);
        vec3 col = mix(mix(uField, uInk, vHub * 0.6), uAccent, vHi);
        float a = shape * depthFade(vZ) * mix(uStrength * 0.9, 1.0, vHi);
        gl_FragColor = vec4(col, a);
      }`,
  });
  world.add(new THREE.Points(toolGeo, toolMat));

  // ---------- Edges ----------
  const E = graph.edges.length;
  const edgePos = new Float32Array(E * 6);
  const edgeHi = new Float32Array(E * 2);
  const edgeEnd = new Float32Array(E * 2);
  graph.edges.forEach(([a, b], e) => {
    edgePos.set(graph.nodes[a].pos, e * 6);
    edgePos.set(graph.nodes[b].pos, e * 6 + 3);
    edgeEnd[e * 2] = 0;
    edgeEnd[e * 2 + 1] = 1;
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute("aHi", new THREE.BufferAttribute(edgeHi, 1));
  edgeGeo.setAttribute("aEnd", new THREE.BufferAttribute(edgeEnd, 1));
  const edgeMat = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aHi; attribute float aEnd;
      varying float vZ; varying float vHi; varying float vEnd;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vZ = -mv.z; vHi = aHi; vEnd = aEnd;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uField; uniform vec3 uAccent; uniform float uStrength; uniform float uDark;
      uniform float uNear; uniform float uFar;
      varying float vZ; varying float vHi; varying float vEnd;
      ${depthFade}
      void main() {
        vec3 col = mix(uField, uAccent, vHi);
        float base = mix(0.32, 0.22, uDark) * uStrength;
        float a = mix(base, 0.85, vHi) * depthFade(vZ);
        gl_FragColor = vec4(col, a);
      }`,
  });
  world.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // ---------- Packets: tool -> project ----------
  const PER_EDGE = 2;
  const P = E * PER_EDGE;
  const pFrom = new Float32Array(P * 3);
  const pTo = new Float32Array(P * 3);
  const pPhase = new Float32Array(P);
  const pHi = new Float32Array(P);
  const pSeed = new Float32Array(P);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  graph.edges.forEach(([a, b], e) => {
    for (let k = 0; k < PER_EDGE; k++) {
      const q = e * PER_EDGE + k;
      pFrom.set(graph.nodes[b].pos, q * 3);
      pTo.set(graph.nodes[a].pos, q * 3);
      pPhase[q] = rnd();
      pSeed[q] = 0.12 + rnd() * 0.16;
    }
  });
  const packetGeo = new THREE.BufferGeometry();
  packetGeo.setAttribute("position", new THREE.BufferAttribute(pFrom, 3));
  packetGeo.setAttribute("aTo", new THREE.BufferAttribute(pTo, 3));
  packetGeo.setAttribute("aPhase", new THREE.BufferAttribute(pPhase, 1));
  packetGeo.setAttribute("aSpeed", new THREE.BufferAttribute(pSeed, 1));
  packetGeo.setAttribute("aHi", new THREE.BufferAttribute(pHi, 1));
  packetGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
  const packetMat = new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aTo; attribute float aPhase; attribute float aSpeed; attribute float aHi;
      uniform float uTime; uniform float uPixel;
      varying float vZ; varying float vHi; varying float vT;
      void main() {
        float speed = aSpeed * (1.0 + aHi * 1.6);
        float t = fract(aPhase + uTime * speed);
        // Ease into the project, like a packet arriving.
        float e = t * t * (3.0 - 2.0 * t);
        vec4 mv = modelViewMatrix * vec4(mix(position, aTo, e), 1.0);
        vZ = -mv.z; vHi = aHi; vT = t;
        gl_PointSize = (3.0 + aHi * 3.0) * uPixel * (18.0 / vZ);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent; uniform vec3 uField; uniform float uStrength;
      uniform float uNear; uniform float uFar;
      varying float vZ; varying float vHi; varying float vT;
      ${depthFade}
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float fade = sin(3.14159 * vT);
        vec3 col = mix(mix(uField, uAccent, 0.55), uAccent, vHi);
        float a = smoothstep(0.5, 0.15, d) * fade * depthFade(vZ) * mix(uStrength * 0.8, 1.0, vHi);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const packets = new THREE.Points(packetGeo, packetMat);
  packets.visible = !opts.reduced;
  world.add(packets);

  // ---------- Post ----------
  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  function buildComposer(dark: boolean) {
    composer?.dispose();
    composer = null;
    bloom = null;
    if (!dark) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.55, 0.5, 0.25);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    composer.setSize(size.w, size.h);
  }

  // ---------- State ----------
  const size = { w: 1, h: 1 };
  const pointer = new THREE.Vector2();
  const pointerEased = new THREE.Vector2();
  // Compact (phones): further back and centred, an atmosphere behind the hero.
  const overviewZ = opts.compact ? 24 : 17.5;
  const camPos = new THREE.Vector3(0, 0, overviewZ);
  const camLook = new THREE.Vector3();
  const goalPos = new THREE.Vector3();
  const goalLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let focus: number | null = null;
  let hover: number | null = null;
  let strength = 0.5;
  let strengthGoal = 0.5;
  let spin = 0;
  let spinVel = 0;
  let viewShift = 0.2;
  let running = true;
  let raf = 0;
  let last = performance.now();
  let frameFn: (() => void) | null = null;
  let rendered = false;
  const projGoal = new Float32Array(projects.length);
  const edgeGoal = new Float32Array(E);
  const toolGoal = new Float32Array(tools.length);
  const edgeCurrent = new Float32Array(E);

  function applyPalette(p: Palette) {
    shared.uInk.value.set(p.ink);
    shared.uField.value.set(p.field);
    shared.uAccent.value.set(p.accent);
    shared.uPaper.value.set(p.paper);
    shared.uDark.value = p.dark ? 1 : 0;
    // Bloom runs several full-screen passes, so its buffer is kept smaller (smaller still on phones).
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, p.dark ? (opts.compact ? 1.25 : 1.5) : opts.compact ? 1.5 : 2));
    shared.uPixel.value = renderer.getPixelRatio();
    renderer.setSize(size.w, size.h, false);
    // Normal blending on paper; additive in the dark so light accumulates.
    const blend = p.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    packetMat.blending = blend;
    toolMat.blending = blend;
    packetMat.needsUpdate = toolMat.needsUpdate = true;
    buildComposer(p.dark);
  }

  function updateGoals() {
    const active = focus ?? hover;
    projGoal.fill(0);
    edgeGoal.fill(0);
    toolGoal.fill(0);
    if (active === null) return;
    const k = projectIndex.get(projects[active]?.i ?? -1);
    if (k === undefined) return;
    projGoal[k] = 1;
    const nodeIdx = projects[active].i;
    graph.edges.forEach(([a, b], e) => {
      if (a === nodeIdx) {
        edgeGoal[e] = 1;
        const t = toolIndex.get(b);
        if (t !== undefined) toolGoal[t] = 1;
      }
    });
  }

  function ease(current: Float32Array, goal: Float32Array, k: number) {
    let moved = false;
    for (let i = 0; i < current.length; i++) {
      const d = goal[i] - current[i];
      if (Math.abs(d) > 0.001) {
        current[i] += d * k;
        moved = true;
      } else current[i] = goal[i];
    }
    return moved;
  }

  function worldOf(index: number, out: THREE.Vector3) {
    return world.localToWorld(out.set(...graph.nodes[projects[index].i].pos));
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const k = opts.reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    const kFast = opts.reduced ? 1 : 1 - Math.exp(-dt * 6);

    shared.uTime.value += dt;
    pointerEased.lerp(pointer, kFast);
    strength += (strengthGoal - strength) * k;
    shared.uStrength.value = strength;
    shared.uDim.value += ((focus === null ? 0 : 1) - shared.uDim.value) * k;

    // Overview: slow turn plus pointer tilt. Focus: the turn holds still.
    if (focus === null && !opts.reduced) spin += dt * 0.06;
    // A finger swipe throws the graph round; it coasts to a stop.
    spin += spinVel * dt;
    spinVel *= Math.exp(-dt * 2.5);
    if (Math.abs(spinVel) < 1e-3) spinVel = 0;
    world.rotation.y = spin + pointerEased.x * 0.35;
    world.rotation.x = -pointerEased.y * 0.22;

    if (focus === null) {
      goalLook.set(0, 0, 0);
      goalPos.set(0, 0.4, overviewZ);
    } else {
      worldOf(focus, goalLook);
      tmp.set(pointerEased.x * 1.6, 1.0 + pointerEased.y * 0.9, 11.5);
      goalPos.copy(goalLook).add(tmp);
    }
    camPos.lerp(goalPos, k);
    camLook.lerp(goalLook, k);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    shared.uNear.value = camPos.distanceTo(camLook) - 4.5;
    shared.uFar.value = camPos.distanceTo(camLook) + 6;

    let dirty = ease(projFocus, projGoal, kFast);
    if (dirty) (sphere.getAttribute("aFocus") as THREE.InstancedBufferAttribute).needsUpdate = true;
    const edgeMoved = ease(edgeCurrent, edgeGoal, kFast);
    if (edgeMoved) {
      for (let e = 0; e < E; e++) {
        edgeHi[e * 2] = edgeHi[e * 2 + 1] = edgeCurrent[e];
        for (let q = 0; q < PER_EDGE; q++) pHi[e * PER_EDGE + q] = edgeCurrent[e];
      }
      edgeGeo.getAttribute("aHi").needsUpdate = true;
      packetGeo.getAttribute("aHi").needsUpdate = true;
    }
    const toolMoved = ease(toolHi, toolGoal, kFast);
    if (toolMoved) toolGeo.getAttribute("aHi").needsUpdate = true;
    dirty = dirty || toolMoved;

    const still =
      opts.reduced &&
      spinVel === 0 &&
      !dirty &&
      !edgeMoved &&
      camPos.distanceToSquared(goalPos) < 1e-6 &&
      Math.abs(strengthGoal - strength) < 1e-3 &&
      pointerEased.distanceToSquared(pointer) < 1e-6;
    if (still && rendered) return;
    rendered = true;
    if (composer) composer.render();
    else renderer.render(scene, camera);
    frameFn?.();
  }
  function applyView() {
    camera.aspect = size.w / size.h;
    // Shift the projection so the graph sits right of centre, leaving the
    // left of the screen to the text.
    camera.setViewOffset(size.w, size.h, -size.w * viewShift, 0, size.w, size.h);
    camera.updateProjectionMatrix();
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const api: SceneApi = {
    setFocus(index) {
      focus = index;
      rendered = false;
      updateGoals();
    },
    setHover(index) {
      if (hover === index) return;
      hover = index;
      rendered = false;
      updateGoals();
    },
    nudge(velocity) {
      spinVel = Math.max(-4, Math.min(4, velocity));
      rendered = false;
    },
    setPointer(x, y) {
      pointer.set(x, y);
    },
    setStrength(value) {
      strengthGoal = value;
    },
    setPalette(p) {
      applyPalette(p);
      rendered = false;
    },
    setRunning(next) {
      if (next === running) return;
      running = next;
      if (running) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else cancelAnimationFrame(raf);
    },
    resize(width, height) {
      size.w = Math.max(1, width);
      size.h = Math.max(1, height);
      viewShift = opts.compact ? 0 : 0.22;
      renderer.setSize(size.w, size.h, false);
      composer?.setSize(size.w, size.h);
      rendered = false;
      bloom?.setSize(size.w, size.h);
      applyView();
    },
    pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      // Generous hit radius: the beads are small.
      let best: number | null = null;
      let bestD = Infinity;
      projects.forEach((_, k) => {
        worldOf(k, tmp);
        const d = raycaster.ray.distanceSqToPoint(tmp);
        if (d < (PROJECT_R * 2.2) ** 2 && d < bestD) {
          bestD = d;
          best = k;
        }
      });
      return best;
    },
    screen(index) {
      worldOf(index, tmp).project(camera);
      return { x: (tmp.x * 0.5 + 0.5) * size.w, y: (-tmp.y * 0.5 + 0.5) * size.h, z: tmp.z };
    },
    toolsOf(index) {
      const nodeIdx = projects[index]?.i;
      if (nodeIdx === undefined) return [];
      return graph.edges
        .filter(([a]) => a === nodeIdx)
        .map(([, b]) => {
          world.localToWorld(tmp.set(...graph.nodes[b].pos)).project(camera);
          return {
            label: graph.nodes[b].label,
            x: (tmp.x * 0.5 + 0.5) * size.w,
            y: (-tmp.y * 0.5 + 0.5) * size.h,
            z: tmp.z,
          };
        });
    },
    onFrame(fn) {
      frameFn = fn;
    },
    dispose() {
      cancelAnimationFrame(raf);
      composer?.dispose();
      [sphere, toolGeo, edgeGeo, packetGeo].forEach((g) => g.dispose());
      [projMat, toolMat, edgeMat, packetMat].forEach((m) => m.dispose());
      projMesh.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  applyPalette(palette);
  raf = requestAnimationFrame(frame);
  return api;
}
