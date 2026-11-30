import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ChevronDown,
  ChevronUp,
  RotateCw,
  Sun,
  Moon,
  Layers,
  Camera,
} from 'lucide-react';
import { BodyType, CarListing } from '../types/car';
import { PAINT_FINISHES } from '../data/cars';
import { formatMileage, formatPriceUsd } from '../utils/format';

interface ThreeShowroomProps {
  cars: CarListing[];
  selectedCar: CarListing;
  onSelectCar: (car: CarListing) => void;
  onOpenDetail: (car: CarListing) => void;
}

type CameraPresetKey = 'hero' | 'front' | 'side' | 'rear' | 'top';

interface CameraPreset {
  key: CameraPresetKey;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { key: 'hero', label: 'Umumiy', pos: [4.2, 1.85, 4.6], target: [0, 0.65, 0] },
  { key: 'front', label: 'Oldindan', pos: [0, 1.3, 5.4], target: [0, 0.65, 0] },
  { key: 'side', label: 'Yon', pos: [5.6, 1.35, 0.1], target: [0, 0.65, 0] },
  { key: 'rear', label: 'Orqadan', pos: [0, 1.45, -5.4], target: [0, 0.65, 0] },
  { key: 'top', label: 'Yuqoridan', pos: [0.01, 6.2, 0.8], target: [0, 0.4, 0] },
];

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBodyProfileShape(bodyType: BodyType): {
  lowerShape: THREE.Shape;
  cabinShape: THREE.Shape;
  width: number;
  cabinWidth: number;
  wheelBaseHalf: number;
  wheelRadius: number;
  groundClearance: number;
} {
  if (bodyType === 'SUV' || bodyType === 'Krossover' || bodyType === 'Elektromobil') {
    const isFullSuv = bodyType === 'SUV';
    const len = isFullSuv ? 2.32 : 2.18;
    const height = isFullSuv ? 0.82 : 0.72;
    const hoodY = isFullSuv ? 0.78 : 0.66;

    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-len, 0.12);
    lowerShape.lineTo(len, 0.12);
    lowerShape.lineTo(len + 0.04, 0.45);
    lowerShape.lineTo(len - 0.1, hoodY);
    lowerShape.lineTo(0.88, hoodY + 0.06);
    lowerShape.lineTo(-len + 0.1, height);
    lowerShape.lineTo(-len - 0.03, 0.48);
    lowerShape.closePath();

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-len + 0.25, height - 0.02);
    cabinShape.lineTo(0.95, hoodY + 0.04);
    cabinShape.lineTo(0.42, height + (isFullSuv ? 0.56 : 0.48));
    cabinShape.lineTo(-len + 0.52, height + (isFullSuv ? 0.54 : 0.44));
    cabinShape.closePath();

    return {
      lowerShape,
      cabinShape,
      width: isFullSuv ? 1.94 : 1.86,
      cabinWidth: isFullSuv ? 1.56 : 1.48,
      wheelBaseHalf: isFullSuv ? 1.44 : 1.36,
      wheelRadius: isFullSuv ? 0.41 : 0.37,
      groundClearance: isFullSuv ? 0.24 : 0.2,
    };
  }

  if (bodyType === 'Kupe') {
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-2.15, 0.1);
    lowerShape.lineTo(2.22, 0.1);
    lowerShape.lineTo(2.26, 0.36);
    lowerShape.lineTo(2.05, 0.56);
    lowerShape.lineTo(0.76, 0.64);
    lowerShape.lineTo(-1.95, 0.66);
    lowerShape.lineTo(-2.16, 0.44);
    lowerShape.closePath();

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.62, 0.62);
    cabinShape.lineTo(0.72, 0.62);
    cabinShape.lineTo(0.18, 1.06);
    cabinShape.lineTo(-0.85, 1.05);
    cabinShape.closePath();

    return {
      lowerShape,
      cabinShape,
      width: 1.88,
      cabinWidth: 1.42,
      wheelBaseHalf: 1.34,
      wheelRadius: 0.36,
      groundClearance: 0.14,
    };
  }

  // Default: Sedan
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.22, 0.1);
  lowerShape.lineTo(2.24, 0.1);
  lowerShape.lineTo(2.28, 0.38);
  lowerShape.lineTo(2.08, 0.6);
  lowerShape.lineTo(0.86, 0.68);
  lowerShape.lineTo(-1.98, 0.7);
  lowerShape.lineTo(-2.22, 0.48);
  lowerShape.closePath();

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.68, 0.66);
  cabinShape.lineTo(0.84, 0.66);
  cabinShape.lineTo(0.32, 1.15);
  cabinShape.lineTo(-1.05, 1.14);
  cabinShape.closePath();

  return {
    lowerShape,
    cabinShape,
    width: 1.86,
    cabinWidth: 1.46,
    wheelBaseHalf: 1.38,
    wheelRadius: 0.35,
    groundClearance: 0.15,
  };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function ThreeShowroom({
  cars,
  selectedCar,
  onSelectCar,
  onOpenDetail,
}: ThreeShowroomProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [paintHex, setPaintHex] = useState<string>(selectedCar.colorHex);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('hero');
  const [studioMode, setStudioMode] = useState<'day' | 'night'>('day');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);

  // Sync paint hex when switching car
  useEffect(() => {
    setPaintHex(selectedCar.colorHex);
  }, [selectedCar.id, selectedCar.colorHex]);

  // Mutable refs for imperative Three.js scene updates without tearing down renderer
  const sceneStateRef = useRef({
    paintHex: selectedCar.colorHex,
    bodyType: selectedCar.bodyType,
    studioMode: 'day' as 'day' | 'night',
    autoRotate: false,
    explodeAmount: 0,
    presetTarget: CAMERA_PRESETS[0],
    transitionActive: false,
  });

  const handlersRef = useRef<{
    rebuildCar?: (bodyType: BodyType, colorHex: string) => void;
    updatePaint?: (colorHex: string) => void;
    updateLighting?: (mode: 'day' | 'night') => void;
    triggerPreset?: (preset: CameraPreset) => void;
    setAutoRotateMode?: (enabled: boolean) => void;
    requestRender?: () => void;
  }>({});

  // Keyboard shortcut H to hide/show controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main Three.js WebGL initialization (runs once)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 580;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f3f5);
    scene.fog = new THREE.Fog(0xf1f3f5, 12, 32);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS[0].pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.8;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.4;

    // Procedural Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting + RectAreaLight softboxes (GPU only)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f3f46, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(5.5, 8.5, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.9);
    rimLight.position.set(-5, 4.5, -5.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const overheadSoftbox = new THREE.RectAreaLight(0xffffff, 2.2, 6, 2.5);
      overheadSoftbox.position.set(0, 4.2, 0);
      overheadSoftbox.lookAt(0, 0.5, 0);
      scene.add(overheadSoftbox);
    }

    // Ground turntable & radial contact shadow
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      roughness: 0.72,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(18, 64), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const turntableMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      roughness: 0.42,
      metalness: 0.35,
    });
    const turntableMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.95, 3.05, 0.04, 64),
      turntableMat,
    );
    turntableMesh.position.y = 0.02;
    turntableMesh.receiveShadow = !isSoftwareGl;
    scene.add(turntableMesh);

    const ringGeo = new THREE.RingGeometry(2.88, 2.93, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.3,
      metalness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.042;
    scene.add(ringMesh);

    const contactTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.2),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.045;
    scene.add(contactShadow);

    // Car root container & materials
    const carRoot = new THREE.Group();
    carRoot.position.y = 0.04;
    scene.add(carRoot);

    const paintMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(sceneStateRef.current.paintHex),
      metalness: 0.68,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      metalness: 0.1,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.92,
      ior: 1.52,
      clearcoat: 1.0,
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.65,
      metalness: 0.18,
    });

    const alloyMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe4e4e7,
      metalness: 0.92,
      roughness: 0.16,
      anisotropy: 0.75,
    });

    const tireMaterial = new THREE.MeshStandardMaterial({
      color: 0x161618,
      roughness: 0.88,
      metalness: 0.04,
    });

    const caliperMaterial = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      metalness: 0.4,
    });

    const headlightMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.8,
      roughness: 0.1,
      metalness: 0.1,
    });

    const taillightMaterial = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    // Track disposable geometries created per car build
    let carGeometries: THREE.BufferGeometry[] = [];
    let bodyShellGroup: THREE.Group | null = null;
    let cabinGroup: THREE.Group | null = null;
    let wheelsGroup: THREE.Group | null = null;
    let currentExplode = 0;

    function buildCompositeCar(bodyType: BodyType, colorHex: string) {
      // Cleanup previous geometries
      carGeometries.forEach((g) => g.dispose());
      carGeometries = [];
      while (carRoot.children.length > 0) {
        carRoot.remove(carRoot.children[0]);
      }

      paintMaterial.color.set(colorHex);

      const spec = createBodyProfileShape(bodyType);
      const halfW = spec.width / 2;
      const halfCabW = spec.cabinWidth / 2;

      bodyShellGroup = new THREE.Group();
      cabinGroup = new THREE.Group();
      wheelsGroup = new THREE.Group();

      // 1. Lower Sculpted Chassis Body (ExtrudeGeometry with bevel)
      const lowerGeo = new THREE.ExtrudeGeometry(spec.lowerShape, {
        depth: spec.width - 0.12,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 4,
        curveSegments: 12,
      });
      lowerGeo.translate(0, spec.groundClearance, -(spec.width - 0.12) / 2);
      lowerGeo.rotateY(-Math.PI / 2);
      carGeometries.push(lowerGeo);

      const lowerMesh = new THREE.Mesh(lowerGeo, paintMaterial);
      lowerMesh.castShadow = !isSoftwareGl;
      lowerMesh.receiveShadow = !isSoftwareGl;
      bodyShellGroup.add(lowerMesh);

      // 2. Cabin Glasshouse (ExtrudeGeometry)
      const cabinGeo = new THREE.ExtrudeGeometry(spec.cabinShape, {
        depth: spec.cabinWidth - 0.08,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      cabinGeo.translate(0, spec.groundClearance, -(spec.cabinWidth - 0.08) / 2);
      cabinGeo.rotateY(-Math.PI / 2);
      carGeometries.push(cabinGeo);

      const cabinMesh = new THREE.Mesh(cabinGeo, glassMaterial);
      cabinMesh.castShadow = !isSoftwareGl;
      cabinGroup.add(cabinMesh);

      // 3. Roof Painted Canopy Cap
      const roofCapGeo = new THREE.BoxGeometry(
        spec.cabinWidth - 0.2,
        0.045,
        bodyType === 'SUV' ? 2.1 : 1.25,
      );
      carGeometries.push(roofCapGeo);
      const roofCap = new THREE.Mesh(roofCapGeo, paintMaterial);
      const roofY =
        spec.groundClearance +
        (bodyType === 'SUV' ? 1.38 : bodyType === 'Kupe' ? 1.07 : 1.16);
      const roofZ = bodyType === 'SUV' ? -0.42 : -0.35;
      roofCap.position.set(0, roofY, roofZ);
      cabinGroup.add(roofCap);

      // 4. Chassis Underbody Floor & Aero Splitter (Dark structural tray)
      const chassisGeo = new THREE.BoxGeometry(spec.width - 0.06, 0.09, 4.32);
      carGeometries.push(chassisGeo);
      const chassisMesh = new THREE.Mesh(chassisGeo, trimMaterial);
      chassisMesh.position.set(0, spec.groundClearance + 0.05, 0);
      chassisMesh.castShadow = !isSoftwareGl;
      carRoot.add(chassisMesh);

      // 5. Front Grille or EV Aero Fascia
      const grilleGeo = new THREE.BoxGeometry(
        bodyType === 'Elektromobil' ? 1.05 : 1.18,
        0.24,
        0.08,
      );
      carGeometries.push(grilleGeo);
      const grilleMesh = new THREE.Mesh(
        grilleGeo,
        bodyType === 'Elektromobil' ? paintMaterial : trimMaterial,
      );
      grilleMesh.position.set(0, spec.groundClearance + 0.28, 2.24);
      bodyShellGroup.add(grilleMesh);

      // 6. Dual LED Headlights
      const headlightGeo = new THREE.BoxGeometry(0.36, 0.075, 0.14);
      carGeometries.push(headlightGeo);
      [-halfW + 0.26, halfW - 0.26].forEach((xPos) => {
        const hl = new THREE.Mesh(headlightGeo, headlightMaterial);
        hl.position.set(xPos, spec.groundClearance + 0.44, 2.18);
        hl.rotation.y = xPos > 0 ? -0.18 : 0.18;
        bodyShellGroup!.add(hl);
      });

      // 7. Full-width Rear LED Taillight Bar
      const tailGeo = new THREE.BoxGeometry(spec.width - 0.22, 0.065, 0.09);
      carGeometries.push(tailGeo);
      const tailMesh = new THREE.Mesh(tailGeo, taillightMaterial);
      tailMesh.position.set(0, spec.groundClearance + 0.52, -2.18);
      bodyShellGroup.add(tailMesh);

      // 8. Rear Diffuser + Exhaust / Aero Trim
      const diffGeo = new THREE.BoxGeometry(spec.width - 0.24, 0.11, 0.14);
      carGeometries.push(diffGeo);
      const diffMesh = new THREE.Mesh(diffGeo, trimMaterial);
      diffMesh.position.set(0, spec.groundClearance + 0.14, -2.17);
      bodyShellGroup.add(diffMesh);

      // 9. Side Mirrors (Left & Right)
      const mirrorGeo = new THREE.BoxGeometry(0.18, 0.08, 0.12);
      carGeometries.push(mirrorGeo);
      [-halfCabW - 0.12, halfCabW + 0.12].forEach((xPos) => {
        const mirror = new THREE.Mesh(mirrorGeo, paintMaterial);
        mirror.position.set(xPos, spec.groundClearance + 0.72, 0.62);
        bodyShellGroup!.add(mirror);
      });

      // 10-12. Four Multi-Part Wheels (Tire, Rim, Brake Disc + Caliper)
      const tireGeo = new THREE.CylinderGeometry(
        spec.wheelRadius,
        spec.wheelRadius,
        0.26,
        32,
      );
      tireGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(
        spec.wheelRadius * 0.66,
        spec.wheelRadius * 0.66,
        0.27,
        24,
      );
      rimGeo.rotateZ(Math.PI / 2);
      const spokeGeo = new THREE.BoxGeometry(0.28, spec.wheelRadius * 1.18, 0.04);
      const caliperGeo = new THREE.BoxGeometry(0.1, 0.15, 0.12);

      carGeometries.push(tireGeo, rimGeo, spokeGeo, caliperGeo);

      const wheelOffsets: [number, number][] = [
        [-halfW + 0.06, spec.wheelBaseHalf],
        [halfW - 0.06, spec.wheelBaseHalf],
        [-halfW + 0.06, -spec.wheelBaseHalf],
        [halfW - 0.06, -spec.wheelBaseHalf],
      ];

      wheelOffsets.forEach(([wx, wz]) => {
        const wUnit = new THREE.Group();
        wUnit.position.set(wx, spec.wheelRadius, wz);

        const tire = new THREE.Mesh(tireGeo, tireMaterial);
        tire.castShadow = !isSoftwareGl;
        wUnit.add(tire);

        const rim = new THREE.Mesh(rimGeo, alloyMaterial);
        wUnit.add(rim);

        // Cross spokes for realistic alloy wheel silhouette
        for (let s = 0; s < 5; s++) {
          const spoke = new THREE.Mesh(spokeGeo, alloyMaterial);
          spoke.rotation.x = (s * Math.PI) / 5;
          wUnit.add(spoke);
        }

        const caliper = new THREE.Mesh(caliperGeo, caliperMaterial);
        caliper.position.set(wx > 0 ? -0.05 : 0.05, 0.04, -0.1);
        wUnit.add(caliper);

        wheelsGroup!.add(wUnit);
      });

      carRoot.add(bodyShellGroup);
      carRoot.add(cabinGroup);
      carRoot.add(wheelsGroup);
    }

    buildCompositeCar(
      sceneStateRef.current.bodyType,
      sceneStateRef.current.paintHex,
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced on-demand rendering + software WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth camera preset transition
        if (sceneStateRef.current.transitionActive) {
          const preset = sceneStateRef.current.presetTarget;
          _targetPos.set(...preset.pos);
          _targetLook.set(...preset.target);

          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 7, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 7, delta);

          if (
            camera.position.distanceTo(_targetPos) < 0.02 &&
            controls.target.distanceTo(_targetLook) < 0.02
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            sceneStateRef.current.transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // Smooth exploded-view separation
        const targetExplode = sceneStateRef.current.explodeAmount;
        if (Math.abs(currentExplode - targetExplode) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 8, delta);
          needsMoreFrames = true;
        } else {
          currentExplode = targetExplode;
        }

        if (bodyShellGroup && cabinGroup && wheelsGroup) {
          bodyShellGroup.position.y = currentExplode * 0.42;
          cabinGroup.position.y = currentExplode * 0.88;
          wheelsGroup.children.forEach((w, idx) => {
            const sign = idx % 2 === 0 ? -1 : 1;
            w.position.x =
              (sign * (createBodyProfileShape(sceneStateRef.current.bodyType).width / 2 - 0.06)) +
              sign * currentExplode * 0.38;
          });
        }

        if (sceneStateRef.current.autoRotate) {
          controls.autoRotate = !isSoftwareGl;
          if (isSoftwareGl) {
            carRoot.rotation.y += 0.04;
          }
          needsMoreFrames = true;
        } else {
          controls.autoRotate = false;
        }

        const didDamp = controls.update();
        if (didDamp && !isSoftwareGl) {
          // Only keep spinning while OrbitControls damping settles
          // Avoid infinite loop if damping factor is tiny
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel camera transition if user manually grabs controls
    const onControlStart = () => {
      sceneStateRef.current.transitionActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Expose imperative handlers to React UI state
    handlersRef.current = {
      rebuildCar: (bodyType, colorHex) => {
        buildCompositeCar(bodyType, colorHex);
        requestRender();
      },
      updatePaint: (colorHex) => {
        paintMaterial.color.set(colorHex);
        requestRender();
      },
      updateLighting: (mode) => {
        const isNight = mode === 'night';
        const bgHex = isNight ? 0x111318 : 0xf1f3f5;
        (scene.background as THREE.Color).setHex(bgHex);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.setHex(bgHex);
        }
        floorMat.color.setHex(isNight ? 0x181b22 : 0xe5e7eb);
        turntableMat.color.setHex(isNight ? 0x222630 : 0xd4d4d8);
        keyLight.intensity = isNight ? 1.45 : 1.85;
        hemiLight.intensity = isNight ? 0.5 : 0.85;
        rimLight.intensity = isNight ? 1.55 : 0.9;
        requestRender();
      },
      triggerPreset: (preset) => {
        sceneStateRef.current.presetTarget = preset;
        sceneStateRef.current.transitionActive = true;
        requestRender();
      },
      setAutoRotateMode: (enabled) => {
        sceneStateRef.current.autoRotate = enabled;
        requestRender();
      },
      requestRender,
    };

    // Initial render
    requestRender();

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      carGeometries.forEach((g) => g.dispose());
      floorMesh.geometry.dispose();
      floorMat.dispose();
      turntableMesh.geometry.dispose();
      turntableMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      contactTex.dispose();
      envTexture.dispose();

      paintMaterial.dispose();
      glassMaterial.dispose();
      trimMaterial.dispose();
      alloyMaterial.dispose();
      tireMaterial.dispose();
      caliperMaterial.dispose();
      headlightMaterial.dispose();
      taillightMaterial.dispose();

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Propagate React state changes into the existing Three.js scene
  useEffect(() => {
    sceneStateRef.current.bodyType = selectedCar.bodyType;
    sceneStateRef.current.paintHex = selectedCar.colorHex;
    handlersRef.current.rebuildCar?.(selectedCar.bodyType, selectedCar.colorHex);
  }, [selectedCar.id, selectedCar.bodyType, selectedCar.colorHex]);

  useEffect(() => {
    sceneStateRef.current.paintHex = paintHex;
    handlersRef.current.updatePaint?.(paintHex);
  }, [paintHex]);

  useEffect(() => {
    sceneStateRef.current.studioMode = studioMode;
    handlersRef.current.updateLighting?.(studioMode);
  }, [studioMode]);

  useEffect(() => {
    sceneStateRef.current.explodeAmount = explodeAmount;
    handlersRef.current.requestRender?.();
  }, [explodeAmount]);

  useEffect(() => {
    handlersRef.current.setAutoRotateMode?.(autoRotate);
  }, [autoRotate]);

  const handlePresetClick = (preset: CameraPreset) => {
    setActivePreset(preset.key);
    handlersRef.current.triggerPreset?.(preset);
  };

  const isNight = studioMode === 'night';

  return (
    <section aria-label="3D Avtosalon Ko'rinishi" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top section header outside the 3D canvas */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111315]">
            3D Avtosalon ko'rinishi
          </h1>
          <p className="text-sm text-[#5A616A] mt-1">
            Avtomobilni 360° aylantiring, kuzov rangini o'zgartiring va shassi qismlarini tekshiring.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Avtomobilni tanlash"
            value={selectedCar.id}
            onChange={(e) => {
              const found = cars.find((c) => c.id === e.target.value);
              if (found) onSelectCar(found);
            }}
            className="px-3.5 py-2 text-sm font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] focus:outline-2 focus:outline-[#1D4ED8] cursor-pointer"
          >
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.title} ({car.year})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onOpenDetail(selectedCar)}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Sotib olish / Batafsil
          </button>
        </div>
      </div>

      {/* Main 3D Viewport Container */}
      <div
        className={`relative w-full h-[540px] sm:h-[640px] rounded-2xl border overflow-hidden ${
          isNight ? 'border-zinc-800 bg-[#111318]' : 'border-zinc-200 bg-[#F1F3F5]'
        }`}
      >
        {/* Isolated WebGL Mount Ref (Zero React children inside) */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Fallback if WebGL unavailable */}
        {webglLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-100 p-6 text-center">
            <p className="text-base font-semibold text-[#111315] mb-1">
              3D grafik muhiti vaqtincha mavjud emas
            </p>
            <p className="text-sm text-[#5A616A] max-w-md">
              Qurilmangizda WebGL qo'llab-quvvatlanmagan yoki kontekst uzildi. Katalog orqali fotosuratlarni ko'rishingiz mumkin.
            </p>
          </div>
        )}

        {/* Top-Left Minimal Spec Overlay (Solid/RGBA, NO backdrop-blur over WebGL) */}
        <div
          className={`pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-5 px-4 py-3 rounded-xl border ${
            isNight
              ? 'bg-[#181B22]/95 border-zinc-700 text-white'
              : 'bg-white/95 border-zinc-200 text-[#111315]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs opacity-75 mb-0.5">
            <span>{selectedCar.bodyType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{selectedCar.year}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatMileage(selectedCar.mileage)}</span>
          </div>
          <div className="text-sm sm:text-base font-semibold">{selectedCar.title}</div>
          <div className="font-mono text-sm font-semibold tabular-nums text-[#1D4ED8] mt-0.5">
            {formatPriceUsd(selectedCar.price)}
          </div>
        </div>

        {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[900px] flex flex-col items-center z-10 pointer-events-none">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className={`pointer-events-auto mb-2 px-3.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors cursor-pointer ${
              isNight
                ? 'bg-[#181B22]/95 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                : 'bg-white/95 border-zinc-200 text-[#111315] hover:bg-zinc-50'
            }`}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Boshqaruv panelini ochish</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Boshqaruvni yashirish</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div
              className={`pointer-events-auto w-full rounded-xl border p-3 sm:p-4 shadow-lg flex flex-col gap-3 ${
                isNight
                  ? 'bg-[#181B22]/95 border-zinc-700 text-zinc-100'
                  : 'bg-white/95 border-zinc-200 text-[#111315]'
              }`}
            >
              {/* Row 1: Camera Presets + Lighting & AutoRotate */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-medium opacity-70 mr-1 flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5" />
                    Kamera:
                  </span>
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handlePresetClick(preset)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        activePreset === preset.key
                          ? 'bg-[#1D4ED8] text-white'
                          : isNight
                          ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          : 'bg-zinc-100 text-[#111315] hover:bg-zinc-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoRotate((prev) => !prev)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      autoRotate
                        ? 'bg-[#1D4ED8] text-white'
                        : isNight
                        ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        : 'bg-zinc-100 text-[#111315] hover:bg-zinc-200'
                    }`}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>360° Aylanish</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudioMode((prev) => (prev === 'day' ? 'night' : 'day'))}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isNight
                        ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                        : 'bg-zinc-100 text-[#111315] hover:bg-zinc-200'
                    }`}
                  >
                    {isNight ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{isNight ? "Yorug' studiya" : 'Tungi studiya'}</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Paint Swatches + Exploded Chassis Inspection Slider */}
              <div
                className={`pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isNight ? 'border-zinc-800' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium opacity-70 mr-1">Kuzov rangi:</span>
                  {PAINT_FINISHES.map((finish) => {
                    const active = paintHex.toLowerCase() === finish.hex.toLowerCase();
                    return (
                      <button
                        key={finish.hex}
                        type="button"
                        onClick={() => setPaintHex(finish.hex)}
                        title={finish.name}
                        aria-label={finish.name}
                        className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#1D4ED8] ring-offset-2 scale-110 border-zinc-400'
                            : 'border-zinc-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: finish.hex }}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5 min-w-[210px]">
                  <span className="text-xs font-medium opacity-70 flex items-center gap-1 whitespace-nowrap">
                    <Layers className="w-3.5 h-3.5" />
                    Shassi ajratish:
                  </span>
                  <input
                    type="range"
                    aria-label="Kuzov va shassi qismlarini ajratish"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodeAmount}
                    onChange={(e) => setExplodeAmount(parseFloat(e.target.value))}
                    className="w-28 accent-[#1D4ED8] cursor-pointer"
                  />
                  <span className="font-mono text-xs tabular-nums w-9 text-right">
                    {Math.round(explodeAmount * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
