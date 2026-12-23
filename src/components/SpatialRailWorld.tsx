import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { StationId } from '../types/deck';
import {
  BASELINE_PARAMS,
  COMFORT_PARAMS,
  computeQuinticProfile,
  sampleAtTime,
} from '../utils/quinticPhysics';

export type CorridorView = 'platform' | 'aerial' | 'cab' | 'trackside';
export type CorridorLighting = 'night' | 'sunset';
export type CorridorMode = 'baseline' | 'comfort' | 'braking';

export interface CorridorTelemetry {
  speedKmh: number;
  accel: number;
  jerk: number;
  energyKwh: number;
  regenActive: boolean;
  progress: number;
}

interface SpatialRailWorldProps {
  activeStation: StationId;
  activeSlideKind: string;
  signalFilterMode?: 'raw' | 'avg' | 'jerk';
  corridorView: CorridorView;
  corridorLighting: CorridorLighting;
  corridorMode: CorridorMode;
  corridorPlaying: boolean;
  showRegen: boolean;
  showCatenary: boolean;
  onSelectStation: (station: StationId) => void;
  onTelemetry?: (t: CorridorTelemetry) => void;
  resetSignal?: number;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _tmpColor = new THREE.Color();

// 7 pedestals arranged in a clean sweeping circular loop
const LOOP_RADIUS = 30;
const STATION_ANGLES = [
  Math.PI * 0.5, // 0: Title (front center-bottom in world coords)
  Math.PI * 0.21, // 1: Intro (right-front)
  -Math.PI * 0.08, // 2: Methodology (right-back)
  -Math.PI * 0.36, // 3: Results / AALRT Corridor (back right)
  -Math.PI * 0.68, // 4: Conclusion (back left)
  Math.PI * 1.02, // 5: Simulation (left)
  Math.PI * 0.78, // 6: Thank You (overview anchor)
];

function getStationPos(station: number): THREE.Vector3 {
  const a = STATION_ANGLES[station] ?? 0;
  return new THREE.Vector3(Math.cos(a) * LOOP_RADIUS, 0, Math.sin(a) * LOOP_RADIUS);
}

/** Build a checkered glossy slate-teal floor texture matching Screenshots 33-37 */
function createCheckeredFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cells = 2;
  const cell = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#2b444b' : '#405a61';
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  }

  // Crisp subtle grid lines
  ctx.strokeStyle = 'rgba(130, 178, 184, 0.28)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    const p = i * cell;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Subtle corner ticks
  ctx.fillStyle = 'rgba(240, 90, 34, 0.25)';
  ctx.fillRect(0, 0, 6, 6);
  ctx.fillRect(cell - 3, cell - 3, 6, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

/** Create crisp station number sprite or signboard texture */
function createSignTexture(text: string, sub?: string, accent = '#f05a22'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#07272e';
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 132);
  ctx.fillStyle = '#f2f7f6';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, sub ? 54 : 72);
  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(sub, 256, 102);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build an authentic 3-car articulated AALRT Light Rail Train (Green NS or Blue EW) */
function createAalrtTrain(accentHex: number, scale = 1): {
  group: THREE.Group;
  regenGlowMeshes: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
  const regenGlowMeshes: THREE.Mesh[] = [];

  const bodyWhite = new THREE.MeshStandardMaterial({
    color: 0xe7f0ef,
    roughness: 0.34,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.32,
    metalness: 0.25,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0c2c35,
    roughness: 0.12,
    metalness: 0.78,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x162428,
    roughness: 0.65,
    metalness: 0.45,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffe4a0,
    emissiveIntensity: 1.8,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff5a22,
    emissive: 0xf05a22,
    emissiveIntensity: 1.2,
  });

  // 3 articulated car bodies along X axis
  const carLengths = [2.1, 1.85, 2.1];
  const carOffsets = [-2.12, 0, 2.12];

  carLengths.forEach((len, idx) => {
    const car = new THREE.Group();
    car.position.x = carOffsets[idx];

    // Main white chassis
    const hull = new THREE.Mesh(new THREE.BoxGeometry(len, 0.76, 0.78), bodyWhite);
    hull.position.y = 0.54;
    car.add(hull);

    // Lower skirt accent stripe (Green NS / Blue EW)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.2, 0.8), accentMat);
    skirt.position.y = 0.24;
    car.add(skirt);

    // Upper roof accent strip
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, 0.08, 0.8), accentMat);
    roofStripe.position.y = 0.92;
    car.add(roofStripe);

    // Dark side window ribbon
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(len - 0.12, 0.32, 0.81), glassMat);
    winBand.position.y = 0.62;
    car.add(winBand);

    // Bogies & wheelsets underneath
    [-len * 0.28, len * 0.28].forEach((bx) => {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.66), darkMetal);
      bogie.position.set(bx, 0.1, 0);
      car.add(bogie);

      // Subtle regenerative braking glow ring under bogie
      const regenMat = new THREE.MeshBasicMaterial({
        color: 0xf05a22,
        transparent: true,
        opacity: 0,
      });
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.86), regenMat);
      glow.position.set(bx, 0.08, 0);
      car.add(glow);
      regenGlowMeshes.push(glow);
    });

    // Aerodynamic sloped noses on end cars
    if (idx === 0 || idx === 2) {
      const dir = idx === 2 ? 1 : -1;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.74), accentMat);
      nose.position.set(dir * (len * 0.5 + 0.06), 0.48, 0);
      nose.rotation.z = dir * -0.18;
      car.add(nose);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.68), glassMat);
      windshield.position.set(dir * (len * 0.5 + 0.14), 0.62, 0);
      windshield.rotation.z = dir * -0.22;
      car.add(windshield);

      [-0.24, 0.24].forEach((lz) => {
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.08, 0.12),
          idx === 2 ? headlightMat : tailMat
        );
        lamp.position.set(dir * (len * 0.5 + 0.2), 0.34, lz);
        car.add(lamp);
      });
    }

    // Center car pantograph
    if (idx === 1) {
      const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.44), darkMetal);
      pantoBase.position.y = 1.0;
      car.add(pantoBase);

      const armA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.04), darkMetal);
      armA.position.set(-0.08, 1.18, 0);
      armA.rotation.z = 0.58;
      car.add(armA);

      const armB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.04), darkMetal);
      armB.position.set(0.08, 1.18, 0);
      armB.rotation.z = -0.58;
      car.add(armB);

      const collector = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.56), darkMetal);
      collector.position.set(0, 1.38, 0);
      car.add(collector);
    }

    group.add(car);
  });

  // Articulation bellows between cars
  [-1.0, 1.0].forEach((bx) => {
    const bellow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.68, 0.68), darkMetal);
    bellow.position.set(bx, 0.52, 0);
    group.add(bellow);
  });

  return { group, regenGlowMeshes };
}

