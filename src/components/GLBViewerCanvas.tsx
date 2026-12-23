import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Loader2, AlertTriangle, Rotate3d } from 'lucide-react';
import { CYCLE_TOTAL_DURATION, sampleCyclePose } from '../data/cycle';

export type CameraPreset = 'iso' | 'front' | 'back' | 'top' | 'left' | 'right';

export interface MeshInfoItem {
  uuid: string;
  name: string;
  triangles: number;
  materialName: string;
}

export interface LoadedModelInfo {
  rootName: string;
  meshes: MeshInfoItem[];
  sizeRaw: { x: number; y: number; z: number };
  supportsCycle: boolean;
}

export interface CycleUiState {
  time: number;
  progress: number;
  stepIndex: number;
  stepTitle: string;
  shortTitle: string;
  descantMm: number;
  transPercent: number;
}

export interface ManualKinematics {
  transPercent: number; // 0 % bain -> 100 % moules
  descendMm: number; // 0..370 mm (plafonné selon zone)
}

export interface GLBViewerHandle {
  setView: (preset: CameraPreset) => void;
  fitCamera: () => void;
  capturePng: () => string | null;
}

interface Props {
  modelUrl?: string | null;
  localFiles?: File[];
  wireframe?: boolean;
  inoxMaterial?: boolean;
  explode?: number; // 0..1
  showGrid?: boolean;
  darkBg?: boolean;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  lightIntensity?: number; // 0.5..2
  clipEnabled?: boolean;
  clipAxis?: 'x' | 'y' | 'z';
  clipValue?: number; // 0..100 (% de coupe)
  hiddenUuids?: string[];
  highlightedUuid?: string | null;
  cyclePlaying?: boolean;
  cycleSpeed?: number;
  cycleSeek?: { time: number; nonce: number } | null;
  manualKinematics?: ManualKinematics | null;
  onModelLoaded?: (info: LoadedModelInfo) => void;
  onCycleUpdate?: (state: CycleUiState) => void;
  onSelectionByClick?: (uuid: string | null) => void;
  hintText?: string;
}

// Conservés dans les modèles 3SI même en mode "Inox brossé global"
const PRESERVE_INOX_KEYWORDS = ['Bande', 'bande', 'caoutchouc', 'Patin_caoutchouc', 'Huile', 'huile', 'Ecran', 'Arret_urgence', 'Voyant'];

function shouldPreserveMaterial(mat: THREE.Material, meshName: string): boolean {
  const mName = mat.name || '';
  for (const kw of PRESERVE_INOX_KEYWORDS) {
    if (mName.includes(kw) || meshName.includes(kw)) return true;
  }
  return false;
}

/** Texture procédurale de micro-rayures pour donner un effet inox brossé réaliste */
function createBrushedBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const y = Math.random() * 512;
    const x = Math.random() * 512;
    const len = 30 + Math.random() * 220;
    const shade = 110 + Math.floor(Math.random() * 36);
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
    ctx.lineWidth = 0.6 + Math.random() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 0.8);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 8;
  return tex;
}

