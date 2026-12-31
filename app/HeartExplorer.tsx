"use client";

import {
  Box3,
  Group,
  Material,
  Mesh,
  ShaderMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { orbitLoop } from "./orbitLoop";
import HeartPhaseGuide, { type HeartPhase } from "./HeartPhaseGuide";
import { prepareSurface } from "./heartSurface";
import styles from "./HeartExplorer.module.css";

type HeartRegionId =
  | "left_atrium"
  | "right_atrium"
  | "left_ventricle"
  | "right_ventricle"
  | "epicardium";

type HeartRegion = {
  id: HeartRegionId;
  shortName: string;
  name: string;
  surface: string;
  vertices: number;
  faces: number;
  areaMm2: number;
  volumeMl: number;
  color: string;
};

const regions: HeartRegion[] = [
  {
    id: "left_atrium",
    shortName: "LA",
    name: "Left atrium",
    surface: "Chamber cavity surface",
    vertices: 1_646,
    faces: 3_288,
    areaMm2: 9_392.2,
    volumeMl: 70.41,
    color: "#5ed8c9",
  },
  {
    id: "right_atrium",
    shortName: "RA",
    name: "Right atrium",
    surface: "Chamber cavity surface",
    vertices: 2_130,
    faces: 4_256,
    areaMm2: 12_659.6,
    volumeMl: 98.55,
    color: "#6da1e8",
  },
  {
    id: "left_ventricle",
    shortName: "LV",
    name: "Left ventricle",
    surface: "Chamber cavity surface",
    vertices: 3_190,
    faces: 6_376,
    areaMm2: 19_393.9,
    volumeMl: 200.56,
    color: "#3cecc5",
  },
  {
    id: "right_ventricle",
    shortName: "RV",
    name: "Right ventricle",
    surface: "Chamber cavity surface",
    vertices: 3_518,
    faces: 7_032,
    areaMm2: 20_785.7,
    volumeMl: 188.51,
    color: "#73afed",
  },
  {
    id: "epicardium",
    shortName: "EPI",
    name: "Epicardium",
    surface: "Outer cardiac surface",
    vertices: 9_910,
    faces: 19_816,
    areaMm2: 57_431.8,
    volumeMl: 963.58,
    color: "#aae4f9",
  },
];

const regionById = Object.fromEntries(regions.map((region) => [region.id, region])) as Record<HeartRegionId, HeartRegion>;

const chambers = regions.filter(({ id }) => id !== "epicardium");
const largestChamber = Math.max(...chambers.map(({ volumeMl }) => volumeMl));

const highlights: Record<HeartPhase, { regions: HeartRegionId[]; color: string }> = {
  anatomy: { regions: [], color: "" },
  P: { regions: ["left_atrium", "right_atrium"], color: "#ff7963" },
  AV: { regions: [], color: "" },
  QRS: { regions: ["left_ventricle", "right_ventricle"], color: "#7197ff" },
  STT: { regions: ["left_ventricle", "right_ventricle", "epicardium"], color: "#ff6ba6" },
};

function materialList(mesh: Mesh) {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function isHeartRegion(value: string): value is HeartRegionId {
  return Object.hasOwn(regionById, value);
}

function applyHeartStyle(root: Group | null, selectedRegion: HeartRegionId, phase: HeartPhase, edges: boolean) {
  const focus = highlights[phase];
  root?.traverse((object) => {
    if (!(object instanceof Mesh) || !isHeartRegion(object.name)) return;
    const selected = object.name === selectedRegion;
    const highlighted = focus.regions.includes(object.name);
    const shell = object.name === "epicardium";
    const dim = focus.regions.length > 0 && !highlighted;
    const material = object.material as ShaderMaterial;
    material.uniforms.pigment.value.set(highlighted ? focus.color : regionById[object.name].color);
    material.uniforms.emphasis.value = selected ? 1 : 0;
    material.uniforms.showEdges.value = edges;
    material.uniforms.layerOpacity.value = shell
      ? (selected ? .31 : highlighted ? .18 : .045)
      : dim ? .2 : (selected || highlighted) ? 1 : .65;
    material.depthWrite = !shell && !dim;
    object.renderOrder = shell ? 3 : (selected || highlighted) ? 1 : 2;
  });
}

type HeartExplorerProps = {
  guidedMotion?: boolean;
  participant: string;
};

export default function HeartExplorer({ guidedMotion = false, participant }: HeartExplorerProps) {
  const labelRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<Group | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const kickRotationRef = useRef<(() => void) | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<HeartRegionId>("left_ventricle");
  const [phase, setPhase] = useState<HeartPhase>("anatomy");
  const [edges, setEdges] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const selected = regionById[selectedRegion];
  const currentStyle = useRef({ selectedRegion, phase, edges });

  useEffect(() => {
    currentStyle.current = { selectedRegion, phase, edges };
    applyHeartStyle(rootRef.current, selectedRegion, phase, edges);
    redrawRef.current?.();
  }, [phase, selectedRegion, edges]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let pointerStart: { x: number; y: number } | null = null;
    const scene = new Scene();
    const camera = new PerspectiveCamera(42, 1, 0.1, 10_000);
    camera.up.set(0, 0, 1);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      const frame = window.requestAnimationFrame(() => setLoadError(true));
      return () => window.cancelAnimationFrame(frame);
    }
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 10;
    controls.maxDistance = 10_000;
    controls.autoRotateSpeed = 0.6;

    // Project the selected mesh center on every camera change so the
    // callout follows the actual geometry during rotation and zoom.
    const centers = new Map<HeartRegionId, Vector3>();
    const point = new Vector3();
    const loop = orbitLoop(controls, guidedMotion, () => {
      renderer.render(scene, camera);
      const label = labelRef.current;
      const center = centers.get(currentStyle.current.selectedRegion);
      if (!label || !center) return;
      point.copy(center).project(camera);
      label.hidden = Math.abs(point.x) > .68 || Math.abs(point.y) > .72 || Math.abs(point.z) > 1;
      label.dataset.side = point.x >= 0 ? "right" : "left";
      label.style.setProperty("--anchor", `${(1 + point.x) * 50}%`);
      label.style.top = `${(1 - point.y) * 50}%`;
    });
    const { requestRender, kickRotation, stopRotation } = loop;
    redrawRef.current = requestRender;
    const reset = () => {
      stopRotation();
      controls.reset();
      requestRender();
    };
    resetRef.current = reset;
    kickRotationRef.current = kickRotation;

    const raycaster = new Raycaster();
    const pointer = new Vector2();

    const resize = () => {
      const width = Math.max(canvas.clientWidth, 1);
      const height = Math.max(canvas.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Fit the shorter dimension, including portrait and split-screen layouts.
      camera.fov = Math.atan(Math.tan(21 * Math.PI / 180) / Math.min(1, camera.aspect)) * 360 / Math.PI;
      camera.updateProjectionMatrix();
      requestRender();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const loader = new GLTFLoader();
    loader.load(
      "/models/heart-four-chamber-neutral.glb",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((object) => {
          if (!(object instanceof Mesh) || !isHeartRegion(object.name)) return;
          object.userData.originalMaterials = materialList(object);
          prepareSurface(object, object.name === "epicardium");
          centers.set(object.name, new Box3().setFromObject(object).getCenter(new Vector3()));
        });
        scene.add(root);
        rootRef.current = root;

        const box = new Box3().setFromObject(root);
        const center = box.getCenter(new Vector3());
        const size = box.getSize(new Vector3());
        const radius = Math.max(size.x, size.y, size.z) * 0.52;
        camera.near = Math.max(radius / 1_000, 0.02);
        camera.far = Math.max(radius * 30, 1_000);
        camera.position.set(center.x + radius * 1.43, center.y - radius * 2.73, center.z + radius * 1.05);
        camera.updateProjectionMatrix();
        controls.target.copy(center);
        controls.minDistance = radius * 0.55;
        controls.maxDistance = radius * 4.5;
        controls.update();

        controls.saveState();
        const style = currentStyle.current;
        applyHeartStyle(root, style.selectedRegion, style.phase, style.edges);
        requestRender();
        setLoadError(false);
        kickRotation();
        setLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setLoadError(true);
      },
    );

    const onPointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY };
    };

    const onPointerUp = (event: PointerEvent) => {
      const start = pointerStart;
      pointerStart = null;
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5 || !rootRef.current) return;

      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersections = raycaster.intersectObject(rootRef.current, true).filter((entry) => isHeartRegion(entry.object.name));
      const hit = intersections.find((entry) => entry.object.name !== "epicardium") ?? intersections[0];
      if (!hit || !isHeartRegion(hit.object.name)) return;
      setSelectedRegion(hit.object.name);
      kickRotation();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);

    const onKeyDown = (event: KeyboardEvent) => {
      if (!rootRef.current || event.altKey || event.ctrlKey || event.metaKey) return;
      const offset = camera.position.clone().sub(controls.target);
      const side = new Vector3().crossVectors(camera.up, offset).normalize();
      switch (event.key) {
        case "ArrowLeft": offset.applyAxisAngle(camera.up, -.15); break;
        case "ArrowRight": offset.applyAxisAngle(camera.up, .15); break;
        case "ArrowUp": offset.applyAxisAngle(side, -.12); break;
        case "ArrowDown": offset.applyAxisAngle(side, .12); break;
        case "+": case "=": offset.multiplyScalar(.9); break;
        case "-": offset.multiplyScalar(1 / .9); break;
        case "0": reset(); return;
        default: return;
      }
      event.preventDefault();
      stopRotation();
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    canvas.addEventListener("keydown", onKeyDown);

    return () => {
      disposed = true;
      loop.dispose();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("keydown", onKeyDown);
      observer.disconnect();
      controls.dispose();
      rootRef.current?.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        materialList(object).forEach((material) => material.dispose());
        (object.userData.originalMaterials as Material[] | undefined)?.forEach((material) => material.dispose());
        object.geometry.dispose();
      });
      rootRef.current = null;
      kickRotationRef.current = null;
      redrawRef.current = null;
      resetRef.current = null;
      renderer.dispose();
    };
  }, [guidedMotion]);

  const choosePhase = useCallback((nextPhase: HeartPhase) => {
    const targets = highlights[nextPhase].regions;
    setSelectedRegion((previous) => targets.length && !targets.includes(previous) ? targets[0] : previous);
    setPhase(nextPhase);
    kickRotationRef.current?.();
  }, []);

  return (
    <section className={`heart-explorer ${styles.explorer}`} data-phase={phase} aria-labelledby="heart-explorer-title">
      <div className={styles.stage}>
        <div className={styles.heading}>
          <div>
            <span className={styles.kicker}>Reference MRI · 1.5 T</span>
            <h1 id="heart-explorer-title">Four-chamber heart</h1>
            <span className={styles.mobileSurface}>{selected.name} · {selected.volumeMl.toFixed(2)} mL</span>
          </div>
          <div className={styles.tools}>
            <button type="button" onClick={() => setEdges(!edges)} disabled={!loaded || loadError}
              aria-pressed={edges} aria-label="Show epicardial mesh" title="Show epicardial mesh">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M12 2 21 7v10l-9 5-9-5V7L12 2Zm0 0v10m0 10V12L3 7m18 0-9 5 9 5M3 17l9-5" />
              </svg>
              <span>Mesh</span>
            </button>
            <button type="button" onClick={() => resetRef.current?.()} disabled={!loaded || loadError}
              aria-label="Reset view" title="Reset view">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M4 4v6h6M4.5 9a8 8 0 1 1-.1 5" />
              </svg>
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className={styles.volume}>
          <canvas ref={canvasRef} aria-hidden={loadError} tabIndex={loadError ? -1 : 0} aria-describedby="heart-help"
            aria-label={`3D MRI heart with ${selected.name} selected. Use arrow keys to turn, plus or minus to zoom, and zero to reset.`} />
          <div ref={labelRef} className={styles.callout} aria-hidden="true" hidden>
            <span>{selected.name}<small>{selected.volumeMl.toFixed(2)} mL</small></span>
          </div>
          {(!loaded || loadError) && (
            <div role="status" className={styles.loading}>
              {loadError ? (
                <figure className={styles.volumes}>
                  <figcaption>3D view unavailable · MRI chamber volumes</figcaption>
                  {chambers.map(({ id, name, volumeMl, color }) => (
                    <div key={id}>
                      <span>{name}</span>
                      <i style={{ width: `${100 * volumeMl / largestChamber}%`, backgroundColor: color }} />
                      <span>{volumeMl.toFixed(2)} mL</span>
                    </div>
                  ))}
                </figure>
              ) : "Loading five MRI surfaces…"}
            </div>
          )}
        </div>

        <div className={styles.surfacePicker}>
          <p id="heart-help">
            {loadError ? "Select a surface for its measurements" : (
              <>Drag to rotate <span>·</span> Scroll or pinch to zoom <span>·</span> Select a surface</>
            )}
          </p>
          <nav aria-label="Cardiac surface selection">
            {regions.map((region) => (
              <button key={region.id} type="button" aria-pressed={region.id === selectedRegion}
                aria-label={region.name} title={region.name}
                onClick={() => { setSelectedRegion(region.id); kickRotationRef.current?.(); }}>
                <span>{region.shortName}</span><strong>{region.name}</strong>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <aside className={styles.inspector} aria-label="ECG and reference MRI">
        <HeartPhaseGuide phase={phase} onPhase={choosePhase} participant={participant} />
        <section className={styles.measurements} aria-labelledby="selected-surface">
          <div aria-live="polite">
            <span className={styles.kicker}>MRI · Selected surface</span>
            <h2 id="selected-surface">{selected.name}</h2>
            <p>{selected.surface} · <code>{selected.id}</code></p>
            <dl>
              <div><dt>Enclosed volume</dt><dd>{selected.volumeMl.toFixed(2)} <small>mL</small></dd></div>
              <div><dt>Surface area</dt><dd>{selected.areaMm2.toLocaleString("en-US", { maximumFractionDigits: 1 })} <small>mm²</small></dd></div>
              <div><dt>Vertices</dt><dd>{selected.vertices.toLocaleString("en-US")}</dd></div>
              <div><dt>Triangles</dt><dd>{selected.faces.toLocaleString("en-US")}</dd></div>
            </dl>
          </div>
          <p>The four chamber cavities and the outer surface come from a separate MRI. Measurements describe this mesh only.</p>
          <a href="https://zenodo.org/records/5573921" target="_blank" rel="noreferrer">Gerach et al. · CardioMechanics · CC BY-NC 4.0 ↗</a>
        </section>
      </aside>
    </section>
  );
}