/** 4-point orange SIT star diamond finial */
function createStarFinial(size = 0.45, colorHex = 0xf05a22): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.35,
  });
  const coneGeo = new THREE.ConeGeometry(size * 0.28, size, 4);
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(coneGeo, mat);
    cone.rotation.z = (i * Math.PI) / 2;
    cone.position.set(
      Math.cos((i * Math.PI) / 2 + Math.PI / 2) * size * 0.42,
      Math.sin((i * Math.PI) / 2 + Math.PI / 2) * size * 0.42,
      0
    );
    g.add(cone);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(size * 0.28), mat);
  g.add(core);
  return g;
}

/** Build a beveled circular 3D pedestal matching Screenshots 33-35 */
function createPedestal(radius = 3.6, height = 0.68): THREE.Group {
  const g = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1c464f,
    roughness: 0.5,
    metalness: 0.32,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdce8e6,
    roughness: 0.24,
    metalness: 0.72,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x457c85,
    roughness: 0.38,
    metalness: 0.28,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 1.04, height, 48),
    baseMat
  );
  base.position.y = height * 0.5;
  g.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, 0.065, 16, 64),
    rimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height * 0.95;
  g.add(rim);

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.9, radius * 0.92, 0.14, 48),
    topMat
  );
  top.position.y = height + 0.03;
  g.add(top);

  return g;
}

/** Build a smooth wavy sinusoidal TubeGeometry line (orange jerk/velocity wave) */
function createWaveMesh(
  length: number,
  amp: number,
  cycles: number,
  radius: number,
  colorHex: number
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const segs = 72;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = (u - 0.5) * length;
    const env = Math.sin(u * Math.PI);
    const y = Math.sin(u * Math.PI * 2 * cycles) * amp * (0.35 + 0.65 * env);
    pts.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 72, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.78,
    roughness: 0.25,
    metalness: 0.2,
  });
  return new THREE.Mesh(geo, mat);
}

/** Stylized Addis Ababa eucalyptus tree (subtle berm landscaping, zero buildings) */
function createEucalyptusTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * scale, 0.1 * scale, 1.5 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x4f4338, roughness: 0.85 })
  );
  trunk.position.y = 0.75 * scale;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6c61, roughness: 0.78 });
  [
    [0, 1.65, 0, 0.48],
    [0.2, 1.95, 0.12, 0.36],
    [-0.18, 1.85, -0.1, 0.34],
  ].forEach(([x, y, z, r]) => {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMat);
    crown.position.set(x * scale, y * scale, z * scale);
    g.add(crown);
  });
  return g;
}

