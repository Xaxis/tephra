/**
 * The 3D field. A caldera seen from above at an angle: strata as rings, domains as wedges, every
 * node a basalt column whose height is its exposure. Dependencies are channels on the ground that
 * carry embers outward; isochrons (lines of equal arrival time) spread across the ground as the
 * break propagates, and an ash plume rises from the broken primitives.
 *
 * Drawn with plain three.js and a few small shaders so it stays light enough for phones and for a
 * software renderer. With reduced motion there are no particles and frames are drawn on demand;
 * the canvas carries data-idle="1" once a still frame is settled (screenshots wait for it).
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Object3D,
  PerspectiveCamera,
  Points,
  Raycaster,
  RGBAFormat,
  RingGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { burnOf, nodeColor, type Palette, type RGB, readPalette } from "../../lib/color";
import { RADII } from "../../lib/layout";
import { at, type FieldGraph, type FieldRun } from "./types";

const EXTENT = 7.9;
const TEX = 192;
const MAX_H = 1.7;
const RING_WIDTH = [0.17, 0.19, 0.2, 0.21, 0.25, 0.29];
const SEGMENTS = 14;
const PARTICLES = 700;
const PLUME = 260;

export interface EngineOptions {
  reducedMotion: boolean;
  onPick?: (index: number | null) => void;
  onHover?: (index: number | null) => void;
  /** Called after each drawn frame, for the label overlay. */
  onFrame?: () => void;
}

const GROUND_VERT = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GROUND_FRAG = /* glsl */ `
uniform sampler2D uField;
uniform float uMonth;
uniform float uExtent;
uniform vec3 uGround;
uniform vec3 uLine;
uniform vec3 uAsh;
uniform vec3 uEmber;
uniform vec3 uViolet;
uniform float uRadii[6];
uniform float uWedges[5];
uniform float uDark;
varying vec2 vPos;

float lineAt(float v, float target, float w) {
  float d = abs(v - target);
  float fw = fwidth(v) * w;
  return 1.0 - smoothstep(0.0, fw, d);
}

void main() {
  vec2 p = vPos;
  float r = length(p);
  if (r > uExtent) discard;
  vec2 uv = vec2(p.x, -p.y) / (2.0 * uExtent) + 0.5;
  vec4 f = texture2D(uField, uv);
  float arrival = f.r * 121.0;
  float peak = f.g;
  float auth = f.b;
  vec3 col = uGround;
  // Strata: faint bands between ring radii.
  float band = 0.0;
  for (int i = 0; i < 6; i++) band += lineAt(r, uRadii[i], 1.2) * 0.5;
  // Wedge dividers, fading toward the vent.
  float theta = atan(p.y, p.x);
  for (int i = 0; i < 5; i++) {
    float d = abs(sin(theta - uWedges[i])) * r;
    float on = cos(theta - uWedges[i]) > 0.0 ? 1.0 : 0.0;
    band += on * (1.0 - smoothstep(0.0, fwidth(d) * 1.2, d)) * smoothstep(1.4, 3.0, r) * 0.45;
  }
  col = mix(col, uLine, clamp(band, 0.0, 1.0));
  // Ashfall: ground the fallout has reached by now, tinted by what failed there.
  float reached = step(arrival, uMonth) * step(arrival, 120.5);
  vec3 ash = mix(uAsh, mix(uEmber, uViolet, auth), 0.35 + 0.35 * peak);
  col = mix(col, ash, reached * (0.1 + 0.32 * peak) * (uDark > 0.5 ? 1.0 : 0.8));
  // Isochrons: contour lines at fixed delays, drawn where fallout has passed.
  float iso = 0.0;
  iso += lineAt(arrival, 1.0, 1.0);
  iso += lineAt(arrival, 3.0, 1.0);
  iso += lineAt(arrival, 6.0, 1.0);
  iso += lineAt(arrival, 12.0, 1.0);
  iso += lineAt(arrival, 24.0, 1.0);
  iso += lineAt(arrival, 48.0, 1.0);
  iso += lineAt(arrival, 96.0, 1.0);
  col = mix(col, mix(uAsh, uEmber, 0.4), clamp(iso, 0.0, 1.0) * reached * 0.55);
  // The moving front: where fallout is arriving right now.
  float front = lineAt(arrival, uMonth, 2.2) * step(arrival, 120.5) * step(0.05, uMonth);
  col = mix(col, uEmber, front * 0.85);
  // Vignette toward the rim.
  col = mix(col, uGround * 0.85, smoothstep(uExtent * 0.86, uExtent, r));
  gl_FragColor = vec4(col, 1.0);
}`;