export const GLBViewerCanvas = forwardRef<GLBViewerHandle, Props>(function GLBViewerCanvas(props, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHolderRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingLabel, setLoadingLabel] = useState('');

  // Refs vers les objets Three.js partagés avec les effets et le handle impératif
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelHolderRef = useRef<THREE.Group | null>(null); // contient le modèle chargé (groupes nommés à racine stable)
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const shadowPlaneRef = useRef<THREE.Mesh | null>(null);
  const lightsRef = useRef<THREE.DirectionalLight[]>([]);
  const modelBoundsRef = useRef<{ box: THREE.Box3; center: THREE.Vector3; radius: number } | null>(null);

  const inoxMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const bumpTexRef = useRef<THREE.CanvasTexture | null>(null);
  const clipPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1));

  // Groupes cinématiques trouvés dans le modèle courant
  const kinematicsRef = useRef<{
    items: { mobile: THREE.Object3D; plongeur: THREE.Object3D; homeZ: number }[];
    cycleClockTime: number;
    lastTickUi: number;
  }>({ items: [], cycleClockTime: 0, lastTickUi: 0 });

  // Props actuelles lues dans la boucle requestAnimationFrame sans recréer la boucle
  const liveRef = useRef(props);
  liveRef.current = props;

  // Callbacks stockés dans refs
  const onLoadedRef = useRef(props.onModelLoaded);
  onLoadedRef.current = props.onModelLoaded;
  const onCycleRef = useRef(props.onCycleUpdate);
  onCycleRef.current = props.onCycleUpdate;

  const emitCycleUi = (time: number) => {
    if (!onCycleRef.current) return;
    const pose = sampleCyclePose(time);
    onCycleRef.current({
      time: pose.time,
      progress: pose.progress,
      stepIndex: pose.stepIndex,
      stepTitle: pose.stepTitle,
      shortTitle: pose.shortTitle,
      descantMm: pose.descantMm,
      transPercent: pose.transPercent,
    });
  };

  const fitCameraInternal = (preset: CameraPreset = 'iso') => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const bInfo = modelBoundsRef.current;
    if (!camera || !controls || !bInfo) return;
    const { box, center, radius } = bInfo;
    const fovRad = THREE.MathUtils.degToRad(camera.fov);

    let dir = new THREE.Vector3(-1.25, 1.02, 1.55).normalize();
    switch (preset) {
      case 'iso':
        dir = new THREE.Vector3(-1.25, 1.02, 1.55).normalize();
        break;
      case 'front':
        dir = new THREE.Vector3(0, 0.12, 1).normalize();
        break;
      case 'back':
        dir = new THREE.Vector3(0, 0.12, -1).normalize();
        break;
      case 'top':
        dir = new THREE.Vector3(0, 1, 0.001).normalize();
        break;
      case 'left':
        dir = new THREE.Vector3(-1, 0.08, 0).normalize();
        break;
      case 'right':
        dir = new THREE.Vector3(1, 0.08, 0).normalize();
        break;
    }
    // Distance exacte calculée en projetant les 8 sommets de la boîte englobante dans le plan caméra
    dir.normalize();
    const F = dir.clone().negate(); // vecteur avant de la caméra (vers la cible)
    const R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0));
    if (R.lengthSq() < 1e-6) R.set(1, 0, 0);
    R.normalize();
    const U = new THREE.Vector3().crossVectors(R, F).normalize();
    const tanHalfV = Math.tan(fovRad / 2);
    const tanHalfH = Math.max(0.05, tanHalfV * (camera.aspect || 1.4));
    let maxReq = 0.2;
    for (const cx of [box.min.x, box.max.x]) {
      for (const cy of [box.min.y, box.max.y]) {
        for (const cz of [box.min.z, box.max.z]) {
          const v = new THREE.Vector3(cx - center.x, cy - center.y, cz - center.z);
          const depthAlongF = v.dot(F);
          const hx = Math.abs(v.dot(R));
          const hy = Math.abs(v.dot(U));
          const req = Math.max(hx / tanHalfH, hy / tanHalfV) - depthAlongF;
          if (req > maxReq) maxReq = req;
        }
      }
    }
    const dist = Math.max(0.5, maxReq * 1.13);

    const target = center.clone();
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.near = Math.max(0.005, dist / 200);
    camera.far = Math.max(200, dist * 30);
    camera.updateProjectionMatrix();
    controls.minDistance = Math.max(0.05, dist * 0.12);
    controls.maxDistance = dist * 6;
    controls.update();

    // Ajuster l'ombre directionnelle au volume de l'objet
    for (const light of lightsRef.current) {
      light.position.copy(center).add(new THREE.Vector3(-1.4, 2.8, 2.1).multiplyScalar(radius * 1.4));
      light.target.position.copy(center);
      light.target.updateMatrixWorld();
      const cam = light.shadow.camera as THREE.OrthographicCamera;
      const s = radius * 1.65;
      cam.left = -s;
      cam.right = s;
      cam.top = s;
      cam.bottom = -s;
      cam.near = 0.05;
      cam.far = radius * 10;
      cam.updateProjectionMatrix();
    }
    void box;
  };

  useImperativeHandle(ref, () => ({
    setView: (preset) => fitCameraInternal(preset),
    fitCamera: () => fitCameraInternal('iso'),
    capturePng: () => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) return null;
      const prevBg = scene.background;
      const bg = liveRef.current.darkBg ? 0x0d1726 : 0xd2dce8;
      scene.background = new THREE.Color(bg);
      renderer.render(scene, camera);
      const data = renderer.domElement.toDataURL('image/png');
      scene.background = prevBg;
      renderer.render(scene, camera);
      return data;
    },
  }));

  // -------------------------------------------------------------------------
  // Initialisation WebGL (une seule fois au montage du composant)
  // -------------------------------------------------------------------------
  useEffect(() => {
    const holder = canvasHolderRef.current;
    if (!holder) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setErrorMsg("Impossible d'initialiser WebGL sur ce navigateur. Vérifiez l'accélération matérielle.");
      setLoading(false);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.045);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.78;
    }
    envScene.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.02, 200);
    camera.position.set(-5, 3.5, 6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = true;
    controls.autoRotateSpeed = 1.1;

    // Lumières douces complétant les reflets environnementaux de l'atelier
    const hemi = new THREE.HemisphereLight(0xe8f0ff, 0x1e293b, 0.38);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.015;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight(0xdceaff, 0.42);
    fillLight.position.set(6, 4, -4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe6f0ff, 0.55);
    rimLight.position.set(3, 6, -6);
    scene.add(rimLight);

    lightsRef.current = [keyLight];

    // Grille au sol et plan de réception des ombres
    const grid = new THREE.GridHelper(20, 40, 0x475569, 0x7a8ba1);
    const gMat = grid.material as THREE.Material;
    gMat.transparent = true;
    gMat.opacity = 0.38;
    grid.visible = liveRef.current.showGrid !== false;
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.ShadowMaterial({ opacity: 0.2 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.002;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const modelHolder = new THREE.Group();
    modelHolder.name = 'ModelHolder';
    scene.add(modelHolder);

    // Matériau inox brossé réutilisable
    const bumpTex = createBrushedBumpTexture();
    const inoxMat = new THREE.MeshStandardMaterial({
      name: 'Inox_Brosse_Application',
      color: 0xb0bac6,
      metalness: 0.92,
      roughness: 0.3,
      bumpMap: bumpTex,
      bumpScale: 0.0018,
      envMapIntensity: 0.8,
    });
    inoxMatRef.current = inoxMat;
    bumpTexRef.current = bumpTex;

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    controlsRef.current = controls;
    modelHolderRef.current = modelHolder;
    gridRef.current = grid;
    shadowPlaneRef.current = shadowPlane;

    const resize = () => {
      const w = Math.max(1, holder.clientWidth);
      const h = Math.max(1, holder.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(holder);

    // Sélection par clic sur une pièce
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downPos) return;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (moved > 5) return; // l'utilisateur fait pivoter la vue
      const cb = liveRef.current.onSelectionByClick;
      if (!cb) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(modelHolder.children, true);
      const hit = hits.find((h) => h.object instanceof THREE.Mesh && h.object.visible);
      cb(hit ? (hit.object as THREE.Mesh).uuid : null);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const clock = new THREE.Clock();

    const applyPoseToKinematics = (timeSec: number) => {
      const kin = kinematicsRef.current;
      if (kin.items.length === 0) return;
      const pose = sampleCyclePose(timeSec);
      for (const item of kin.items) {
        item.mobile.position.z = item.homeZ + (pose.zMobile - 0.5);
        item.plongeur.position.y = pose.yPlongeur;
      }
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const p = liveRef.current;
      controls.autoRotate = !!p.autoRotate;
      controls.autoRotateSpeed = p.autoRotateSpeed ?? 1.1;
      controls.update();

      // Animation de cycle automatique (prioritaire)
      const kin = kinematicsRef.current;
      if (p.cyclePlaying && kin.items.length > 0) {
        kin.cycleClockTime = (kin.cycleClockTime + dt * (p.cycleSpeed ?? 1)) % CYCLE_TOTAL_DURATION;
        applyPoseToKinematics(kin.cycleClockTime);
        if (performance.now() - kin.lastTickUi > 80) {
          kin.lastTickUi = performance.now();
          emitCycleUi(kin.cycleClockTime);
        }
      } else if (p.manualKinematics && kin.items.length > 0) {
        // Mode manuel : translation et descente séparées avec interverrouillage de sécurité
        const tr = Math.max(0, Math.min(100, p.manualKinematics.transPercent));
        const requestedDesc = Math.max(0, p.manualKinematics.descendMm);
        // En zone intermédiaire de translation, les lames restent hautes ; en zone moules max 250 mm, zone bain max 370 mm
        const maxDesc = tr <= 8 ? 370 : tr >= 92 ? 250 : 50;
        const effectiveDesc = Math.min(requestedDesc, maxDesc);
        for (const item of kin.items) {
          item.mobile.position.z = item.homeZ - (tr / 100) * 0.5;
          item.plongeur.position.y = -effectiveDesc / 1000;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      // Libérer ressources modèle & lumières
      disposeObjectTree(modelHolder);
      scene.remove(modelHolder);
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      grid.geometry.dispose();
      gMat.dispose();
      envRT.dispose();
      inoxMat.dispose();
      bumpTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === holder) holder.removeChild(renderer.domElement);
      sceneRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  // -------------------------------------------------------------------------
  // Chargement du modèle (depuis une URL ou des fichiers locaux .glb)
  // -------------------------------------------------------------------------
  useEffect(() => {
    const holder = modelHolderRef.current;
    if (!holder) return;
    let cancelled = false;
    const localObjectUrls: string[] = [];

    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      setProgressPct(null);
      setLoadingLabel('');
      kinematicsRef.current.items = [];
      kinematicsRef.current.cycleClockTime = 0;

      // Nettoyer l'ancien modèle affiché
      disposeObjectTree(holder);
      modelHolderRef.current && (modelHolderRef.current.rotation.set(0, 0, 0));

      const loader = new GLTFLoader();
      const files = props.localFiles && props.localFiles.length > 0 ? props.localFiles : null;

      try {
        const loadedRoots: { root: THREE.Group; label: string }[] = [];

        if (files) {
          let offsetX = 0;
          const sizes: number[] = [];
          for (const f of files) {
            if (!f.name.toLowerCase().endsWith('.glb')) {
              throw new Error(`Le fichier « ${f.name} » n'est pas un fichier .glb. Sélectionnez un modèle glTF binaire (.glb).`);
            }
          }
          for (const f of files) {
            if (cancelled) return;
            setLoadingLabel(`Chargement de ${f.name}`);
            const url = URL.createObjectURL(f);
            localObjectUrls.push(url);
            const gltf = await loader.loadAsync(url, (ev) => {
              if (f.size > 0 && ev.total) setProgressPct(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
            });
            const root = gltf.scene as THREE.Group;
            root.name = root.name || f.name.replace(/\.glb$/i, '');
            const tmpBox = new THREE.Box3().setFromObject(root);
            const tmpSize = tmpBox.getSize(new THREE.Vector3());
            sizes.push(Math.max(0.5, tmpSize.x));
            root.position.x += offsetX;
            offsetX += tmpSize.x + Math.max(0.25, tmpSize.x * 0.15);
            loadedRoots.push({ root, label: f.name });
          }
          void sizes;
        } else if (props.modelUrl) {
          setLoadingLabel(props.modelUrl);
          const gltf = await loader.loadAsync(props.modelUrl, (ev) => {
            if (ev.total) setProgressPct(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          });
          loadedRoots.push({ root: gltf.scene as THREE.Group, label: props.modelUrl });
        } else {
          setLoading(false);
          return;
        }

        if (cancelled) {
          loadedRoots.forEach((r) => disposeObjectTree(r.root));
          return;
        }

        // Insérer dans le holder, poser les modèles au sol (y = 0)
        for (const lr of loadedRoots) {
          holder.add(lr.root);
        }
        holder.position.set(0, 0, 0);
        holder.updateMatrixWorld(true);

        // Pour un seul modèle : déplacer le modèle entier via gltf.scene racine parentée dans holder
        // Attention : PorteLamesMobile a pour parent racine gltf.scene (position 0,0,0) -> on translate les racines lr.root (qui SONT les racines) ?
        // Si on déplace lr.root.position, alors PorteLamesMobile (enfant de lr.root) garde ses positions locales -> sampleCyclePose reste exact !
        // (PorteLamesMobile.position.z est local à son parent lr.root, et on ne modifie pas PorteLamesMobile.position.x/y).
        const fullBox = new THREE.Box3();
        loadedRoots.forEach((lr) => {
          const b = new THREE.Box3().setFromObject(lr.root);
          fullBox.union(b);
        });
        const centerShift = new THREE.Vector3(
          -(fullBox.min.x + fullBox.max.x) / 2,
          -fullBox.min.y,
          -(fullBox.min.z + fullBox.max.z) / 2
        );
        for (const lr of loadedRoots) {
          lr.root.position.add(centerShift);
        }
        holder.updateMatrixWorld(true);

        // Recalculer la boîte englobante finale et lister les meshes & cinématique
        const box = new THREE.Box3().setFromObject(holder);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const radius = Math.max(0.35, size.length() * 0.5);
        modelBoundsRef.current = { box, center, radius };

        const meshesInfo: MeshInfoItem[] = [];
        let meshIndex = 1;
        holder.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            // Sauvegarder matériau et position initiale (pour vue éclatée / réinitialisation)
            if (!mesh.userData.originalMaterial) {
              mesh.userData.originalMaterial = mesh.material;
              // Réglage équilibré de la réflexion environnementale par type de matériau
              const matsList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              matsList.forEach((mm: THREE.Material) => {
                const ms = mm as THREE.MeshStandardMaterial;
                if ('envMapIntensity' in ms) {
                  if (mm.name.includes('Huile') || mm.name.includes('Bande') || mm.name.includes('caoutchouc')) {
                    ms.envMapIntensity = mm.name.includes('Huile') ? 0.28 : 0.22;
                  } else {
                    ms.envMapIntensity = 0.82;
                  }
                }
              });
            }
            if (!mesh.userData.basePosition) {
              mesh.userData.basePosition = mesh.position.clone();
              // Vecteur d'éclatement en coordonnées monde initiales
              const wp = mesh.getWorldPosition(new THREE.Vector3());
              const dir = wp.clone().sub(center);
              const distLen = dir.length();
              if (distLen < 0.001) dir.set((Math.random() - 0.5), 0.4, (Math.random() - 0.5));
              dir.normalize().multiplyScalar(radius * (0.45 + Math.min(1.2, distLen / Math.max(0.2, radius)) * 0.45));
              // Convertir direction monde -> direction locale sans échelle de translation (approx via parent)
              const parent = mesh.parent;
              if (parent) {
                const parentQuatInv = parent.getWorldQuaternion(new THREE.Quaternion()).invert();
                dir.applyQuaternion(parentQuatInv);
              }
              mesh.userData.explodeDir = dir;
            }
            const g = mesh.geometry as THREE.BufferGeometry;
            const tris = g.index ? Math.round(g.index.count / 3) : Math.round((g.attributes.position?.count || 0) / 3);
            const matName = Array.isArray(mesh.material)
              ? mesh.material.map((m) => m.name || 'mat').join(', ')
              : (mesh.material as THREE.Material).name || 'Matériau';
            meshesInfo.push({
              uuid: mesh.uuid,
              name: mesh.name && !mesh.name.startsWith('Piece_') ? mesh.name : `${mesh.name || 'Pièce'} ${meshIndex}`,
              triangles: tris,
              materialName: matName,
            });
            meshIndex++;
          }
        });

        // Repérer les groupes animables du cycle
        const kinItems: { mobile: THREE.Object3D; plongeur: THREE.Object3D; homeZ: number }[] = [];
        for (const lr of loadedRoots) {
          const mob = lr.root.getObjectByName('PorteLamesMobile');
          const plg = lr.root.getObjectByName('LamesPlongeur');
          if (mob && plg) {
            kinItems.push({ mobile: mob, plongeur: plg, homeZ: mob.position.z });
          }
        }
        kinematicsRef.current.items = kinItems;
        kinematicsRef.current.cycleClockTime = props.cycleSeek ? props.cycleSeek.time : 0;
        emitCycleUi(kinematicsRef.current.cycleClockTime);

        // Ajuster la grille et le plan d'ombre au nouveau modèle
        const grid = gridRef.current;
        if (grid) {
          grid.position.y = box.min.y - 0.001;
          grid.position.x = center.x;
          grid.position.z = center.z;
          const gridScale = Math.max(0.08, (radius * 4) / 20);
          grid.scale.set(gridScale, 1, gridScale);
        }
        const sp = shadowPlaneRef.current;
        if (sp) {
          sp.position.set(center.x, box.min.y - 0.002, center.z);
          const s = Math.max(5, radius * 6);
          sp.scale.set(s / 60, s / 60, 1);
        }

        setProgressPct(100);
        setLoading(false);
        if (!liveRef.current.cyclePlaying) {
          kinematicsRef.current.cycleClockTime = 0;
          emitCycleUi(0);
        }

        // Appliquer tout de suite les réglages actuels (matériaux, wireframe, grille, highlights...)
        applyModelStyleRef.current();

        fitCameraInternal('iso');

        onLoadedRef.current?.({
          rootName: loadedRoots.map((r) => r.label.split('/').pop() || r.label).join(' + '),
          meshes: meshesInfo,
          sizeRaw: { x: size.x, y: size.y, z: size.z },
          supportsCycle: kinItems.length > 0,
        });
      } catch (err: any) {
        if (cancelled) return;
        console.error('Erreur chargement GLB :', err);
        setLoading(false);
        setProgressPct(null);
        const msg = err?.message || String(err);
        setErrorMsg(
          msg.includes("n'est pas un fichier .glb")
            ? msg
            : `Impossible de charger ce fichier .glb. Vérifiez qu'il s'agit d'un fichier glTF binaire (.glb) valide non corrompu. Détail : ${msg.slice(0, 160)}`
        );
      }
    };

    load();
    return () => {
      cancelled = true;
      localObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [props.modelUrl, props.localFiles]);

  // -------------------------------------------------------------------------
  // Application des réglages visuels (matériaux, filaire, éclaté, coupe, masquage)
  // -------------------------------------------------------------------------
  const applyModelStyleRef = useRef<() => void>(() => {});
  applyModelStyleRef.current = () => {
    const holder = modelHolderRef.current;
    if (!holder) return;
    const p = liveRef.current;
    const inoxMat = inoxMatRef.current;

    // 1. Réinitialiser positions d'éclaté
    const meshes: THREE.Mesh[] = [];
    holder.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });

    for (const m of meshes) {
      // Position de base + éclatement
      const basePos = (m.userData.basePosition as THREE.Vector3) || m.position;
      m.position.copy(basePos);
      if (p.explode && p.explode > 0 && m.userData.explodeDir) {
        m.position.addScaledVector(m.userData.explodeDir as THREE.Vector3, p.explode);
      }

      // Visibilité par arbre de pièces
      const hiddenSet = new Set(p.hiddenUuids || []);
      m.visible = !hiddenSet.has(m.uuid);

      // Matériau de base (inox global ou original)
      if (m.userData.highlightClone) {
        // Le matériau cloné de surbrillance est géré plus bas
      }
      // Restaurer matériau d'origine avant choix du matériau courant (hors surbrillance)
      const origMat = m.userData.originalMaterial as THREE.Material | THREE.Material[];
      const currentMat = m.material;

      // Réinitialiser side pour coupe proprement sur matériaux existants
      const applyPropsOnMaterial = (mat: THREE.Material) => {
        if ((mat as any).wireframe !== undefined) {
          (mat as any).wireframe = !!p.wireframe;
        }
        const prevClipCount = mat.clippingPlanes ? mat.clippingPlanes.length : 0;
        mat.clippingPlanes = p.clipEnabled ? [clipPlaneRef.current] : [];
        if (prevClipCount !== mat.clippingPlanes.length) mat.needsUpdate = true;
        if ('side' in mat) {
          mat.side = p.clipEnabled ? THREE.DoubleSide : m.userData.baseSide ?? mat.side;
          if (m.userData.baseSide === undefined && mat.userData.__baseSide === undefined) {
            // capturer la valeur d'origine une fois
          }
        }
      };

      // Sauvegarder side d'origine sur matériau
      const initMat = (mat: THREE.Material) => {
        if (mat.userData.__origSide === undefined) {
          mat.userData.__origSide = mat.side;
        }
      };
      const matsToInit = Array.isArray(origMat) ? origMat : [origMat];
      matsToInit.forEach(initMat);
      const activeOrig = p.inoxMaterial && inoxMat ? matsToInit.map((mat) => (shouldPreserveMaterial(mat, m.name) ? mat : inoxMat)) : matsToInit;
      const resolvedMat = Array.isArray(origMat) ? activeOrig : activeOrig[0];

      // Retirer l'éventuel clone de surbrillance avant de changer de matériau standard
      if (m.userData.isHighlighting) {
        const tempMat = currentMat;
        m.userData.isHighlighting = false;
        m.material = resolvedMat;
        if (tempMat !== inoxMat && !matsToInit.includes(tempMat as THREE.Material)) {
          (tempMat as THREE.Material).dispose?.();
        }
      } else if (m.material !== resolvedMat && (!Array.isArray(m.material) || m.material.length !== activeOrig.length)) {
        m.material = resolvedMat;
      } else {
        m.material = resolvedMat;
      }

      // Surbrillance d'un seul mesh sélectionné (sans affecter les autres meshes partageant le matériau)
      if (p.highlightedUuid && m.uuid === p.highlightedUuid) {
        const baseMat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
        const clone = baseMat.clone() as THREE.MeshStandardMaterial;
        if ('emissive' in clone) {
          clone.emissive = new THREE.Color(0x2563eb);
          clone.emissiveIntensity = 0.38;
        }
        clone.needsUpdate = true;
        m.material = clone;
        m.userData.isHighlighting = true;
      }

      // Propriétés filaire / clipping sur les matériaux actifs finaux
      const finalMats = Array.isArray(m.material) ? m.material : [m.material];
      finalMats.forEach((mat) => {
        initMat(mat);
        applyPropsOnMaterial(mat);
        if ('side' in mat && !p.clipEnabled) {
          mat.side = mat.userData.__origSide;
        }
      });
    }

    // Grille
    if (gridRef.current) {
      gridRef.current.visible = p.showGrid !== false;
      const gridMat = gridRef.current.material as THREE.Material;
      gridMat.opacity = p.darkBg ? 0.32 : 0.4;
    }

    // Intensité des lumières principales
    for (const l of lightsRef.current) {
      l.intensity = 1.45 * (p.lightIntensity ?? 1);
    }
  };

  useEffect(() => {
    applyModelStyleRef.current();
  }, [
    props.wireframe,
    props.inoxMaterial,
    props.explode,
    props.showGrid,
    props.darkBg,
    props.clipEnabled,
    props.clipAxis,
    props.hiddenUuids,
    props.highlightedUuid,
    props.localFiles,
    props.modelUrl,
  ]);

  // Mise à jour du plan de coupe lorsque le curseur bouge (sans recompiler)
  useEffect(() => {
    const holder = modelHolderRef.current;
    if (!holder || !modelBoundsRef.current) return;
    const box = modelBoundsRef.current.box;
    const axis = props.clipAxis || 'y';
    const minV = box.min[axis];
    const maxV = box.max[axis];
    const pct = Math.max(0, Math.min(100, props.clipValue ?? 50)) / 100;
    const planeCoord = maxV - pct * (maxV - minV);
    const n = new THREE.Vector3();
    n[axis] = -1; // conserve les points tels que -coord + constant >= 0 => coord <= planeCoord
    clipPlaneRef.current.set(n, planeCoord);
    // Affecter position du plan selon son orientation
    clipPlaneRef.current.normal.copy(n).normalize();
    clipPlaneRef.current.constant = -planeCoord * clipPlaneRef.current.normal[axis];
  }, [props.clipEnabled, props.clipAxis, props.clipValue, props.modelUrl, props.localFiles]);

  // Gestion des sauts manuels dans le cycle (seek depuis la vidéo / curseur)
  useEffect(() => {
    if (!props.cycleSeek) return;
    const t = props.cycleSeek.time;
    const kin = kinematicsRef.current;
    kin.cycleClockTime = t;
    emitCycleUi(t);
    // Appliquer immédiatement la pose correspondante (aussi bien en pause qu'en lecture, sauf mode manuel actif)
    if (!liveRef.current.manualKinematics) {
      const pose = sampleCyclePose(t);
      for (const item of kin.items) {
        item.mobile.position.z = item.homeZ + (pose.zMobile - 0.5);
        item.plongeur.position.y = pose.yPlongeur;
      }
    }
  }, [props.cycleSeek]);

  // En pause (ou sortie du mode manuel), conserver la pose courante du cycle au lieu de revenir brutalement à l'origine
  useEffect(() => {
    if (!props.cyclePlaying && !props.manualKinematics) {
      const kin = kinematicsRef.current;
      const pose = sampleCyclePose(kin.cycleClockTime);
      for (const item of kin.items) {
        item.mobile.position.z = item.homeZ + (pose.zMobile - 0.5);
        item.plongeur.position.y = pose.yPlongeur;
      }
    }
  }, [props.cyclePlaying, props.manualKinematics, props.localFiles, props.modelUrl]);

  const containerBgClass = props.darkBg
    ? 'from-[#0b1524] via-[#132238] to-[#1d3250]'
    : 'from-[#c7d3e0] via-[#d9e2ec] to-[#bccad9]';

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${containerBgClass}`}
    >
      <div ref={canvasHolderRef} className="absolute inset-0" />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/25 backdrop-blur-[2px] pointer-events-none z-10">
          <div className="bg-white/95 rounded-2xl shadow-xl px-6 py-5 flex flex-col items-center gap-3 border border-slate-200 max-w-xs text-center">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <div className="font-semibold text-slate-800 text-sm">Chargement du modèle 3D…</div>
            {loadingLabel && (
              <div className="text-xs text-slate-500 break-all max-w-[260px]">
                {loadingLabel.split('/').pop()}
              </div>
            )}
            {progressPct !== null && (
              <div className="w-full">
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{progressPct} %</div>
              </div>
            )}
          </div>
        </div>
      )}

      {errorMsg && !loading && (
        <div className="absolute inset-0 flex items-center justify-center p-4 z-20">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md border border-red-100 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="font-bold text-slate-900 mb-2">Erreur d'affichage 3D</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {!loading && !errorMsg && props.hintText && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 bg-slate-900/75 text-white text-[11px] px-3 py-1.5 rounded-full backdrop-blur flex items-center gap-1.5 whitespace-nowrap">
          <Rotate3d className="w-3.5 h-3.5 text-blue-300" />
          {props.hintText}
        </div>
      )}
    </div>
  );
});

function disposeObjectTree(obj: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.geometry) geometries.add(m.geometry);
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => materials.add(mat));
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((mat) => {
    // Ne pas disposer les matériaux partagés de l'application (ex. inox global)
    if (mat.name === 'Inox_Brosse_Application') return;
    mat.dispose();
  });
  obj.clear();
}
