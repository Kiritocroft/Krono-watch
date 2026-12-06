import * as THREE from 'three';
import {
  createArchimedeanHairspringGeometry,
  createDauphineHandGeometry,
  createEscapeWheelGeometry,
  createOpenworkedMainplateGeometry,
  createSpokedGearGeometry,
  createTourbillonCageGeometry,
  createUpperBridgeGeometry,
  createWatchLugGeometry,
} from './gearGeometry';
import {
  createCotesDeGeneveTexture,
  createHorologyEnvMap,
  createPerlageTexture,
  createRadialSunburstTexture,
} from './metalTextures';
import {
  createReticleBackdropMaterial,
  createSapphireCrystalMaterial,
  createXRayShaderMaterial,
} from './xrayShaders';

export type CameraPreset = 'dial' | 'tourbillon' | 'profile' | 'train';
export type ThemeMode = 'light' | 'xray';
export type BeatRateHz = 3 | 4 | 5;

export interface TourbillonState {
  theme: ThemeMode;
  beatHz: BeatRateHz;
  explode: number;
  cameraPreset: CameraPreset;
  paused: boolean;
  reducedMotion: boolean;
}

interface CameraGoal {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<CameraPreset, CameraGoal> = {
  dial: {
    pos: new THREE.Vector3(0.42, -0.08, 10.7),
    target: new THREE.Vector3(0, 0, 0),
  },
  tourbillon: {
    pos: new THREE.Vector3(0.45, -1.4, 4.15),
    target: new THREE.Vector3(0, -0.92, 0.12),
  },
  profile: {
    pos: new THREE.Vector3(7.5, -1.05, 7.6),
    target: new THREE.Vector3(0, -0.04, 0.22),
  },
  train: {
    pos: new THREE.Vector3(-0.35, 1.05, 5.5),
    target: new THREE.Vector3(0.05, 0.32, 0.05),
  },
};

interface SwappableEntry {
  mesh: THREE.Mesh | THREE.InstancedMesh;
  solidMat: THREE.Material;
  xrayMat: THREE.ShaderMaterial;
}

export class TourbillonScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envMap: THREE.Texture;
  private textures: THREE.Texture[] = [];

  private rootGroup = new THREE.Group();
  private layerCaseback = new THREE.Group();
  private layerMainplate = new THREE.Group();
  private layerTrain = new THREE.Group();
  private layerBridges = new THREE.Group();
  private layerTourbillon = new THREE.Group();
  private layerDial = new THREE.Group();
  private layerCrystal = new THREE.Group();

  private barrelMesh!: THREE.Mesh;
  private centerWheelMesh!: THREE.Mesh;
  private thirdWheelMesh!: THREE.Mesh;
  private fourthWheelMesh!: THREE.Mesh;
  private tourbillonCarriage = new THREE.Group();
  private escapeWheelMesh!: THREE.Mesh;
  private balanceAssembly = new THREE.Group();
  private hairspringMesh!: THREE.Mesh;
  private hourHandPivot = new THREE.Group();
  private minuteHandPivot = new THREE.Group();
  private secondHandPivot = new THREE.Group();

  private reticleMat!: THREE.ShaderMaterial;
  private crystalMat!: THREE.ShaderMaterial;
  private swappables: SwappableEntry[] = [];
  private xrayMaterials: THREE.ShaderMaterial[] = [];

  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fillLight!: THREE.HemisphereLight;
  private rubyAccentLight!: THREE.PointLight;

  private state: TourbillonState;
  private currentExplode = 0;
  private currentCamPos = CAMERA_PRESETS.dial.pos.clone();
  private currentCamTarget = CAMERA_PRESETS.dial.target.clone();
  private bgCurrent = new THREE.Color(0xe9e3d5);
  private bgGoal = new THREE.Color(0xe9e3d5);

  private orbitYaw = 0;
  private orbitPitch = 0;
  private targetOrbitYaw = 0;
  private targetOrbitPitch = 0;
  private dragging = false;
  private pointerStartX = 0;
  private pointerStartY = 0;