const COLUMN_VERT = /* glsl */ `
attribute vec3 aColor;
attribute float aHeat;
varying vec3 vColor;
varying vec3 vNormal;
varying float vHeat;
varying float vY;
void main() {
  vColor = aColor;
  vHeat = aHeat;
  vNormal = normalize(mat3(instanceMatrix) * normal);
  vec4 world = instanceMatrix * vec4(position, 1.0);
  vY = position.y;
  gl_Position = projectionMatrix * modelViewMatrix * world;
}`;

const COLUMN_FRAG = /* glsl */ `
uniform float uDark;
varying vec3 vColor;
varying vec3 vNormal;
varying float vHeat;
varying float vY;
void main() {
  vec3 n = normalize(vNormal);
  vec3 L = normalize(vec3(-0.4, 0.85, 0.35));
  float diff = max(dot(n, L), 0.0);
  float top = step(0.6, n.y);
  float light = 0.42 + 0.5 * diff + top * 0.18;
  vec3 c = vColor * light;
  // Hot columns glow from within, brightest at the top.
  c += vColor * vHeat * (0.25 + 0.55 * vY) * (uDark > 0.5 ? 0.9 : 0.35);
  gl_FragColor = vec4(c, 1.0);
}`;

const POINT_VERT = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aAlpha;
varying vec3 vColor;
varying float vAlpha;
uniform float uScale;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.0, r);
  gl_FragColor = vec4(vColor, a * a * vAlpha);
}`;

interface Curve {
  ax: number;
  az: number;
  cx: number;
  cy: number;
  cz: number;
  bx: number;
  bz: number;
}

function bezier(c: Curve, t: number, out: Vector3) {
  const u = 1 - t;
  out.set(
    u * u * c.ax + 2 * u * t * c.cx + t * t * c.bx,
    2 * u * t * c.cy + 0.02,
    u * u * c.az + 2 * u * t * c.cz + t * t * c.bz,
  );
  return out;
}

export class FieldEngine {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  camera: PerspectiveCamera;
  private controls: OrbitControls;
  private palette: Palette;
  private opts: EngineOptions;
  private graph: FieldGraph | null = null;
  private run: FieldRun | null = null;
  private month = 0;
  private selected: number | null = null;
  private hovered: number | null = null;
  private frame = 0;
  private lastTime = 0;
  private disposed = false;
  private visible = true;

  private ground: Mesh<CircleGeometry, ShaderMaterial>;
  private fieldTex: DataTexture;
  private columns: InstancedMesh<CylinderGeometry, ShaderMaterial> | null = null;
  private ghosts: InstancedMesh<CylinderGeometry, MeshBasicMaterial> | null = null;
  private edgeLines: LineSegments | null = null;
  private curves: Curve[] = [];
  private particles: Points | null = null;
  private pState: { edge: number; t: number; speed: number }[] = [];
  private plume: Points | null = null;
  private plumeState: { origin: number; t: number; life: number; dx: number; dz: number }[] = [];
  private selRing: Mesh<RingGeometry, MeshBasicMaterial>;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private tmp = new Object3D();
  private v3 = new Vector3();
  private edgeIntensity = new Float32Array(0);
  private down: { x: number; y: number } | null = null;

  constructor(canvas: HTMLCanvasElement, opts: EngineOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.palette = readPalette();
    this.camera = new PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.position.set(0, 13.2, 10.4);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !opts.reducedMotion;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = 1.28;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 0.8;
    this.controls.target.set(0, 0, 0.2);
    this.controls.autoRotate = !opts.reducedMotion;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.addEventListener("change", () => {
      if (opts.reducedMotion) this.requestFrame();
    });
    this.controls.addEventListener("start", () => {
      this.controls.autoRotate = false;
    });

    const data = new Uint8Array(TEX * TEX * 4);
    this.fieldTex = new DataTexture(data, TEX, TEX, RGBAFormat, UnsignedByteType);
    this.fieldTex.magFilter = LinearFilter;
    this.fieldTex.minFilter = LinearFilter;
    this.fieldTex.needsUpdate = true;
    const groundMat = new ShaderMaterial({
      vertexShader: GROUND_VERT,
      fragmentShader: GROUND_FRAG,
      uniforms: {
        uField: { value: this.fieldTex },
        uMonth: { value: 0 },
        uExtent: { value: EXTENT },
        uGround: { value: new Color() },
        uLine: { value: new Color() },
        uAsh: { value: new Color() },
        uEmber: { value: new Color() },
        uViolet: { value: new Color() },
        uRadii: { value: [...RADII] },
        uWedges: { value: [0, 0, 0, 0, 0] },
        uDark: { value: 1 },
      },
      side: DoubleSide,
    });
    this.ground = new Mesh(new CircleGeometry(EXTENT, 160), groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground);

    this.selRing = new Mesh(
      new RingGeometry(0.32, 0.38, 48),
      new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: DoubleSide }),
    );
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.position.y = 0.012;
    this.selRing.visible = false;
    this.scene.add(this.selRing);

    this.applyPalette();
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    this.resize();
  }

  // ---------------------------------------------------------------------------------------------

  private applyPalette() {
    const p = this.palette;
    const u = this.ground.material.uniforms;
    const lift = p.dark ? 0.035 : -0.03;
    const set = (name: string, c: RGB) => (u[name]?.value as Color | undefined)?.setRGB(...c);
    set("uGround", [p.ground[0] + lift, p.ground[1] + lift, p.ground[2] + lift]);
    set("uLine", p.line);
    set("uAsh", p.dark ? [0.62, 0.58, 0.54] : [0.55, 0.5, 0.44]);
    set("uEmber", p.ember);
    set("uViolet", p.lightning);
    if (u.uDark) u.uDark.value = p.dark ? 1 : 0;
    if (this.columns) {
      const cu = this.columns.material.uniforms;
      if (cu.uDark) cu.uDark.value = p.dark ? 1 : 0;
    }
    this.selRing.material.color.setRGB(...p.ink);
  }

  setTheme() {
    this.palette = readPalette();
    this.applyPalette();
    this.updateDynamic();
    this.requestFrame();
  }

  setGraph(graph: FieldGraph) {
    this.graph = graph;
    const u = this.ground.material.uniforms;
    if (u.uWedges) u.uWedges.value = graph.wedges.map((w) => -w.start);

    // Columns and their remediation ghosts.
    if (this.columns) {
      this.scene.remove(this.columns);
      this.columns.geometry.dispose();
    }
    if (this.ghosts) {
      this.scene.remove(this.ghosts);
      this.ghosts.geometry.dispose();
    }
    const n = graph.nodes.length;
    const geo = new CylinderGeometry(1, 1, 1, 6, 1);
    geo.translate(0, 0.5, 0);
    geo.setAttribute("aColor", new InstancedBufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aHeat", new InstancedBufferAttribute(new Float32Array(n), 1));
    const mat = new ShaderMaterial({
      vertexShader: COLUMN_VERT,
      fragmentShader: COLUMN_FRAG,
      uniforms: { uDark: { value: this.palette.dark ? 1 : 0 } },
    });
    this.columns = new InstancedMesh(geo, mat, n);
    this.columns.instanceMatrix.setUsage(DynamicDrawUsage);
    this.scene.add(this.columns);
    const ghostGeo = new CylinderGeometry(1, 1, 1, 6, 1, true);
    ghostGeo.translate(0, 0.5, 0);
    this.ghosts = new InstancedMesh(
      ghostGeo,
      new MeshBasicMaterial({
        color: new Color(...this.palette.pumice),
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: DoubleSide,
      }),
      n,
    );
    this.ghosts.instanceMatrix.setUsage(DynamicDrawUsage);
    this.scene.add(this.ghosts);

    // Edges as low arcs over the ground.
    if (this.edgeLines) {
      this.scene.remove(this.edgeLines);
      this.edgeLines.geometry.dispose();
    }
    this.curves = graph.edges.map((e) => {
      const a = graph.nodes[e.from];
      const b = graph.nodes[e.to];
      if (!a || !b) return { ax: 0, az: 0, cx: 0, cy: 0, cz: 0, bx: 0, bz: 0 };
      const mx = (a.x + b.x) / 2;
      const mz = (a.z + b.z) / 2;
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      return { ax: a.x, az: a.z, cx: mx, cy: 0.08 + d * 0.09, cz: mz, bx: b.x, bz: b.z };
    });
    const segs = graph.edges.length * SEGMENTS;
    const pos = new Float32Array(segs * 2 * 3);
    const col = new Float32Array(segs * 2 * 4);
    const p = new Vector3();
    this.curves.forEach((c, i) => {
      for (let s = 0; s < SEGMENTS; s++) {
        for (const [k, t] of [
          [0, s / SEGMENTS],
          [1, (s + 1) / SEGMENTS],
        ] as const) {
          bezier(c, t, p);
          const o = ((i * SEGMENTS + s) * 2 + k) * 3;
          pos[o] = p.x;
          pos[o + 1] = p.y;
          pos[o + 2] = p.z;
        }
      }
    });
    const eg = new BufferGeometry();
    eg.setAttribute("position", new BufferAttribute(pos, 3));
    eg.setAttribute("color", new BufferAttribute(col, 4).setUsage(DynamicDrawUsage));
    this.edgeLines = new LineSegments(
      eg,
      new ShaderMaterial({
        vertexShader: `attribute vec4 color; varying vec4 vC; void main(){ vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `varying vec4 vC; void main(){ gl_FragColor = vC; }`,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.edgeLines.renderOrder = 1;
    this.scene.add(this.edgeLines);
    this.edgeIntensity = new Float32Array(graph.edges.length);

    // Particles and plume.
    if (!this.opts.reducedMotion) {
      this.particles = this.makePoints(PARTICLES, AdditiveBlending);
      this.pState = Array.from({ length: PARTICLES }, () => ({
        edge: -1,
        t: Math.random(),
        speed: 0,
      }));
      this.plume = this.makePoints(PLUME, this.palette.dark ? AdditiveBlending : NormalBlending);
      this.plumeState = Array.from({ length: PLUME }, () => ({
        origin: -1,
        t: 0,
        life: 0,
        dx: 0,
        dz: 0,
      }));
    }
    this.updateDynamic();
    this.requestFrame();
  }

  private makePoints(n: number, blending: typeof AdditiveBlending | typeof NormalBlending): Points {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage),
    );
    g.setAttribute(
      "aColor",
      new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage),
    );
    g.setAttribute("aSize", new BufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage));
    g.setAttribute(
      "aAlpha",
      new BufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage),
    );
    const pts = new Points(
      g,
      new ShaderMaterial({
        vertexShader: POINT_VERT,
        fragmentShader: POINT_FRAG,
        uniforms: { uScale: { value: 300 } },
        transparent: true,
        depthWrite: false,
        blending,
      }),
    );
    pts.frustumCulled = false;
    pts.renderOrder = 2;
    this.scene.add(pts);
    return pts;
  }

  setRun(run: FieldRun) {
    this.run = run;
    this.bakeField();
    for (const s of this.pState) s.edge = -1;
    for (const s of this.plumeState) s.origin = -1;
    this.updateDynamic();
    this.requestFrame();
  }

  setMonth(month: number) {
    if (month === this.month) return;
    this.month = month;
    this.updateDynamic();
    this.requestFrame();
  }

  setSelected(i: number | null) {
    this.selected = i;
    this.updateDynamic();
    this.requestFrame();
  }

  /** Arrival-time field on the ground: each point is reached when its nearest-in-time node is. */
  private bakeField() {
    const g = this.graph;
    const r = this.run;
    if (!g || !r) return;
    const data = this.fieldTex.image.data as Uint8Array;
    const reached = g.nodes
      .map((n, i) => ({
        x: n.x,
        z: n.z,
        arrival: r.arrival[i] as number,
        peak: r.peak[i] as number,
        auth: authShare(r, i),
      }))
      .filter((n) => Number.isFinite(n.arrival));
    const spread = 7; // months per unit of distance for the ash to drift between nodes
    for (let j = 0; j < TEX; j++) {
      for (let i = 0; i < TEX; i++) {
        const x = ((i + 0.5) / TEX - 0.5) * 2 * EXTENT;
        const z = ((j + 0.5) / TEX - 0.5) * 2 * EXTENT;
        let best = 200;
        let peakSum = 0;
        let wSum = 0;
        let authSum = 0;
        for (const n of reached) {
          const d = Math.hypot(x - n.x, z - n.z);
          const a = n.arrival + d * spread;
          if (a < best) best = a;
          const w = Math.exp(-(d * d) / 0.9);
          peakSum += w * n.peak;
          authSum += w * n.auth;
          wSum += w;
        }
        const o = (j * TEX + i) * 4;
        data[o] = Math.min(255, Math.round((Math.min(best, 121) / 121) * 255));
        data[o + 1] = Math.round(Math.min(1, peakSum / Math.max(wSum, 0.6)) * 255);
        data[o + 2] = Math.round(Math.min(1, authSum / Math.max(wSum, 1e-6)) * 255);
        data[o + 3] = 255;
      }
    }
    this.fieldTex.needsUpdate = true;
  }

  /** Columns, ghosts, edge colors and selection for the current month. */
  private updateDynamic() {
    const g = this.graph;
    if (!g || !this.columns || !this.ghosts || !this.edgeLines) return;
    const r = this.run;
    const m = this.month;
    const p = this.palette;
    const cols = this.columns.geometry.getAttribute("aColor") as InstancedBufferAttribute;
    const heat = this.columns.geometry.getAttribute("aHeat") as InstancedBufferAttribute;
    const exposure = new Float32Array(g.nodes.length);
    const X = r ? at(r.X, m) : 0;
    g.nodes.forEach((n, i) => {
      const ec = r ? at(r.EC[i] as Float32Array, m) : 0;
      const ea = r ? at(r.EA[i] as Float32Array, m) : 0;
      const e = 1 - (1 - ec) * (1 - ea);
      exposure[i] = e;
      const v = r ? at(r.V[i] as Float32Array, m) : 0;
      const rem = r ? at(r.R[i] as Float32Array, m) : 0;
      const w =
        (RING_WIDTH[n.ring] ?? 0.2) *
        (0.78 + 0.22 * (n.crit / 5)) *
        (i === this.hovered ? 1.15 : 1);
      const h = 0.05 + e * MAX_H;
      this.tmp.position.set(n.x, 0, n.z);
      this.tmp.rotation.set(0, n.angle, 0);
      this.tmp.scale.set(w, h, w);
      this.tmp.updateMatrix();
      this.columns?.setMatrixAt(i, this.tmp.matrix);
      const gh = v > e + 0.02 ? 0.05 + v * MAX_H : 0.0001;
      this.tmp.scale.set(w * 1.06, gh, w * 1.06);
      this.tmp.updateMatrix();
      this.ghosts?.setMatrixAt(i, this.tmp.matrix);
      const burn = burnOf(e, X);
      const c = nodeColor(p, burn, ec + ea > 0 ? ea / (ec + ea) : 0, rem * (v > 0.02 ? 1 : 0));
      cols.setXYZ(i, c[0], c[1], c[2]);
      heat.setX(i, burn);
    });
    this.columns.instanceMatrix.needsUpdate = true;
    this.ghosts.instanceMatrix.needsUpdate = true;
    cols.needsUpdate = true;
    heat.needsUpdate = true;

    // Edges: an edge is live when its source is exposed in the facet it carries.
    const ca = this.edgeLines.geometry.getAttribute("color") as BufferAttribute;
    const arr = ca.array as Float32Array;
    const base = p.line;
    g.edges.forEach((e, i) => {
      const src = r ? at((e.facet === "C" ? r.EC : r.EA)[e.from] as Float32Array, m) : 0;
      const live = Math.min(1, src * e.w);
      this.edgeIntensity[i] = live * (0.25 + 0.75 * X);
      const hue = e.facet === "C" ? p.ember : p.lightning;
      const sel = this.selected !== null && (e.from === this.selected || e.to === this.selected);
      const k = Math.min(1, live * 1.1 + (sel ? 0.5 : 0));
      const alpha = (e.implicit ? 0.1 : 0.16) + 0.7 * k + (sel ? 0.2 : 0);
      for (let s = 0; s < SEGMENTS * 2; s++) {
        const o = (i * SEGMENTS * 2 + s) * 4;
        // Brighter toward the dependent: fallout flows outward.
        const t = s / (SEGMENTS * 2);
        const kk = k * (0.55 + 0.45 * t);
        arr[o] = base[0] + (hue[0] - base[0]) * kk;
        arr[o + 1] = base[1] + (hue[1] - base[1]) * kk;
        arr[o + 2] = base[2] + (hue[2] - base[2]) * kk;
        arr[o + 3] = Math.min(1, alpha);
      }
    });
    ca.needsUpdate = true;

    const gu = this.ground.material.uniforms;
    if (gu.uMonth) gu.uMonth.value = r ? m : 0;

    if (this.selected !== null && g.nodes[this.selected]) {
      const n = g.nodes[this.selected];
      if (n) {
        const w = (RING_WIDTH[n.ring] ?? 0.2) * 1.9;
        this.selRing.position.set(n.x, 0.012, n.z);
        this.selRing.scale.set(w / 0.35, w / 0.35, 1);
        this.selRing.visible = true;
      }
    } else this.selRing.visible = false;
  }

  // ---------------------------------------------------------------------------------------------
  // Animation.

  private requestFrame() {
    if (this.disposed) return;
    if (this.opts.reducedMotion) {
      this.canvas.dataset.idle = "0";
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => {
        this.render();
        this.canvas.dataset.idle = "1";
      });
    } else if (!this.frame) this.loop(performance.now());
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
    this.lastTime = now;
    if (this.visible) {
      this.controls.update(dt);
      this.stepParticles(dt);
      this.render();
    }
    this.frame = requestAnimationFrame(this.loop);
  };

  private stepParticles(dt: number) {
    const g = this.graph;
    const r = this.run;
    if (!g || !r || !this.particles || !this.plume) return;
    const m = this.month;
    const p = this.palette;
    // Live edges, weighted by the pressure they carry.
    const live: number[] = [];
    let total = 0;
    for (let i = 0; i < this.edgeIntensity.length; i++) {
      const w = this.edgeIntensity[i] as number;
      if (w > 0.02) {
        live.push(i);
        total += w;
      }
    }
    const pg = this.particles.geometry;
    const pos = pg.getAttribute("position") as BufferAttribute;
    const col = pg.getAttribute("aColor") as BufferAttribute;
    const size = pg.getAttribute("aSize") as BufferAttribute;
    const alpha = pg.getAttribute("aAlpha") as BufferAttribute;
    const want = Math.min(PARTICLES, Math.round(total * 14));
    this.pState.forEach((s, i) => {
      if (s.edge >= 0) s.t += dt * s.speed;
      if (s.edge < 0 || s.t >= 1) {
        if (i < want && live.length) {
          let u = Math.random() * total;
          let pick = live[0] as number;
          for (const e of live) {
            u -= this.edgeIntensity[e] as number;
            if (u <= 0) {
              pick = e;
              break;
            }
          }
          s.edge = pick;
          s.t = s.edge >= 0 && s.t >= 1 ? 0 : Math.random() * 0.3;
          s.speed = 0.35 + Math.random() * 0.4;
        } else {
          s.edge = -1;
        }
      }
      if (s.edge < 0) {
        alpha.setX(i, 0);
        return;
      }
      const c = this.curves[s.edge] as Curve;
      bezier(c, s.t, this.v3);
      pos.setXYZ(i, this.v3.x, this.v3.y + 0.015, this.v3.z);
      const e = g.edges[s.edge];
      const hue = e?.facet === "A" ? p.lightning : p.ember;
      col.setXYZ(i, hue[0], hue[1], hue[2]);
      const k = this.edgeIntensity[s.edge] as number;
      size.setX(i, 2.2 + k * 4);
      alpha.setX(i, Math.sin(Math.PI * s.t) * (0.55 + 0.45 * k));
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
    size.needsUpdate = true;
    alpha.needsUpdate = true;

    // The plume: ash rising from the broken primitives, as strong as the attack capacity in use.
    const X = at(r.X, m);
    const cap = Math.max(X, r.origins.length ? 0.25 : 0);
    const qg = this.plume.geometry;
    const qpos = qg.getAttribute("position") as BufferAttribute;
    const qcol = qg.getAttribute("aColor") as BufferAttribute;
    const qsize = qg.getAttribute("aSize") as BufferAttribute;
    const qa = qg.getAttribute("aAlpha") as BufferAttribute;
    const plumeWant = Math.round(PLUME * Math.min(1, 0.25 + cap));
    const ash: RGB = p.dark ? [0.72, 0.66, 0.6] : [0.35, 0.3, 0.26];
    this.plumeState.forEach((s, i) => {
      if (s.origin >= 0) s.t += dt;
      if (s.origin < 0 || s.t >= s.life) {
        if (i < plumeWant && r.origins.length) {
          s.origin = r.origins[Math.floor(Math.random() * r.origins.length)] as number;
          s.t = 0;
          s.life = 2.4 + Math.random() * 2.6;
          const a = Math.random() * Math.PI * 2;
          const sp = 0.08 + Math.random() * 0.35;
          s.dx = Math.cos(a) * sp;
          s.dz = Math.sin(a) * sp;
        } else s.origin = -1;
      }
      if (s.origin < 0) {
        qa.setX(i, 0);
        return;
      }
      const n = g.nodes[s.origin];
      if (!n) return;
      const k = s.t / s.life;
      const rise = 0.2 + k * 2.4;
      qpos.setXYZ(i, n.x + s.dx * s.t * (0.4 + k), rise, n.z + s.dz * s.t * (0.4 + k));
      const c = k < 0.25 ? p.ember : ash;
      qcol.setXYZ(i, c[0], c[1], c[2]);
      qsize.setX(i, 2 + k * 9);
      qa.setX(i, Math.sin(Math.PI * k) * (k < 0.25 ? 0.7 : 0.28));
    });
    qpos.needsUpdate = true;
    qcol.needsUpdate = true;
    qsize.needsUpdate = true;
    qa.needsUpdate = true;
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
    this.opts.onFrame?.();
  }

  // ---------------------------------------------------------------------------------------------
  // Interaction.

  private pick(clientX: number, clientY: number): number | null {
    if (!this.columns) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.columns, false)[0];
    if (hit && hit.instanceId !== undefined) return hit.instanceId;
    // Forgiving pick: the nearest column base to the ray's ground point.
    const t = -this.raycaster.ray.origin.y / this.raycaster.ray.direction.y;
    if (!(t > 0) || !this.graph) return null;
    const gx = this.raycaster.ray.origin.x + this.raycaster.ray.direction.x * t;
    const gz = this.raycaster.ray.origin.z + this.raycaster.ray.direction.z * t;
    let best: number | null = null;
    let bd = 0.32;
    this.graph.nodes.forEach((n, i) => {
      const d = Math.hypot(n.x - gx, n.z - gz);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const i = this.pick(e.clientX, e.clientY);
    if (i !== this.hovered) {
      this.hovered = i;
      this.canvas.style.cursor = i === null ? "grab" : "pointer";
      this.opts.onHover?.(i);
      this.updateDynamic();
      this.requestFrame();
    }
  };
  private onPointerDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
  };
  private onPointerUp = (e: PointerEvent) => {
    if (!this.down) return;
    const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
    this.down = null;
    if (moved > 6) return;
    this.opts.onPick?.(this.pick(e.clientX, e.clientY));
  };
  private onPointerLeave = () => {
    if (this.hovered !== null) {
      this.hovered = null;
      this.opts.onHover?.(null);
      this.updateDynamic();
      this.requestFrame();
    }
  };

  /** Screen position (CSS pixels) of the top of a node's column, or null if behind the camera. */
  project(i: number, out: { x: number; y: number; depth: number }): boolean {
    const g = this.graph;
    const n = g?.nodes[i];
    if (!n) return false;
    const r = this.run;
    const e = r
      ? 1 -
        (1 - at(r.EC[i] as Float32Array, this.month)) *
          (1 - at(r.EA[i] as Float32Array, this.month))
      : 0;
    this.v3.set(n.x, 0.05 + e * MAX_H + 0.08, n.z).project(this.camera);
    if (this.v3.z > 1) return false;
    const rect = this.canvas.getBoundingClientRect();
    out.x = (this.v3.x * 0.5 + 0.5) * rect.width;
    out.y = (-this.v3.y * 0.5 + 0.5) * rect.height;
    out.depth = this.v3.z;
    return true;
  }

  /** Ground position to screen, for ring labels. */
  projectGround(x: number, z: number, out: { x: number; y: number }): boolean {
    this.v3.set(x, 0, z).project(this.camera);
    if (this.v3.z > 1) return false;
    const rect = this.canvas.getBoundingClientRect();
    out.x = (this.v3.x * 0.5 + 0.5) * rect.width;
    out.y = (-this.v3.y * 0.5 + 0.5) * rect.height;
    return true;
  }

  setVisible(v: boolean) {
    this.visible = v;
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on && !this.opts.reducedMotion;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Keep the whole disc in view on tall, narrow screens.
    const narrow = w / h < 1;
    this.camera.fov = narrow ? 34 / Math.max(0.55, w / h) ** 0.85 : 34;
    this.camera.updateProjectionMatrix();
    const scale = (Math.min(window.devicePixelRatio || 1, 2) * h) / 2;
    for (const pts of [this.particles, this.plume]) {
      const u = (pts?.material as ShaderMaterial | undefined)?.uniforms;
      if (u?.uScale) u.uScale.value = scale / Math.tan((this.camera.fov * Math.PI) / 360) / 6;
    }
    this.requestFrame();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.controls.dispose();
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as { dispose?: () => void } | undefined;
      mat?.dispose?.();
    });
    this.fieldTex.dispose();
    this.renderer.dispose();
  }
}

function authShare(r: FieldRun, i: number): number {
  let c = 0;
  let a = 0;
  const ec = r.EC[i] as Float32Array;
  const ea = r.EA[i] as Float32Array;
  for (let t = 0; t < ec.length; t += 6) {
    c += ec[t] as number;
    a += ea[t] as number;
  }
  return c + a > 0 ? a / (c + a) : 0;
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