export function SpatialRailWorld({
  activeStation,
  activeSlideKind,
  signalFilterMode = 'jerk',
  corridorView,
  corridorLighting,
  corridorMode,
  corridorPlaying,
  showRegen,
  showCatenary,
  onSelectStation,
  onTelemetry,
  resetSignal = 0,
}: SpatialRailWorldProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Latest reactive props read inside animation loop without recreating WebGL scene
  const stateRef = useRef({
    activeStation,
    activeSlideKind,
    signalFilterMode,
    corridorView,
    corridorLighting,
    corridorMode,
    corridorPlaying,
    showRegen,
    showCatenary,
    onSelectStation,
    onTelemetry,
  });
  stateRef.current = {
    activeStation,
    activeSlideKind,
    signalFilterMode,
    corridorView,
    corridorLighting,
    corridorMode,
    corridorPlaying,
    showRegen,
    showCatenary,
    onSelectStation,
    onTelemetry,
  };

  // Camera transition trigger when station / view / reset changes
  const flyRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: true,
    pos: new THREE.Vector3(0, 4.2, 42),
    target: new THREE.Vector3(-2.5, 2.2, 30),
  });

  // Compute ideal camera & target framing for current station/sub-slide (right-weighted so left card never blocks hero!)
  const computeGoalCamera = (
    station: StationId,
    slideKind: string,
    cView: CorridorView
  ): { pos: THREE.Vector3; target: THREE.Vector3 } => {
    const center = getStationPos(station);
    const outDir = center.clone().normalize();
    const tangent = new THREE.Vector3(-outDir.z, 0, outDir.x);

    if (station === 0) {
      // Title: giant hero pedestal slightly right-of-center
      return {
        pos: center.clone().addScaledVector(outDir, 12.6).addScaledVector(tangent, -2.5).add(new THREE.Vector3(0, 3.6, 0)),
        target: center.clone().addScaledVector(tangent, -2.2).add(new THREE.Vector3(0, 2.2, 0)),
      };
    }

    if (station === 6) {
      // Thank You: grand elevated twilight overview of the full glowing pedestal rail loop!
      return {
        pos: new THREE.Vector3(-22, 19, 44),
        target: new THREE.Vector3(1.5, 1.5, -2),
      };
    }

    if (station === 5) {
      // Simulation backdrop: gentle dual-train diorama framing
      return {
        pos: center.clone().addScaledVector(outDir, 12).add(new THREE.Vector3(0, 4.6, 0)),
        target: center.clone().add(new THREE.Vector3(0, 1.6, 0)),
      };
    }

    if (station === 3 && slideKind === 'results-energy') {
      // Sub 4.3 Interactive AALRT Corridor viewpoints (offset so left dark card leaves full diorama visible!)
      if (cView === 'aerial') {
        return {
          pos: center.clone().addScaledVector(outDir, 15.5).addScaledVector(tangent, 5.5).add(new THREE.Vector3(0, 9.2, 0)),
          target: center.clone().addScaledVector(tangent, -2.8).add(new THREE.Vector3(0, 1.3, 0)),
        };
      }
      if (cView === 'cab') {
        return {
          pos: center.clone().addScaledVector(tangent, 8.2).addScaledVector(outDir, 3.5).add(new THREE.Vector3(0, 2.6, 0)),
          target: center.clone().addScaledVector(tangent, -2.4).add(new THREE.Vector3(0, 1.8, 0)),
        };
      }
      if (cView === 'trackside') {
        return {
          pos: center.clone().addScaledVector(outDir, 7.6).addScaledVector(tangent, -6.4).add(new THREE.Vector3(0, 1.8, 0)),
          target: center.clone().addScaledVector(tangent, -1.6).add(new THREE.Vector3(0, 1.7, 0)),
        };
      }
      // Default: platform hero view
      return {
        pos: center.clone().addScaledVector(outDir, 11.4).addScaledVector(tangent, -4.6).add(new THREE.Vector3(0, 4.2, 0)),
        target: center.clone().addScaledVector(tangent, -2.5).add(new THREE.Vector3(0, 1.7, 0)),
      };
    }

    if (station === 2 && slideKind === 'methodology-signal') {
      // Close-in view of accelerometer sphere + spring coils + orange sine wave (Screenshot 35!)
      return {
        pos: center.clone().addScaledVector(outDir, 9.4).addScaledVector(tangent, -1.5).add(new THREE.Vector3(0, 2.8, 0)),
        target: center.clone().addScaledVector(tangent, -2.3).add(new THREE.Vector3(0, 2.5, 0)),
      };
    }

    // Standard Main/Sub framing: hero pedestal positioned neatly to the RIGHT of the left-side card
    return {
      pos: center.clone().addScaledVector(outDir, 12.2).addScaledVector(tangent, -2.8).add(new THREE.Vector3(0, 4.1, 0)),
      target: center.clone().addScaledVector(tangent, -2.7).add(new THREE.Vector3(0, 2.1, 0)),
    };
  };

  useEffect(() => {
    const goal = computeGoalCamera(activeStation, activeSlideKind, corridorView);
    flyRef.current = {
      active: true,
      pos: goal.pos,
      target: goal.target,
    };
  }, [activeStation, activeSlideKind, corridorView, resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Detect software GL (SwiftShader / llvmpipe) to keep rendering snappy
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    let isSoftwareGl = false;
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041c23);
    scene.fog = new THREE.FogExp2(0x051f27, 0.0085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 260);
    const initGoal = computeGoalCamera(
      stateRef.current.activeStation,
      stateRef.current.activeSlideKind,
      stateRef.current.corridorView
    );
    camera.position.copy(initGoal.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 4.5;
    controls.maxDistance = 88;
    controls.target.copy(initGoal.target);
    controls.update();

    // Hand camera back to user immediately on pointer drag
    const cancelFly = () => {
      flyRef.current.active = false;
    };
    controls.addEventListener('start', cancelFly);

    // Lighting rig (balanced cool teal sky + crisp warm orange accents)
    const hemi = new THREE.HemisphereLight(0x9bd7dc, 0x0a252d, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef7f6, 1.55);
    keyLight.position.set(22, 34, 24);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf0783c, 0.72);
    rimLight.position.set(-28, 16, -24);
    scene.add(rimLight);

    // Starfield dust in deep teal sky
    const starCount = 380;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 60 + Math.random() * 75;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = 8 + Math.sin(phi) * r * 0.7;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xd9efee,
      size: 0.45,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // Checkered infinite slate-teal reflective grid floor
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createCheckeredFloorTexture(maxAniso);
    const floorGeo = new THREE.PlaneGeometry(240, 240);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.36,
      metalness: 0.28,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Sweeping closed loop connecting all 7 pedestals (glowing teal conduit + steel rails!)
    const loopPoints: THREE.Vector3[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      loopPoints.push(new THREE.Vector3(Math.cos(a) * LOOP_RADIUS, 0.32, Math.sin(a) * LOOP_RADIUS));
    }
    const loopCurve = new THREE.CatmullRomCurve3(loopPoints, true);
    const conduitGeo = new THREE.TubeGeometry(loopCurve, 140, 0.34, 14, true);
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x3b8b96,
      emissive: 0x1a4f59,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.45,
    });
    const conduit = new THREE.Mesh(conduitGeo, conduitMat);
    scene.add(conduit);

    // Thin parallel brushed steel rail ribbons running atop the conduit loop
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xd0e2e0,
      roughness: 0.25,
      metalness: 0.82,
    });
    [-0.14, 0.14].forEach((offset) => {
      const rPts = loopPoints.map((p) => {
        const d = p.clone().setY(0).normalize();
        return new THREE.Vector3(p.x + d.x * offset, 0.64, p.z + d.z * offset);
      });
      const rCurve = new THREE.CatmullRomCurve3(rPts, true);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 140, 0.045, 8, true), railMat));
    });

    // Clickable pedestal hit meshes
    const clickTargets: Array<{ mesh: THREE.Object3D; station: StationId }> = [];

    // --------------------------------------------------------
    // STATION 0 (01 · Title): Hero AALRT Train + Gyro Rings + Quintic Wave!
    // --------------------------------------------------------
    const st0Pos = getStationPos(0);
    const st0 = new THREE.Group();
    st0.position.copy(st0Pos);
    const ped0 = createPedestal(4.2, 0.82);
    st0.add(ped0);
    clickTargets.push({ mesh: ped0, station: 0 });

    const heroBackRingMat = new THREE.MeshStandardMaterial({
      color: 0x2f7d86,
      roughness: 0.35,
      metalness: 0.45,
    });
    // Twin subtle blueprint circles in background (like Screenshot 33!)
    [
      [-1.7, 4.9, -1.8, 2.55],
      [1.7, 4.3, -1.9, 2.35],
    ].forEach(([x, y, z, r]) => {
      const circle = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 12, 64), heroBackRingMat);
      circle.position.set(x, y, z);
      st0.add(circle);
    });

    // Crisp white gyroscope outer ring
    const whiteRingMat = new THREE.MeshStandardMaterial({
      color: 0xe6f0ef,
      roughness: 0.22,
      metalness: 0.68,
    });
    const heroGyro = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.1, 16, 72), whiteRingMat);
    heroGyro.position.set(0, 3.3, 0);
    st0.add(heroGyro);

    // Conical silver display stand
    const stand0 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.46, 1.45, 24),
      new THREE.MeshStandardMaterial({ color: 0xcfe0de, roughness: 0.22, metalness: 0.82 })
    );
    stand0.position.set(0, 1.5, 0);
    st0.add(stand0);

    // Hero floating Green/White AALRT Train inside the gyro ring
    const heroTrain = createAalrtTrain(0x1f9a5b, 0.82);
    heroTrain.group.position.set(0, 2.65, 0.2);
    heroTrain.group.rotation.y = -0.25;
    st0.add(heroTrain.group);

    // Horizontal glowing orange orbit ring + wave sweeping across train
    const heroOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.055, 14, 72),
      new THREE.MeshStandardMaterial({
        color: 0xf05a22,
        emissive: 0xf05a22,
        emissiveIntensity: 0.72,
        roughness: 0.28,
      })
    );
    heroOrbit.rotation.x = Math.PI * 0.44;
    heroOrbit.rotation.y = -0.18;
    heroOrbit.position.set(0, 3.1, 0.15);
    st0.add(heroOrbit);

    const heroWave = createWaveMesh(8.2, 0.42, 4.5, 0.036, 0xf05a22);
    heroWave.position.set(0, 3.1, 1.25);
    st0.add(heroWave);

    // Warm orange bounce light onto checkered floor
    const glow0 = new THREE.PointLight(0xf05a22, 6, 16);
    glow0.position.set(0, 2.2, 2.5);
    st0.add(glow0);
    scene.add(st0);

    // --------------------------------------------------------
    // STATION 1 (02 · Introduction): Stepped KPI Cylinders with Orange Star Finials (Screenshot 34!)
    // --------------------------------------------------------
    const st1Pos = getStationPos(1);
    const st1 = new THREE.Group();
    st1.position.copy(st1Pos);
    st1.lookAt(st1Pos.clone().multiplyScalar(2));
    const ped1 = createPedestal(3.4, 0.72);
    st1.add(ped1);
    clickTargets.push({ mesh: ped1, station: 1 });

    const pillarSpecs = [
      { x: -1.35, h: 1.3, color: 0x165661 },
      { x: -0.45, h: 2.15, color: 0x1b6774 },
      { x: 0.45, h: 2.95, color: 0x1f7684 },
      { x: 1.35, h: 3.7, color: 0xd0e2e0 },
    ];
    const curvePts1: THREE.Vector3[] = [];
    const stars1: THREE.Group[] = [];
    pillarSpecs.forEach((p) => {
      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: p.color === 0xd0e2e0 ? 0.2 : 0.35,
        metalness: p.color === 0xd0e2e0 ? 0.78 : 0.35,
      });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, p.h, 24), mat);
      cyl.position.set(p.x, 0.76 + p.h * 0.5, 0);
      st1.add(cyl);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: 0x0b2c34, roughness: 0.4, metalness: 0.6 })
      );
      cap.position.set(p.x, 0.76 + p.h + 0.04, 0);
      st1.add(cap);

      const star = createStarFinial(0.42, 0xf05a22);
      star.position.set(p.x, 0.76 + p.h + 0.55, 0);
      st1.add(star);
      stars1.push(star);
      curvePts1.push(new THREE.Vector3(p.x, 0.76 + p.h + 0.55, 0));
    });

    const riseLine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts1), 32, 0.045, 8, false),
      new THREE.MeshStandardMaterial({
        color: 0xeaf4f3,
        emissive: 0xcfe0de,
        emissiveIntensity: 0.4,
      })
    );
    st1.add(riseLine);
    scene.add(st1);

    // --------------------------------------------------------
    // STATION 2 (03 · Methodology): 4 White Rings + SIT Star + Suspended Accelerometer Sphere (Screenshots 34 & 35!)
    // --------------------------------------------------------
    const st2Pos = getStationPos(2);
    const st2 = new THREE.Group();
    st2.position.copy(st2Pos);
    st2.lookAt(st2Pos.clone().multiplyScalar(2));
    const ped2 = createPedestal(3.6, 0.74);
    st2.add(ped2);
    clickTargets.push({ mesh: ped2, station: 2 });

    // Group A: 4 interlocking white rings + orange SIT star (MAIN 03 view)
    const ringsGroup2 = new THREE.Group();
    [
      [-1.32, 3.85, 0],
      [1.32, 3.85, 0],
      [-1.32, 1.85, 0],
      [1.32, 1.85, 0],
    ].forEach(([x, y, z]) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.085, 16, 52), whiteRingMat);
      r.position.set(x, y, z);
      ringsGroup2.add(r);
    });
    const centerStar2 = createStarFinial(1.05, 0xf05a22);
    centerStar2.position.set(0, 2.85, 0.08);
    ringsGroup2.add(centerStar2);
    st2.add(ringsGroup2);

    // Group B: Suspended accelerometer sphere + orange equatorial ring + silver spring coils + orange sine wave (SUB 3.1 view!)
    const accelGroup2 = new THREE.Group();
    const outerAccelRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.1, 18, 64), whiteRingMat);
    outerAccelRing.position.set(0, 3.05, 0);
    accelGroup2.add(outerAccelRing);

    const sphereMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 36, 36),
      new THREE.MeshStandardMaterial({ color: 0x0f272d, roughness: 0.18, metalness: 0.85 })
    );
    sphereMesh.position.set(0, 3.05, 0);
    accelGroup2.add(sphereMesh);

    const sphereBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.07, 14, 48),
      new THREE.MeshStandardMaterial({
        color: 0xf05a22,
        emissive: 0xf05a22,
        emissiveIntensity: 0.72,
      })
    );
    sphereBand.rotation.x = Math.PI / 2;
    sphereMesh.add(sphereBand);

    // Left and right helical spring coils
    [-1, 1].forEach((dir) => {
      const coilPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const x = dir * (0.7 + u * 1.45);
        const ang = u * Math.PI * 10;
        coilPts.push(new THREE.Vector3(x, 3.05 + Math.sin(ang) * 0.15, Math.cos(ang) * 0.15));
      }
      const coil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 64, 0.032, 8, false),
        new THREE.MeshStandardMaterial({ color: 0xdce8e6, roughness: 0.2, metalness: 0.88 })
      );
      accelGroup2.add(coil);
    });

    const wave2 = createWaveMesh(7.0, 0.34, 4, 0.028, 0xf05a22);
    wave2.position.set(0, 1.55, 1.1);
    accelGroup2.add(wave2);

    const glow2 = new THREE.PointLight(0xf05a22, 5.5, 14);
    glow2.position.set(0, 2.0, 1.8);
    accelGroup2.add(glow2);

    accelGroup2.visible = false;
    st2.add(accelGroup2);
    scene.add(st2);

    // --------------------------------------------------------
    // STATION 3 (04 · Results / 4.3 Interactive AALRT Corridor & Station Canopy Diorama — NO BUILDINGS!)
    // --------------------------------------------------------
    const st3Pos = getStationPos(3);
    const st3 = new THREE.Group();
    st3.position.copy(st3Pos);
    st3.lookAt(st3Pos.clone().multiplyScalar(2));
    const ped3 = createPedestal(6.8, 0.72);
    st3.add(ped3);
    clickTargets.push({ mesh: ped3, station: 3 });

    // Corridor base grass/berm terrace
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.16, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x355c50, roughness: 0.9 })
    );
    terrace.position.set(0, 0.84, 0);
    st3.add(terrace);

    // Elevated ballast rail viaduct deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 0.42, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x4b6369, roughness: 0.72, metalness: 0.15 })
    );
    deck.position.set(0, 1.12, 0.15);
    st3.add(deck);

    // Dual track ballast strips + concrete sleepers + steel rails
    [-0.68, 0.68].forEach((tz) => {
      const ballast = new THREE.Mesh(
        new THREE.BoxGeometry(11.7, 0.08, 0.95),
        new THREE.MeshStandardMaterial({ color: 0x26353a, roughness: 0.95 })
      );
      ballast.position.set(0, 1.36, 0.15 + tz);
      st3.add(ballast);

      [-0.24, 0.24].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.06, 0.045), railMat);
        rail.position.set(0, 1.44, 0.15 + tz + rz);
        st3.add(rail);
      });
    });

    // Sleepers instanced along track length
    const sleeperGeo = new THREE.BoxGeometry(0.14, 0.04, 0.76);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x627378, roughness: 0.88 });
    const sleeperCount = 44;
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    const _dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      const trackZ = i % 2 === 0 ? -0.53 : 0.83;
      const sx = -5.4 + Math.floor(i / 2) * 0.51;
      _dummy.position.set(sx, 1.41, trackZ);
      _dummy.updateMatrix();
      sleepers.setMatrixAt(i, _dummy.matrix);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    st3.add(sleepers);

    // Open Elevated Station Platform & Curved Canopy (NOT an enclosed building!)
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.32, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x7a9094, roughness: 0.72 })
    );
    platform.position.set(0, 1.42, -1.55);
    st3.add(platform);

    // Yellow tactile safety platform edge stripe
    const tactile = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.04, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.6 })
    );
    tactile.position.set(0, 1.59, -0.86);
    st3.add(tactile);

    // Open canopy columns + sleek curved steel roof awning
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x164a54, roughness: 0.32, metalness: 0.55 });
    const canopyGlass = new THREE.MeshStandardMaterial({
      color: 0x89c4c9,
      transparent: true,
      opacity: 0.38,
      roughness: 0.12,
      metalness: 0.4,
    });
    [-2.7, -0.9, 0.9, 2.7].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.05, 12), canopyMat);
      post.position.set(px, 2.55, -2.0);
      st3.add(post);

      const archArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.75), canopyMat);
      archArm.position.set(px, 3.55, -1.35);
      archArm.rotation.x = -0.08;
      st3.add(archArm);
    });
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.09, 1.9), canopyGlass);
    canopyRoof.position.set(0, 3.6, -1.35);
    canopyRoof.rotation.x = -0.08;
    st3.add(canopyRoof);

    // Station orange signboard
    const signTex = createSignTexture('ABO JUNCTION', 'AALRT · 621.45 m to Saris');
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.58, 0.08),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signMesh.position.set(0, 3.92, -0.45);
    st3.add(signMesh);

    // Overhead catenary gantries & copper contact wires (toggleable via showCatenary!)
    const catenaryGroup = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x9ab4b8, roughness: 0.35, metalness: 0.72 });
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xc87d52, roughness: 0.38, metalness: 0.85 });
    [-4.6, 0, 4.6].forEach((gx) => {
      [-1.4, 1.68].forEach((gz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.65, 10), poleMat);
        pole.position.set(gx, 2.65, gz);
        catenaryGroup.add(pole);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.2), poleMat);
      beam.position.set(gx, 3.72, 0.14);
      catenaryGroup.add(beam);
    });
    [-0.53, 0.83].forEach((wz) => {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 11.4, 6), wireMat);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, 2.75, wz);
      catenaryGroup.add(wire);
    });
    st3.add(catenaryGroup);

    // Eucalyptus trees framing the rail berm (zero buildings!)
    [
      [-4.9, 0.9, -2.2, 0.9],
      [4.9, 0.9, -2.25, 0.82],
      [-5.1, 0.9, 2.25, 0.78],
      [4.6, 0.9, 2.28, 0.92],
    ].forEach(([tx, ty, tz, s]) => {
      const t = createEucalyptusTree(s);
      t.position.set(tx, ty, tz);
      st3.add(t);
    });

    // Railway signal mast
    const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 8), poleMat);
    sigPole.position.set(4.1, 2.1, 1.55);
    st3.add(sigPole);
    const sigHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.44, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x102226 })
    );
    sigHead.position.set(4.1, 2.95, 1.55);
    st3.add(sigHead);
    const sigGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const sigLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), sigGreenMat);
    sigLamp.position.set(4.1, 2.86, 1.64);
    st3.add(sigLamp);

    // Hero moving AALRT Green/White Train on track + parked Blue/White distant car accent
    const corridorTrain = createAalrtTrain(0x1e9b5c, 0.76);
    corridorTrain.group.position.set(0, 1.48, 0.83);
    st3.add(corridorTrain.group);

    const parkedBlueTrain = createAalrtTrain(0x2878c4, 0.68);
    parkedBlueTrain.group.position.set(-2.3, 1.48, -0.53);
    parkedBlueTrain.group.rotation.y = Math.PI;
    st3.add(parkedBlueTrain.group);

    scene.add(st3);

    // --------------------------------------------------------
    // STATION 4 (05 · Conclusion): Twin-Rail Energy Recovery Infinity Loop
    // --------------------------------------------------------
    const st4Pos = getStationPos(4);
    const st4 = new THREE.Group();
    st4.position.copy(st4Pos);
    const ped4 = createPedestal(3.4, 0.72);
    st4.add(ped4);
    clickTargets.push({ mesh: ped4, station: 4 });

    const infPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      infPts.push(new THREE.Vector3((2.15 * Math.cos(t)) / denom, 2.75 + Math.sin(t) * 0.4, (2.15 * Math.sin(t) * Math.cos(t)) / denom));
    }
    const infCurve = new THREE.CatmullRomCurve3(infPts, true);
    st4.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(infCurve, 96, 0.14, 16, true),
        whiteRingMat
      )
    );
    const energyOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0xf05a22,
        emissive: 0xf05a22,
        emissiveIntensity: 1.0,
      })
    );
    st4.add(energyOrb);
    scene.add(st4);

    // --------------------------------------------------------
    // STATION 5 (06 · Simulation): Dual Green NS + Blue EW Passing Diorama
    // --------------------------------------------------------
    const st5Pos = getStationPos(5);
    const st5 = new THREE.Group();
    st5.position.copy(st5Pos);
    st5.lookAt(st5Pos.clone().multiplyScalar(2));
    const ped5 = createPedestal(4.2, 0.72);
    st5.add(ped5);
    clickTargets.push({ mesh: ped5, station: 5 });

    const simTrackDeck = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.24, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x3f575d, roughness: 0.75 })
    );
    simTrackDeck.position.set(0, 0.92, 0);
    st5.add(simTrackDeck);

    const simGreen = createAalrtTrain(0x1f9a5b, 0.52);
    simGreen.group.position.set(-0.6, 1.06, 0.5);
    st5.add(simGreen.group);

    const simBlue = createAalrtTrain(0x2878c4, 0.52);
    simBlue.group.position.set(0.6, 1.06, -0.5);
    simBlue.group.rotation.y = Math.PI;
    st5.add(simBlue.group);
    scene.add(st5);

    // --------------------------------------------------------
    // STATION 6 (07 · Thank You): Minimal Glowing Beacon Anchor (overview showcases whole loop!)
    // --------------------------------------------------------
    const st6Pos = getStationPos(6);
    const st6 = new THREE.Group();
    st6.position.copy(st6Pos);
    const ped6 = createPedestal(3.0, 0.68);
    st6.add(ped6);
    clickTargets.push({ mesh: ped6, station: 6 });

    const beaconStar = createStarFinial(0.85, 0xf05a22);
    beaconStar.position.set(0, 2.35, 0);
    st6.add(beaconStar);
    const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 14, 48), whiteRingMat);
    beaconRing.position.set(0, 2.35, 0);
    st6.add(beaconRing);
    scene.add(st6);

    // Raycaster for clicking distant pedestals
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        clickTargets.map((t) => t.mesh),
        true
      );
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const match = clickTargets.find((ct) => ct.mesh === hitObj || ct.mesh.children.includes(hitObj));
        if (match) {
          stateRef.current.onSelectStation(match.station);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp viewport sizing
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Precomputed exact physics profiles for live animated AALRT train on Station 3
    const baseProf = computeQuinticProfile(BASELINE_PARAMS, 240);
    const comfortProf = computeQuinticProfile(COMFORT_PARAMS, 240);

    let simTime = 0;
    let lastNow = performance.now();
    let lastTelemEmit = 0;
    let disposed = false;
    let rafId = 0;

    // Frame pacing helper: fenceSync on software GL so browser UI stays ultra responsive
    const gl2 = renderer.getContext() as WebGL2RenderingContext;
    const afterDraw = (cb: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      if (gl2 && typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const start = performance.now();
        const poll = () => {
          if (disposed) return;
          const res = sync ? gl2.clientWaitSync(sync, 0, 0) : gl2.ALREADY_SIGNALED;
          if (res === gl2.TIMEOUT_EXPIRED && performance.now() - start < 80) {
            setTimeout(poll, 4);
          } else {
            if (sync) gl2.deleteSync(sync);
            rafId = requestAnimationFrame(cb);
          }
        };
        setTimeout(poll, 4);
      } else {
        setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(cb);
        }, 16);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const elapsed = now * 0.001;

      const s = stateRef.current;

      // Dynamic Night vs Sunset lighting toggle (matching Screenshot 36)
      if (s.corridorLighting === 'sunset' && s.activeStation === 3) {
        _tmpColor.setHex(0x162936);
        scene.background = (scene.background as THREE.Color).lerp(_tmpColor, 0.05);
        keyLight.color.setHex(0xffbe88);
        keyLight.intensity = 1.9;
        rimLight.color.setHex(0xf05a22);
        rimLight.intensity = 1.35;
      } else {
        _tmpColor.setHex(0x041c23);
        scene.background = (scene.background as THREE.Color).lerp(_tmpColor, 0.05);
        keyLight.color.setHex(0xeef7f6);
        keyLight.intensity = 1.55;
        rimLight.color.setHex(0xf0783c);
        rimLight.intensity = 0.72;
      }

      // Show accelerometer sculpture on Sub 3.1, 4 white rings on MAIN 03!
      const isSignalSub = s.activeSlideKind === 'methodology-signal';
      ringsGroup2.visible = !isSignalSub;
      accelGroup2.visible = isSignalSub;

      // Toggle catenary visibility
      catenaryGroup.visible = s.showCatenary;

      // Smooth hero & ambient animations
      heroTrain.group.position.y = 2.65 + Math.sin(elapsed * 1.4) * 0.1;
      heroGyro.rotation.y = Math.sin(elapsed * 0.5) * 0.22;
      heroOrbit.rotation.z = elapsed * 0.25;
      heroWave.position.y = 3.1 + Math.sin(elapsed * 2.1) * 0.08;

      stars1.forEach((st, i) => {
        st.rotation.y = elapsed * (0.9 + i * 0.1);
        st.position.y = 0.76 + pillarSpecs[i].h + 0.55 + Math.sin(elapsed * 1.8 + i) * 0.06;
      });
      centerStar2.rotation.y = elapsed * 0.85;
      beaconStar.rotation.y = elapsed * 0.9;
      beaconRing.rotation.y = -elapsed * 0.45;

      // Accelerometer spring oscillation (intensity varies by filter mode!)
      const oscAmp =
        s.signalFilterMode === 'raw' ? 0.36 : s.signalFilterMode === 'avg' ? 0.18 : 0.26;
      sphereMesh.position.y = 3.05 + Math.sin(elapsed * (s.signalFilterMode === 'raw' ? 9 : 4.2)) * oscAmp;

      // Station 4 infinity energy orb
      const orbU = (elapsed * 0.18) % 1;
      infCurve.getPointAt(orbU, _vecA);
      energyOrb.position.copy(_vecA);

      // Station 5 passing green & blue trains
      simGreen.group.position.x = Math.sin(elapsed * 0.55) * 1.55;
      simBlue.group.position.x = -Math.sin(elapsed * 0.55) * 1.55;

      // Station 3 real quintic AALRT train kinematics!
      const activeProf = s.corridorMode === 'comfort' ? comfortProf : baseProf;
      const totalT = activeProf.totalTime;
      if (s.corridorPlaying) {
        simTime += dt * 4.5; // crisp readable showcase speed
        if (s.corridorMode === 'braking') {
          const brakeStart = totalT * 0.72;
          if (simTime < brakeStart || simTime > totalT) simTime = brakeStart;
        } else if (simTime > totalT + 8) {
          simTime = 0;
        }
      }
      const clampedT = Math.min(simTime, totalT);
      const sample = sampleAtTime(activeProf, clampedT);
      const uDist = sample.x / BASELINE_PARAMS.distance;
      corridorTrain.group.position.x = -3.3 + uDist * 6.6;

      // Signal lamp switches amber/green dynamically
      const isBraking = sample.a < -0.04;
      sigGreenMat.color.setHex(isBraking ? 0xf59e0b : 0x22c55e);

      // Glowing orange regenerative-braking bogies when decelerating
      corridorTrain.regenGlowMeshes.forEach((gm) => {
        const mat = gm.material as THREE.MeshBasicMaterial;
        mat.opacity = s.showRegen && isBraking ? 0.55 + 0.3 * Math.sin(elapsed * 12) : 0;
      });

      // Emit telemetry at ~10 Hz to React HUD card (only when on Sub 4.3!)
      if (s.onTelemetry && s.activeSlideKind === 'results-energy' && now - lastTelemEmit > 110) {
        lastTelemEmit = now;
        const speedKmh = sample.v * 3.6;
        const eVal =
          (s.corridorMode === 'comfort' ? 0.774 : 1.38) * Math.min(1, uDist);
        s.onTelemetry({
          speedKmh,
          accel: sample.a,
          jerk: sample.j,
          energyKwh: eVal,
          regenActive: isBraking,
          progress: uDist,
        });
      }

      // Smooth damped camera fly-to target (cancels automatically once user drags or arrives)
      if (flyRef.current.active) {
        const lerpF = Math.min(1, dt * 3.8);
        _vecA.copy(flyRef.current.pos);
        _vecB.copy(flyRef.current.target);
        camera.position.lerp(_vecA, lerpF);
        controls.target.lerp(_vecB, lerpF);
        if (camera.position.distanceTo(_vecA) < 0.08 && controls.target.distanceTo(_vecB) < 0.08) {
          flyRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelFly);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });
      floorTex.dispose();
      signTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Addis Ababa Light Rail Transit presentation world"
    />
  );
}