  private simTime = 0;
  private lastBeatIndex = -1;
  private onTickCallback?: () => void;
  private clock = new THREE.Clock();
  private isVisible = true;
  private isDisposed = false;
  private fixedTime: number | null = null;

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  constructor(
    container: HTMLElement,
    initialState: TourbillonState,
    onTick?: () => void
  ) {
    this.container = container;
    this.state = { ...initialState };
    this.onTickCallback = onTick;

    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('t');
    if (tParam !== null && !Number.isNaN(Number.parseFloat(tParam))) {
      this.fixedTime = Number.parseFloat(tParam);
    }

    this.scene = new THREE.Scene();
    const initialBg = initialState.theme === 'xray' ? 0x0c0c0f : 0xe9e3d5;
    this.bgCurrent.setHex(initialBg);
    this.bgGoal.setHex(initialBg);
    this.scene.background = this.bgCurrent.clone();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.camera.position.copy(CAMERA_PRESETS[initialState.cameraPreset].pos);
    this.currentCamPos.copy(this.camera.position);
    this.currentCamTarget.copy(CAMERA_PRESETS[initialState.cameraPreset].target);
    this.currentExplode = initialState.explode;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(this.renderer.domElement);

    this.envMap = createHorologyEnvMap(this.renderer);
    this.scene.environment = this.envMap;

    this.setupLights();
    this.buildAssembly();
    this.applyThemeImmediate(this.state.theme);

    this.bindPointerEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisible = entry ? entry.isIntersecting : true;
        if (this.isVisible) {
          this.clock.getDelta();
        }
      },
      { threshold: 0.04 }
    );
    this.intersectionObserver.observe(container);

    if (this.fixedTime !== null) {
      this.currentExplode = this.state.explode;
      this.stepSimulation(this.fixedTime, 0, true);
      this.renderer.render(this.scene, this.camera);
      (window as unknown as { __krono3dReady?: boolean }).__krono3dReady = true;
    } else {
      this.clock.start();
      this.renderer.setAnimationLoop(() => this.animate());
    }
  }

  private setupLights(): void {
    this.fillLight = new THREE.HemisphereLight(0xfffdf8, 0x3b3936, 1.25);
    this.scene.add(this.fillLight);

    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 2.7);
    this.keyLight.position.set(4.8, 6.5, 8.2);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xffe6c4, 1.75);
    this.rimLight.position.set(-6.0, -3.2, 5.6);
    this.scene.add(this.rimLight);

    this.rubyAccentLight = new THREE.PointLight(0xf59e0b, 1.4, 9);
    this.rubyAccentLight.position.set(0, -0.92, 1.6);
    this.scene.add(this.rubyAccentLight);
  }

  private registerMesh(
    mesh: THREE.Mesh | THREE.InstancedMesh,
    solidMat: THREE.Material,
    accentWeight = 0.08,
    opacity = 0.92
  ): void {
    const xrayMat = createXRayShaderMaterial({ accentWeight, opacity });
    this.xrayMaterials.push(xrayMat);
    this.swappables.push({ mesh, solidMat, xrayMat });
  }

  private buildAssembly(): void {
    const geneveTex = createCotesDeGeneveTexture();
    const sunburstTex = createRadialSunburstTexture();
    const perlageTex = createPerlageTexture();
    this.textures.push(geneveTex, sunburstTex, perlageTex);

    const matTitanium = new THREE.MeshStandardMaterial({
      color: 0xcbc7bf,
      metalness: 0.84,
      roughness: 0.25,
      roughnessMap: sunburstTex,
      bumpMap: sunburstTex,
      bumpScale: 0.015,
    });

    const matDarkBridge = new THREE.MeshStandardMaterial({
      color: 0x56575e,
      metalness: 0.72,
      roughness: 0.34,
      map: geneveTex,
      roughnessMap: geneveTex,
      bumpMap: geneveTex,
      bumpScale: 0.028,
    });

    const matPerlagePlate = new THREE.MeshStandardMaterial({
      color: 0x3b3c42,
      metalness: 0.68,
      roughness: 0.42,
      map: perlageTex,
      bumpMap: perlageTex,
      bumpScale: 0.025,
    });

    const matChapterSlate = new THREE.MeshStandardMaterial({
      color: 0x2c2d33,
      metalness: 0.58,
      roughness: 0.36,
      roughnessMap: sunburstTex,
    });

    const matBrass = new THREE.MeshStandardMaterial({
      color: 0xd5a764,
      metalness: 0.9,
      roughness: 0.22,
      roughnessMap: sunburstTex,
      bumpMap: sunburstTex,
      bumpScale: 0.014,
    });

    const matPolishedSteel = new THREE.MeshStandardMaterial({
      color: 0xf2f0eb,
      metalness: 0.94,
      roughness: 0.13,
    });

    const matBluedScrew = new THREE.MeshStandardMaterial({
      color: 0x25538f,
      metalness: 0.86,
      roughness: 0.18,
    });

    const matRuby = new THREE.MeshPhysicalMaterial({
      color: 0xc81e1e,
      emissive: 0x520909,
      emissiveIntensity: 0.4,
      metalness: 0.05,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    const matAccentSignal = new THREE.MeshStandardMaterial({
      color: 0xc2441b,
      metalness: 0.38,
      roughness: 0.28,
    });

    // Precision radial reticle backdrop plane
    this.reticleMat = createReticleBackdropMaterial();
    const reticlePlane = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), this.reticleMat);
    reticlePlane.position.z = -1.75;
    this.rootGroup.add(reticlePlane);

    // Layer 0: Caseback outer flange + recessed Perlage sub-baseplate + 4 sculpted lugs + fluted winding crown
    const casebackRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.38, 0.14, 24, 96),
      matTitanium
    );
    this.registerMesh(casebackRing, matTitanium, 0.06, 0.72);
    this.layerCaseback.add(casebackRing);

    const perlageBackDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.26, 72),
      matPerlagePlate
    );
    perlageBackDisc.position.z = -0.22;
    this.registerMesh(perlageBackDisc, matPerlagePlate, 0.04, 0.38);
    this.layerCaseback.add(perlageBackDisc);

    // Sculpted Grade 5 titanium lugs at 12 & 6 o'clock
    const lugGeo = createWatchLugGeometry();
    const lugOffsets: Array<[number, number, number]> = [
      [-1.08, 2.58, 0],
      [1.08, 2.58, 0],
      [-1.08, -2.58, Math.PI],
      [1.08, -2.58, Math.PI],
    ];
    for (const [lx, ly, lrot] of lugOffsets) {
      const lug = new THREE.Mesh(lugGeo, matTitanium);
      lug.position.set(lx, ly, 0.02);
      lug.rotation.z = lrot;
      this.registerMesh(lug, matTitanium, 0.08, 0.65);
      this.layerCaseback.add(lug);
    }

    // Knurled winding crown & stem tube at 3 o'clock
    const crownGroup = new THREE.Group();
    crownGroup.position.set(2.74, 0, 0.06);
    const crownStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.28, 18).rotateZ(Math.PI / 2),
      matPolishedSteel
    );
    crownStem.position.x = -0.14;
    const crownHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.26, 24).rotateZ(Math.PI / 2),
      matTitanium
    );
    const crownAccentBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.022, 12, 32).rotateY(Math.PI / 2),
      matAccentSignal
    );
    this.registerMesh(crownStem, matPolishedSteel, 0.22, 0.85);
    this.registerMesh(crownHead, matTitanium, 0.18, 0.85);
    this.registerMesh(crownAccentBand, matAccentSignal, 0.9, 0.96);
    crownGroup.add(crownStem, crownHead, crownAccentBand);
    this.layerCaseback.add(crownGroup);

    // Layer 1: Openworked Mainplate + bright chamfered aperture rings + 16 instanced blued screws
    const mainplateGeo = createOpenworkedMainplateGeometry(2.18, 0.16);
    const mainplate = new THREE.Mesh(mainplateGeo, matDarkBridge);
    this.registerMesh(mainplate, matDarkBridge, 0.08, 0.78);
    this.layerMainplate.add(mainplate);

    const apertureRims: Array<[number, number, number]> = [
      [-0.82, 0.82, 0.625],
      [0.95, 0.56, 0.505],
    ];
    for (const [ax, ay, ar] of apertureRims) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(ar, 0.024, 14, 48), matPolishedSteel);
      rim.position.set(ax, ay, 0.09);
      this.registerMesh(rim, matPolishedSteel, 0.32, 0.9);
      this.layerMainplate.add(rim);
    }

    const screwGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16);
    screwGeo.rotateX(Math.PI / 2);
    const screwCount = 16;
    const screwsInstanced = new THREE.InstancedMesh(screwGeo, matBluedScrew, screwCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < screwCount; i++) {
      const angle = (i / screwCount) * Math.PI * 2 + 0.12;
      const r = i % 2 === 0 ? 1.98 : 1.72;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.09);
      dummy.rotation.set(0, 0, angle);
      dummy.updateMatrix();
      screwsInstanced.setMatrixAt(i, dummy.matrix);
    }
    screwsInstanced.instanceMatrix.needsUpdate = true;
    this.registerMesh(screwsInstanced, matBluedScrew, 0.35, 0.9);
    this.layerMainplate.add(screwsInstanced);

    // Layer 2: Meshing Gear Train (exact center distances for physical mesh)
    // Barrel (-0.82, 0.82) r=0.64 -> Center (0, 0.16) r=0.42 -> Third (0.95, 0.56) r=0.60 -> Fourth (0.86, -0.44) r=0.40
    this.barrelMesh = new THREE.Mesh(
      createSpokedGearGeometry({
        teeth: 52,
        pitchRadius: 0.64,
        thickness: 0.16,
        spokes: 6,
        hubRadius: 0.22,
        rimWidth: 0.09,
      }),
      matTitanium
    );
    this.barrelMesh.position.set(-0.82, 0.82, -0.02);
    this.registerMesh(this.barrelMesh, matTitanium, 0.16, 0.88);
    this.layerTrain.add(this.barrelMesh);

    const barrelArbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.22, 24).rotateX(Math.PI / 2),
      matPolishedSteel
    );
    barrelArbor.position.set(-0.82, 0.82, 0.01);
    this.registerMesh(barrelArbor, matPolishedSteel, 0.2, 0.9);
    this.layerTrain.add(barrelArbor);

    this.centerWheelMesh = new THREE.Mesh(
      createSpokedGearGeometry({
        teeth: 40,
        pitchRadius: 0.42,
        thickness: 0.11,
        spokes: 5,
      }),
      matBrass
    );
    this.centerWheelMesh.position.set(0, 0.16, 0.01);
    this.registerMesh(this.centerWheelMesh, matBrass, 0.34, 0.92);
    this.layerTrain.add(this.centerWheelMesh);

    this.thirdWheelMesh = new THREE.Mesh(
      createSpokedGearGeometry({
        teeth: 48,
        pitchRadius: 0.6,
        thickness: 0.1,
        spokes: 5,
      }),
      matBrass
    );
    this.thirdWheelMesh.position.set(0.95, 0.56, 0.02);
    this.registerMesh(this.thirdWheelMesh, matBrass, 0.28, 0.9);
    this.layerTrain.add(this.thirdWheelMesh);

    this.fourthWheelMesh = new THREE.Mesh(
      createSpokedGearGeometry({
        teeth: 34,
        pitchRadius: 0.4,
        thickness: 0.1,
        spokes: 4,
      }),
      matPolishedSteel
    );
    this.fourthWheelMesh.position.set(0.86, -0.44, 0.03);
    this.registerMesh(this.fourthWheelMesh, matPolishedSteel, 0.42, 0.92);
    this.layerTrain.add(this.fourthWheelMesh);

    // Synthetic ruby jewel bearings at every train pivot
    const rubyGeo = new THREE.TorusGeometry(0.085, 0.034, 14, 28);
    const jewelPositions: Array<[number, number, number]> = [
      [-0.82, 0.82, 0.11],
      [0, 0.16, 0.1],
      [0.95, 0.56, 0.1],
      [0.86, -0.44, 0.1],
      [0, -0.92, 0.18],
    ];
    for (const [jx, jy, jz] of jewelPositions) {
      const jewel = new THREE.Mesh(rubyGeo, matRuby);
      jewel.position.set(jx, jy, jz);
      this.registerMesh(jewel, matRuby, 0.92, 0.98);
      this.layerTrain.add(jewel);
    }

    // Layer 3: Sculpted Architectural Bridges
    const upperBridge = new THREE.Mesh(createUpperBridgeGeometry(0.1), matTitanium);
    upperBridge.position.set(0, 0.2, 0.18);
    this.registerMesh(upperBridge, matTitanium, 0.14, 0.85);
    this.layerBridges.add(upperBridge);

    const tourbillonRingBezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.89, 0.045, 16, 64),
      matPolishedSteel
    );
    tourbillonRingBezel.position.set(0, -0.92, 0.16);
    this.registerMesh(tourbillonRingBezel, matPolishedSteel, 0.52, 0.95);
    this.layerBridges.add(tourbillonRingBezel);

    // Layer 4: 60-Second Flying Tourbillon at 6 o'clock (0, -0.92)
    this.tourbillonCarriage.position.set(0, -0.92, 0.04);

    const cageLower = new THREE.Mesh(createTourbillonCageGeometry(0.76, 0.065), matPolishedSteel);
    cageLower.position.z = -0.05;
    this.registerMesh(cageLower, matPolishedSteel, 0.55, 0.95);
    this.tourbillonCarriage.add(cageLower);

    const cageUpper = new THREE.Mesh(createTourbillonCageGeometry(0.74, 0.055), matPolishedSteel);
    cageUpper.position.z = 0.15;
    this.registerMesh(cageUpper, matPolishedSteel, 0.65, 0.96);
    this.tourbillonCarriage.add(cageUpper);

    // Escape wheel inside carriage
    this.escapeWheelMesh = new THREE.Mesh(
      createEscapeWheelGeometry(15, 0.34, 0.05),
      matAccentSignal
    );
    this.escapeWheelMesh.position.set(0.24, 0.18, 0.02);
    this.registerMesh(this.escapeWheelMesh, matAccentSignal, 0.95, 0.98);
    this.tourbillonCarriage.add(this.escapeWheelMesh);

    // Balance wheel + 8 gold timing weights + breathing Archimedean hairspring
    const balanceRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.045, 16, 64),
      matBrass
    );
    this.registerMesh(balanceRim, matBrass, 0.85, 0.96);
    this.balanceAssembly.add(balanceRim);

    const balanceCrossbar = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.065, 0.045),
      matBrass
    );
    this.registerMesh(balanceCrossbar, matBrass, 0.72, 0.94);
    this.balanceAssembly.add(balanceCrossbar);

    const weightGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.075, 12);
    const timingWeights = new THREE.InstancedMesh(weightGeo, matPolishedSteel, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      dummy.position.set(Math.cos(a) * 0.61, Math.sin(a) * 0.61, 0);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.updateMatrix();
      timingWeights.setMatrixAt(i, dummy.matrix);
    }
    timingWeights.instanceMatrix.needsUpdate = true;
    this.registerMesh(timingWeights, matPolishedSteel, 0.95, 0.98);
    this.balanceAssembly.add(timingWeights);

    this.balanceAssembly.position.z = 0.05;
    this.tourbillonCarriage.add(this.balanceAssembly);

    this.hairspringMesh = new THREE.Mesh(
      createArchimedeanHairspringGeometry(6, 0.08, 0.38, 0.011),
      matBluedScrew
    );
    this.hairspringMesh.position.z = 0.095;
    this.registerMesh(this.hairspringMesh, matBluedScrew, 0.98, 1.0);
    this.tourbillonCarriage.add(this.hairspringMesh);

    const capJewel = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), matRuby);
    capJewel.scale.set(1, 1, 0.45);
    capJewel.position.z = 0.2;
    this.registerMesh(capJewel, matRuby, 1.0, 1.0);
    this.tourbillonCarriage.add(capJewel);

    this.layerTourbillon.add(this.tourbillonCarriage);

    // Layer 5: Outer Bezel, Chapter Ring, 60 Minute Indices, 12 Hour Batons & Sculpted Hands
    const outerCaseBezel = new THREE.Mesh(
      new THREE.TorusGeometry(2.44, 0.17, 28, 96),
      matTitanium
    );
    outerCaseBezel.position.z = 0.22;
    this.registerMesh(outerCaseBezel, matTitanium, 0.12, 0.84);
    this.layerDial.add(outerCaseBezel);

    const chapterRing = new THREE.Mesh(
      new THREE.RingGeometry(2.04, 2.34, 80),
      matChapterSlate
    );
    chapterRing.position.z = 0.31;
    this.registerMesh(chapterRing, matChapterSlate, 0.1, 0.62);
    this.layerDial.add(chapterRing);

    const minuteGeo = new THREE.BoxGeometry(0.024, 0.12, 0.032);
    const minuteTicks = new THREE.InstancedMesh(minuteGeo, matPolishedSteel, 60);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const isHour = i % 5 === 0;
      const r = isHour ? 2.15 : 2.21;
      dummy.position.set(Math.sin(a) * r, Math.cos(a) * r, 0.34);
      dummy.rotation.set(0, 0, -a);
      dummy.scale.set(isHour ? 2.1 : 0.9, isHour ? 1.7 : 0.9, 1);
      dummy.updateMatrix();
      minuteTicks.setMatrixAt(i, dummy.matrix);
    }
    minuteTicks.instanceMatrix.needsUpdate = true;
    this.registerMesh(minuteTicks, matPolishedSteel, 0.42, 0.94);
    this.layerDial.add(minuteTicks);

    // Sculpted Dauphine hands anchored at movement center (0, 0.16)
    const handsAnchor = new THREE.Group();
    handsAnchor.position.set(0, 0.16, 0.38);

    const hourHand = new THREE.Mesh(
      createDauphineHandGeometry(1.18, 0.085, 0.24, 0.055),
      matPolishedSteel
    );
    this.registerMesh(hourHand, matPolishedSteel, 0.45, 0.94);
    this.hourHandPivot.add(hourHand);
    this.hourHandPivot.rotation.z = 0.88;
    handsAnchor.add(this.hourHandPivot);

    const minuteHand = new THREE.Mesh(
      createDauphineHandGeometry(1.74, 0.068, 0.3, 0.048),
      matPolishedSteel
    );
    minuteHand.position.z = 0.06;
    this.registerMesh(minuteHand, matPolishedSteel, 0.5, 0.96);
    this.minuteHandPivot.add(minuteHand);
    this.minuteHandPivot.rotation.z = -0.92;
    handsAnchor.add(this.minuteHandPivot);

    const secondHandShaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 2.02, 0.02),
      matAccentSignal
    );
    secondHandShaft.position.set(0, 0.62, 0.11);
    this.registerMesh(secondHandShaft, matAccentSignal, 0.98, 1.0);
    this.secondHandPivot.add(secondHandShaft);

    const centerPinionCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.11, 0.18, 24).rotateX(Math.PI / 2),
      matPolishedSteel
    );
    centerPinionCap.position.z = 0.06;
    this.registerMesh(centerPinionCap, matPolishedSteel, 0.6, 0.96);
    handsAnchor.add(centerPinionCap);
    handsAnchor.add(this.secondHandPivot);

    this.layerDial.add(handsAnchor);

    // Layer 6: Domed Sapphire Crystal lens
    this.crystalMat = createSapphireCrystalMaterial();
    const crystalGeo = new THREE.SphereGeometry(2.42, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.24);
    crystalGeo.rotateX(Math.PI / 2);
    const crystalMesh = new THREE.Mesh(crystalGeo, this.crystalMat);
    crystalMesh.position.z = -1.62;
    this.layerCrystal.add(crystalMesh);

    this.rootGroup.add(
      this.layerCaseback,
      this.layerMainplate,
      this.layerTrain,
      this.layerBridges,
      this.layerTourbillon,
      this.layerDial,
      this.layerCrystal
    );
    this.scene.add(this.rootGroup);
  }

  private bindPointerEvents(): void {
    const el = this.renderer.domElement;

    const onDown = (e: PointerEvent) => {
      this.dragging = true;
      this.pointerStartX = e.clientX;
      this.pointerStartY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = (e.clientX - this.pointerStartX) / Math.max(el.clientWidth, 1);
      const dy = (e.clientY - this.pointerStartY) / Math.max(el.clientHeight, 1);
      this.pointerStartX = e.clientX;
      this.pointerStartY = e.clientY;
      this.targetOrbitYaw = THREE.MathUtils.clamp(this.targetOrbitYaw + dx * 2.4, -0.88, 0.88);
      this.targetOrbitPitch = THREE.MathUtils.clamp(this.targetOrbitPitch + dy * 1.8, -0.58, 0.58);
    };

    const onUp = (e: PointerEvent) => {
      this.dragging = false;
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    (this as unknown as { _cleanupPointers: () => void })._cleanupPointers = () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }

  private applyThemeImmediate(theme: ThemeMode): void {
    const isXray = theme === 'xray';
    this.bgGoal.setHex(isXray ? 0x0c0c0f : 0xe9e3d5);

    for (const entry of this.swappables) {
      entry.mesh.material = isXray ? entry.xrayMat : entry.solidMat;
    }

    this.reticleMat.uniforms.u_lineColor.value.setHex(isXray ? 0xf2f0eb : 0x181614);
    this.reticleMat.uniforms.u_accentColor.value.setHex(isXray ? 0xf59e0b : 0xa63a17);
    this.reticleMat.uniforms.u_lineAlpha.value = isXray ? 0.2 : 0.13;

    this.crystalMat.uniforms.u_rimColor.value.setHex(isXray ? 0xf59e0b : 0xffffff);
    this.crystalMat.uniforms.u_intensity.value = isXray ? 0.55 : 0.28;

    this.keyLight.intensity = isXray ? 1.1 : 2.35;
    this.rubyAccentLight.intensity = isXray ? 2.4 : 0.9;
  }

  public updateState(next: Partial<TourbillonState>): void {
    const prevTheme = this.state.theme;
    const prevPreset = this.state.cameraPreset;
    this.state = { ...this.state, ...next };

    if (next.theme && next.theme !== prevTheme) {
      this.applyThemeImmediate(next.theme);
    }

    if (next.cameraPreset && next.cameraPreset !== prevPreset) {
      this.targetOrbitYaw = 0;
      this.targetOrbitPitch = 0;
    }

    if (this.fixedTime !== null) {
      this.currentExplode = this.state.explode;
      this.stepSimulation(this.fixedTime, 0, true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public renderDeterministic(
    elapsed: number,
    overrides?: Partial<TourbillonState> & { orbitYaw?: number; orbitPitch?: number }
  ): void {
    this.fixedTime = elapsed;
    this.renderer.setAnimationLoop(null);
    if (overrides) {
      const prevTheme = this.state.theme;
      if (overrides.theme !== undefined) this.state.theme = overrides.theme;
      if (overrides.beatHz !== undefined) this.state.beatHz = overrides.beatHz;
      if (overrides.explode !== undefined) this.state.explode = overrides.explode;
      if (overrides.cameraPreset !== undefined) this.state.cameraPreset = overrides.cameraPreset;
      if (overrides.paused !== undefined) this.state.paused = overrides.paused;
      if (overrides.reducedMotion !== undefined) this.state.reducedMotion = overrides.reducedMotion;
      if (overrides.orbitYaw !== undefined) {
        this.orbitYaw = overrides.orbitYaw;
        this.targetOrbitYaw = overrides.orbitYaw;
      }
      if (overrides.orbitPitch !== undefined) {
        this.orbitPitch = overrides.orbitPitch;
        this.targetOrbitPitch = overrides.orbitPitch;
      }
      if (this.state.theme !== prevTheme) {
        this.applyThemeImmediate(this.state.theme);
      }
    }
    this.bgCurrent.copy(this.bgGoal);
    this.currentExplode = this.state.explode;
    this.stepSimulation(elapsed, 0, true);
    this.renderer.render(this.scene, this.camera);
  }

  public resetOrbit(): void {
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
  }

  private handleResize(): void {
    if (this.isDisposed) return;
    const width = Math.max(this.container.clientWidth, 240);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.fixedTime !== null) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private stepSimulation(elapsed: number, dt: number, instant = false): void {
    const damp = instant ? 1 : 1 - Math.exp(-6.5 * dt);
    const camDamp = instant ? 1 : 1 - Math.exp(-4.8 * dt);

    this.currentExplode = THREE.MathUtils.lerp(this.currentExplode, this.state.explode, damp);
    this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, this.targetOrbitYaw, damp);
    this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, this.targetOrbitPitch, damp);

    const ex = this.currentExplode;
    this.layerCaseback.position.z = -1.15 * ex;
    this.layerMainplate.position.z = -0.58 * ex;
    this.layerTrain.position.z = -0.05 * ex;
    this.layerBridges.position.z = 0.42 * ex;
    this.layerTourbillon.position.z = 0.88 * ex;
    this.layerDial.position.z = 1.42 * ex;
    this.layerCrystal.position.z = 2.08 * ex;

    // Gentle axial perspective tilt when exploded so the Z-layers read clearly
    const autoTiltY = ex * 0.46 + (this.state.reducedMotion ? 0 : Math.sin(elapsed * 0.25) * 0.045);
    const autoTiltX = -ex * 0.14 + (this.state.reducedMotion ? 0 : Math.cos(elapsed * 0.2) * 0.025);
    this.rootGroup.rotation.y = autoTiltY + this.orbitYaw;
    this.rootGroup.rotation.x = autoTiltX + this.orbitPitch;

    // Escapement impulse kinematics driven by beatHz (2 half-beats per Hz cycle)
    const ticksPerSecond = this.state.beatHz * 2;
    const rawTick = elapsed * ticksPerSecond;
    const tickIndex = Math.floor(rawTick);
    const tickFrac = rawTick - tickIndex;
    const snappedTick = tickIndex + Math.pow(Math.min(tickFrac * 3.4, 1), 3);

    if (!instant && !this.state.paused && !this.state.reducedMotion && tickIndex !== this.lastBeatIndex) {
      this.lastBeatIndex = tickIndex;
      this.onTickCallback?.();
    }

    // Balance wheel harmonic oscillation & breathing hairspring
    const harmonic = Math.sin(elapsed * this.state.beatHz * Math.PI * 2);
    this.balanceAssembly.rotation.z = harmonic * 1.85;
    const breathe = 1 + harmonic * 0.065;
    this.hairspringMesh.scale.set(breathe, breathe, 1);

    // Discrete escape wheel stepping (15 teeth, half-tooth per impulse)
    this.escapeWheelMesh.rotation.z = -(snappedTick * (Math.PI / 15));

    // 60-second flying tourbillon carriage & coupled meshing gear train
    const carriageAngle = -(snappedTick / ticksPerSecond) * ((Math.PI * 2) / 60) * 3.0;
    this.tourbillonCarriage.rotation.z = carriageAngle;

    this.fourthWheelMesh.rotation.z = -carriageAngle * (58 / 40);
    this.thirdWheelMesh.rotation.z = carriageAngle * (58 / 60) * 0.65;
    this.centerWheelMesh.rotation.z = -carriageAngle * (58 / 42) * 0.45;
    this.barrelMesh.rotation.z = carriageAngle * (58 / 64) * 0.28;

    // Sweep seconds hand stepping authentically at exact beatHz
    this.secondHandPivot.rotation.z = -(snappedTick / ticksPerSecond) * ((Math.PI * 2) / 60);
    this.minuteHandPivot.rotation.z = -0.92 - (elapsed / 3600) * Math.PI * 2;
    this.hourHandPivot.rotation.z = 0.88 - (elapsed / 43200) * Math.PI * 2;

    for (const xm of this.xrayMaterials) {
      xm.uniforms.u_time.value = elapsed;
    }
    this.reticleMat.uniforms.u_time.value = elapsed;
    this.reticleMat.uniforms.u_explode.value = ex;

    this.bgCurrent.lerp(this.bgGoal, damp);
    (this.scene.background as THREE.Color).copy(this.bgCurrent);

    const preset = CAMERA_PRESETS[this.state.cameraPreset];
    const explodePullback = this.state.cameraPreset === 'tourbillon' ? 1 : 1 + ex * 0.28;
    const goalPos = preset.pos.clone().multiplyScalar(explodePullback);
    this.currentCamPos.lerp(goalPos, camDamp);
    this.currentCamTarget.lerp(preset.target, camDamp);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamTarget);
  }

  private animate(): void {
    if (this.isDisposed || !this.isVisible) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.state.paused && !this.state.reducedMotion) {
      this.simTime += dt;
    }
    this.stepSimulation(this.simTime, dt, false);
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    const cleanup = (this as unknown as { _cleanupPointers?: () => void })._cleanupPointers;
    cleanup?.();

    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
        disposedGeos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (!disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      }
    });

    for (const entry of this.swappables) {
      if (!disposedMats.has(entry.solidMat)) {
        disposedMats.add(entry.solidMat);
        entry.solidMat.dispose();
      }
      if (!disposedMats.has(entry.xrayMat)) {
        disposedMats.add(entry.xrayMat);
        entry.xrayMat.dispose();
      }
    }

    for (const tex of this.textures) tex.dispose();
    this.envMap.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
