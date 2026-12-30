import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HimalayanAudio } from './audio';
import {
  LANDMARKS,
  TOTAL_TARGETS,
  type GameMode,
  type GameSnapshot,
  type TimeOfDay,
} from './data';
import { buildMaterialPalette, type MaterialPalette } from './models';
import { ParticlePool } from './particles';
import { buildPlayerRig, type PlayerRig } from './player';
import {
  VALLEY_PLAYABLE_RADIUS,
  getRegionName,
  getTerrainSurface,
  walkableHeightAt,
} from './terrain';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildNepalWorld, type WorldRefs } from './world';

const STORAGE_KEY = 'nepal_valley_heritage_save_v1';

interface SavedProgress {
  discoveredLandmarks: string[];
  collectedRelics: string[];
  spunWheels: string[];
  litBraziers: string[];
  greetedGuides: string[];
  elapsedSeconds: number;
  timeOfDay: TimeOfDay;
}

interface LightingPreset {
  sky: number;
  fog: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  lanternPower: number;
}

const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    sky: 0xdca78e,
    fog: 0xd9a893,
    fogDensity: 0.0044,
    sunColor: 0xffc692,
    sunIntensity: 2.1,
    sunPos: [65, 36, 42],
    hemiSky: 0xaab4dc,
    hemiGround: 0x6b5142,
    hemiIntensity: 0.85,
    rimColor: 0xffd1ad,
    rimIntensity: 0.65,
    exposure: 1.05,
    lanternPower: 0.72,
  },
  noon: {
    sky: 0x89bee8,
    fog: 0xb7d5eb,
    fogDensity: 0.0033,
    sunColor: 0xfff3de,
    sunIntensity: 2.65,
    sunPos: [48, 86, 52],
    hemiSky: 0x99ccff,
    hemiGround: 0x6e604a,
    hemiIntensity: 1.0,
    rimColor: 0xddeeff,
    rimIntensity: 0.5,
    exposure: 1.08,
    lanternPower: 0.16,
  },
  sunset: {
    sky: 0xd9875e,
    fog: 0xd6906c,
    fogDensity: 0.0042,
    sunColor: 0xffa65e,
    sunIntensity: 2.35,
    sunPos: [-78, 28, -32],
    hemiSky: 0x9c8cb8,
    hemiGround: 0x5c3c28,
    hemiIntensity: 0.78,
    rimColor: 0xffb366,
    rimIntensity: 0.7,
    exposure: 1.1,
    lanternPower: 0.9,
  },
  night: {
    sky: 0x10182b,
    fog: 0x152038,
    fogDensity: 0.0048,
    sunColor: 0x8eb0f0,
    sunIntensity: 0.85,
    sunPos: [-45, 72, -55],
    hemiSky: 0x2c4270,
    hemiGround: 0x1f1916,
    hemiIntensity: 0.68,
    rimColor: 0x779be6,
    rimIntensity: 0.5,
    exposure: 1.12,
    lanternPower: 1.35,
  },
};

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _tmpSky = new THREE.Color();
const _tmpTarget = new THREE.Color();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();

export class NepalGameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: GameSnapshot) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private mats!: MaterialPalette;
  private world!: WorldRefs;
  private playerRig!: PlayerRig;
  private particles!: ParticlePool;
  private audio = new HimalayanAudio();

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private fog!: THREE.FogExp2;

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsedClock = 0;
  private snapshotTimer = 0;

  // Game State
  private mode: GameMode = 'title';
  private timeOfDay: TimeOfDay = 'sunset';
  private elapsedSeconds = 0;
  private discoveredLandmarks = new Set<string>();
  private collectedRelics = new Set<string>();
  private spunWheels = new Set<string>();
  private litBraziers = new Set<string>();
  private greetedGuides = new Set<string>();
  private completed = false;

  // Player Physics State
  private playerX = 0;
  private playerY = 2.0;
  private playerZ = 38;
  private playerVy = 0;
  private playerHeading = Math.PI; // facing North (-Z) toward Pagoda & Himalayas!
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private squash = 0;
  private stepDist = 0;
  private shakeTime = 0;

  // Camera State
  private cameraYaw = 0; // looking toward -Z (North)
  private cameraPitch = 0.28;
  private cameraDist = 11.5;
  private titleOrbitAngle = 0.36;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Inputs
  private keys = new Set<string>();
  private nearbyAction: {
    key: string;
    label: string;
    sublabel?: string;
    exec: () => void;
  } | null = null;
  private activeToast: GameSnapshot['activeToast'] = null;
  private toastTimer = 0;
  private toastIdCounter = 1;
  private activeDialog: GameSnapshot['activeDialog'] = null;
  private modalOpen = false;
  private currentLanternPower = 0.9;
  private emberTimer = 0;

  constructor(container: HTMLElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.loadProgress();
    this.initScene();
    this.bindEvents();
    this.emitSnapshot();
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = LIGHTING_PRESETS[this.timeOfDay].exposure;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const p = LIGHTING_PRESETS[this.timeOfDay];
    this.scene.background = new THREE.Color(p.sky);
    this.fog = new THREE.FogExp2(p.fog, p.fogDensity);
    this.scene.fog = this.fog;

    // Mandatory studio environment reflection for realistic gold/brass & water
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      52,
      (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight),
      0.3,
      460,
    );

    // 3-point warm/cool outdoor Himalayan lighting rig (1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(p.sunColor, p.sunIntensity);
    this.sunLight.position.set(...p.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(p.rimColor, p.rimIntensity);
    this.rimLight.position.set(0, 42, -95);
    this.scene.add(this.rimLight);

    // Procedural Textures, Materials, World, Player, Particles
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = buildMaterialPalette(this.textures);
    this.world = buildNepalWorld(this.mats);
    this.scene.add(this.world.root);

    this.playerRig = buildPlayerRig(this.mats);
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.scene.add(this.playerRig.group);

    this.particles = new ParticlePool(this.textures.glowSpriteMap);
    this.scene.add(this.particles.points);

    // Sync world visuals to any restored saved state
    this.applySavedWorldVisuals();

    // Subtle pre-warm on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.positionTitleCamera(0);
  }

  private applySavedWorldVisuals(): void {
    this.world.relics.forEach((r) => {
      if (this.collectedRelics.has(r.def.id)) {
        r.collected = true;
        r.group.visible = false;
      }
    });
    this.world.wheelBanks.forEach((wb) => {
      if (this.spunWheels.has(wb.def.id)) {
        wb.spun = true;
        wb.halo.visible = false;
      }
    });
    this.world.braziers.forEach((b) => {
      if (this.litBraziers.has(b.def.id)) {
        b.lit = true;
        b.flameSprite.material.opacity = 0.92;
        b.light.intensity = 2.6;
      }
    });
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<SavedProgress>;
      if (Array.isArray(saved.discoveredLandmarks)) {
        this.discoveredLandmarks = new Set(saved.discoveredLandmarks);
      }
      if (Array.isArray(saved.collectedRelics)) {
        this.collectedRelics = new Set(saved.collectedRelics);
      }
      if (Array.isArray(saved.spunWheels)) {
        this.spunWheels = new Set(saved.spunWheels);
      }
      if (Array.isArray(saved.litBraziers)) {
        this.litBraziers = new Set(saved.litBraziers);
      }
      if (Array.isArray(saved.greetedGuides)) {
        this.greetedGuides = new Set(saved.greetedGuides);
      }
      if (typeof saved.elapsedSeconds === 'number') {
        this.elapsedSeconds = saved.elapsedSeconds;
      }
      if (saved.timeOfDay && LIGHTING_PRESETS[saved.timeOfDay]) {
        this.timeOfDay = saved.timeOfDay;
      }
    } catch {
      // Ignore corrupt save data
    }
  }

  private saveProgress(): void {
    try {
      const payload: SavedProgress = {
        discoveredLandmarks: Array.from(this.discoveredLandmarks),
        collectedRelics: Array.from(this.collectedRelics),
        spunWheels: Array.from(this.spunWheels),
        litBraziers: Array.from(this.litBraziers),
        greetedGuides: Array.from(this.greetedGuides),
        elapsedSeconds: this.elapsedSeconds,
        timeOfDay: this.timeOfDay,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }

  // ---- Public API called by React shell ----

  public startGame(): void {
    this.audio.unlock();
    this.mode = 'playing';
    this.activeDialog = null;
    this.audio.playTempleBell(false);
    this.pushToast('Kathmandu Valley', 'Your pilgrimage begins', 'Discover landmarks, spin prayer wheels, and light the braziers.');
    this.emitSnapshot();
  }

  public pauseGame(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.keys.clear();
      this.emitSnapshot();
    }
  }

  public resumeGame(): void {
    if (this.mode === 'paused' || this.mode === 'victory') {
      this.mode = 'playing';
      this.emitSnapshot();
    }
  }

  public dismissDialog(): void {
    if (this.activeDialog) {
      this.activeDialog = null;
      this.emitSnapshot();
    }
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.isDragging = false;
    }
  }

  public resetJourney(): void {
    this.audio.unlock();
    this.discoveredLandmarks.clear();
    this.collectedRelics.clear();
    this.spunWheels.clear();
    this.litBraziers.clear();
    this.greetedGuides.clear();
    this.elapsedSeconds = 0;
    this.completed = false;
    this.activeDialog = null;
    this.playerX = 0;
    this.playerZ = 38;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerHeading = Math.PI;
    this.cameraYaw = 0;

    this.world.relics.forEach((r) => {
      r.collected = false;
      r.group.visible = true;
    });
    this.world.wheelBanks.forEach((wb) => {
      wb.spun = false;
      wb.halo.visible = true;
      wb.angularVelocity = 0.4;
    });
    this.world.braziers.forEach((b) => {
      b.lit = false;
      b.flameSprite.material.opacity = 0;
      b.light.intensity = 0;
    });

    this.saveProgress();
    this.mode = 'playing';
    this.audio.playTempleBell(true);
    this.pushToast('New Pilgrimage', 'Valley awakened', 'Step north to enter Durbar Square.');
    this.emitSnapshot();
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.saveProgress();
    this.emitSnapshot();
  }

  public cycleTimeOfDay(): void {
    const order: TimeOfDay[] = ['dawn', 'noon', 'sunset', 'night'];
    const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
    this.setTimeOfDay(next);
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  public teleportToLandmark(landmarkId: string): void {
    const lm = LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    // Offset safely south of the central building so player never lands inside geometry
    let tx = lm.x;
    let tz = lm.z + 11.5;
    if (lm.id === 'great-stupa') {
      tx = lm.x + 12.5;
      tz = lm.z + 11;
    } else if (lm.id === 'lumbini-garden') {
      tx = lm.x + 11;
      tz = lm.z - 6;
    } else if (lm.id === 'royal-hiti') {
      tx = lm.x;
      tz = lm.z + 3.8;
    } else if (lm.id === 'durbar-pagoda') {
      tx = 0;
      tz = 33;
    }
    this.playerX = tx;
    this.playerZ = tz;
    this.playerY = walkableHeightAt(tx, tz);
    this.playerVy = 0;
    this.activeDialog = null;
    this.mode = 'playing';
    this.particles.burst(tx, this.playerY + 1.2, tz, 18, 0xf2be49, 2.8, -1.0, 0.75);
    this.audio.playRelicChime();
    this.emitSnapshot();
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing') return;
    if (this.activeDialog) {
      this.dismissDialog();
      return;
    }
    if (this.nearbyAction) {
      this.nearbyAction.exec();
    }
  }

  // ---- Input Handling ----

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (code === 'Escape') {
      if (this.modalOpen) return;
      if (this.activeDialog) {
        this.dismissDialog();
      } else if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (code === 'KeyT' && !e.repeat) {
      this.cycleTimeOfDay();
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (code === 'KeyE' && !e.repeat) {
      this.triggerInteract();
      return;
    }

    if (code === 'Space' && !e.repeat && this.mode === 'playing') {
      this.jumpBufferTimer = 0.14;
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.isDragging = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    this.audio.unlock();
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.cameraYaw -= dx * 0.0055;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0042, 0.08, 0.92);
  };

  private onPointerUp = () => {
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.012, 6.2, 22);
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
  }

  // ---- Main Simulation Loop ----

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) {
          this.frameId = requestAnimationFrame(this.tick);
        }
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    const rawDt = (now - this.lastTimestamp) * 0.001;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsedClock += dt;

    this.updateAtmosphere(dt);
    this.updateWorldAnimations(dt);
    this.particles.update(dt);

    if (this.mode === 'title') {
      this.titleOrbitAngle += dt * 0.095;
      this.positionTitleCamera(this.elapsedClock);
      this.playerRig.updateAnimation(dt, 0, false, true, 0);
    } else if (this.mode === 'playing') {
      this.elapsedSeconds += dt;
      this.updatePlayer(dt);
      this.updateInteractions();
      this.updateFollowCamera(dt);
    } else {
      this.updateFollowCamera(dt);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.activeToast = null;
        this.emitSnapshot();
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.12) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }

    this.scheduleNextFrame();
  };

  private positionTitleCamera(t: number): void {
    // Sweeping panoramic orbit showcasing Nyatapola Pagoda, Great Stupa, River & Himalayan peaks!
    const radius = 38 + Math.sin(t * 0.12) * 4;
    const cx = -10;
    const cz = 10;
    this.camera.position.set(
      cx + Math.sin(this.titleOrbitAngle) * radius,
      14.5 + Math.sin(t * 0.25) * 1.6,
      cz + Math.cos(this.titleOrbitAngle) * radius,
    );
    this.camera.lookAt(-8, 7.2, -10);
  }

  private updateAtmosphere(dt: number): void {
    const p = LIGHTING_PRESETS[this.timeOfDay];
    const k = 1 - Math.exp(-2.8 * dt);

    _tmpSky.copy(this.scene.background as THREE.Color);
    _tmpTarget.setHex(p.sky);
    _tmpSky.lerp(_tmpTarget, k);
    (this.scene.background as THREE.Color).copy(_tmpSky);

    _tmpTarget.setHex(p.fog);
    this.fog.color.lerp(_tmpTarget, k);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, p.fogDensity, k);

    _tmpTarget.setHex(p.sunColor);
    this.sunLight.color.lerp(_tmpTarget, k);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, p.sunIntensity, k);
    this.sunLight.position.x = THREE.MathUtils.lerp(this.sunLight.position.x, this.playerX + p.sunPos[0] * 0.65, k);
    this.sunLight.position.y = THREE.MathUtils.lerp(this.sunLight.position.y, p.sunPos[1], k);
    this.sunLight.position.z = THREE.MathUtils.lerp(this.sunLight.position.z, this.playerZ + p.sunPos[2] * 0.65, k);
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);

    _tmpTarget.setHex(p.hemiSky);
    this.hemiLight.color.lerp(_tmpTarget, k);
    _tmpTarget.setHex(p.hemiGround);
    this.hemiLight.groundColor.lerp(_tmpTarget, k);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, p.hemiIntensity, k);

    _tmpTarget.setHex(p.rimColor);
    this.rimLight.color.lerp(_tmpTarget, k);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, p.rimIntensity, k);

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(this.renderer.toneMappingExposure, p.exposure, k);

    this.currentLanternPower = THREE.MathUtils.lerp(this.currentLanternPower, p.lanternPower, k);
    this.mats.lanternGlow.emissiveIntensity = 0.25 + this.currentLanternPower * 1.4;
    this.mats.windowGlow.emissiveIntensity = Math.max(0.05, (this.currentLanternPower - 0.35) * 1.45);
    this.world.lanternLights.forEach((l) => {
      l.intensity = this.currentLanternPower * 2.2;
    });
    this.world.lanternSprites.forEach((s) => {
      s.material.opacity = 0.14 + this.currentLanternPower * 0.56;
    });
  }

  private updateWorldAnimations(dt: number): void {
    const t = this.elapsedClock;

    // Gentle mountain breeze fluttering all 5-color prayer flags
    for (let i = 0; i < this.world.prayerFlagMeshes.length; i++) {
      const f = this.world.prayerFlagMeshes[i];
      const ph = (f.userData.phase as number) || 0;
      f.rotation.x = 0.12 + Math.sin(t * 3.1 + ph) * 0.26;
    }

    // Flowing Bagmati River UV scroll
    if (this.world.riverWaterMat.map) {
      this.world.riverWaterMat.map.offset.y = -t * 0.18;
    }

    // Royal Hiti falling water shimmer
    this.world.hitiWaterStream.scale.x = 0.92 + Math.sin(t * 9) * 0.08;
    this.world.hitiWaterStream.scale.z = 0.92 + Math.cos(t * 11) * 0.08;

    // Bobbing Golden Diyo Relics
    for (let i = 0; i < this.world.relics.length; i++) {
      const r = this.world.relics[i];
      if (r.collected) continue;
      r.group.position.y = r.baseY + Math.sin(t * 2.3 + i * 0.9) * 0.24;
      r.group.rotation.y = t * 1.4 + i;
    }

    // Spinning Mani Prayer Wheels with natural rotational damping
    for (let i = 0; i < this.world.wheelBanks.length; i++) {
      const wb = this.world.wheelBanks[i];
      wb.angularVelocity = Math.max(wb.spun ? 0.85 : 0.2, wb.angularVelocity * Math.exp(-0.9 * dt));
      for (let j = 0; j < wb.cylinders.length; j++) {
        wb.cylinders[j].rotation.y += wb.angularVelocity * dt;
      }
      if (!wb.spun) {
        wb.halo.material.opacity = 0.34 + Math.sin(t * 2.8 + i) * 0.14;
      }
    }

    // Flickering lit courtyard fire braziers + rising embers
    this.emberTimer += dt;
    const emitEmbers = this.emberTimer > 0.16;
    if (emitEmbers) this.emberTimer = 0;
    for (let i = 0; i < this.world.braziers.length; i++) {
      const b = this.world.braziers[i];
      if (!b.lit) continue;
      const flicker = 0.85 + Math.sin(t * 13 + i * 2) * 0.12 + Math.cos(t * 19 + i) * 0.08;
      b.flameSprite.material.opacity = 0.85 * flicker;
      b.flameSprite.scale.set(1.75 * flicker, 2.15 * flicker, 1);
      b.light.intensity = 2.6 * flicker;
      if (emitEmbers) {
        this.particles.emitEmber(b.def.x, b.group.position.y + 1.35, b.def.z);
      }
    }

    // Meandering Himalayan Yaks
    for (let i = 0; i < this.world.yaks.length; i++) {
      const yak = this.world.yaks[i];
      yak.angle += yak.speed * dt;
      const nx = yak.homeX + Math.cos(yak.angle) * yak.radius;
      const nz = yak.homeZ + Math.sin(yak.angle) * yak.radius;
      yak.group.position.set(nx, walkableHeightAt(nx, nz), nz);
      yak.group.rotation.y = Math.atan2(-Math.sin(yak.angle), Math.cos(yak.angle));
    }

    // Soaring iridescent Danphe birds
    for (let i = 0; i < this.world.birds.length; i++) {
      const bird = this.world.birds[i];
      bird.phase += bird.speed * dt;
      const bx = bird.centerX + Math.cos(bird.phase) * bird.radiusX;
      const bz = bird.centerZ + Math.sin(bird.phase) * bird.radiusZ;
      const by = bird.altitude + Math.sin(bird.phase * 2.2) * 1.8;
      bird.group.position.set(bx, by, bz);
      bird.group.rotation.y = Math.atan2(-Math.sin(bird.phase) * bird.radiusX, Math.cos(bird.phase) * bird.radiusZ);
      const flap = Math.sin(t * 6.5 + i * 1.7) * 0.42;
      bird.wingL.rotation.z = flap;
      bird.wingR.rotation.z = -flap;
    }

    // Subtle idle breathing sway for guide NPCs
    for (let i = 0; i < this.world.guides.length; i++) {
      const g = this.world.guides[i];
      g.group.position.y = g.baseY + Math.sin(t * 1.9 + i) * 0.025;
    }
  }

  private updatePlayer(dt: number): void {
    // Allow optional Q / Arrow camera rotation (never steals E Interact!)
    if (this.keys.has('KeyQ')) this.cameraYaw += dt * 1.9;
    if (this.keys.has('KeyR')) this.cameraYaw -= dt * 1.9;

    const fwdInput = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const sideInput = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Camera-relative ground plane movement
    _fwd.set(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    _right.set(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_fwd, fwdInput);
    _moveDir.addScaledVector(_right, sideInput);

    let speed = 0;
    if (_moveDir.lengthSq() > 0.001 && !this.activeDialog && !this.modalOpen) {
      _moveDir.normalize();
      speed = sprinting ? 13.8 : 8.2;
      const nx = this.playerX + _moveDir.x * speed * dt;
      const nz = this.playerZ + _moveDir.z * speed * dt;

      // Soft circular collision push-out against landmarks, houses, trees, rocks
      let rx = nx;
      let rz = nz;
      const playerR = 0.55;
      for (let i = 0; i < this.world.colliders.length; i++) {
        const c = this.world.colliders[i];
        const dx = rx - c.x;
        const dz = rz - c.z;
        const dist = Math.hypot(dx, dz);
        const minD = c.r + playerR;
        if (dist < minD && dist > 0.0001) {
          const push = minD - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        }
      }

      // Natural outer valley rim containment
      const distCenter = Math.hypot(rx, rz);
      if (distCenter > VALLEY_PLAYABLE_RADIUS) {
        const s = VALLEY_PLAYABLE_RADIUS / distCenter;
        rx *= s;
        rz *= s;
      }

      this.playerX = rx;
      this.playerZ = rz;

      // Smoothly turn player toward movement vector
      const targetHeading = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetHeading - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));

      // Sync footstep cadence audio & tiny dust puff
      if (this.grounded) {
        this.stepDist += speed * dt;
        const stride = sprinting ? 3.1 : 2.5;
        if (this.stepDist >= stride) {
          this.stepDist = 0;
          const surf = getTerrainSurface(this.playerX, this.playerZ);
          this.audio.playFootstep(surf, sprinting);
        }
      }
    }

    // Vertical gravity + coyote time + jump buffering
    const groundY = walkableHeightAt(this.playerX, this.playerZ);
    if (this.grounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer -= dt;
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0 && !this.activeDialog) {
        this.playerVy = 9.2;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squash = 0.22;
        this.audio.playJump();
      }
    }

    this.playerVy -= 24 * dt;
    this.playerY += this.playerVy * dt;

    if (this.playerY <= groundY) {
      if (!this.grounded && this.playerVy < -5.5) {
        this.squash = -0.18;
        this.audio.playFootstep(getTerrainSurface(this.playerX, this.playerZ), true);
      }
      this.playerY = groundY;
      this.playerVy = 0;
      this.grounded = true;
    }

    this.squash = THREE.MathUtils.lerp(this.squash, 0, 1 - Math.exp(-12 * dt));
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.playerRig.updateAnimation(dt, speed, sprinting, this.grounded, this.squash);

    // Modulate alpine wind loudness with player elevation
    this.audio.setElevationWind((this.playerY - 1.5) / 14);
  }

  private updateInteractions(): void {
    // 1. Auto-discover Landmarks when entering their radius
    for (const lm of LANDMARKS) {
      if (this.discoveredLandmarks.has(lm.id)) continue;
      if (Math.hypot(this.playerX - lm.x, this.playerZ - lm.z) < lm.radius) {
        this.discoveredLandmarks.add(lm.id);
        this.audio.playTempleBell(true);
        this.shakeTime = 0.14;
        this.particles.burst(this.playerX, this.playerY + 1.4, this.playerZ, 24, 0xf2be49, 3.6, -1.6, 0.95);
        this.pushToast('Landmark Discovered', lm.name, lm.shortLore);
        this.checkCompletion();
        this.saveProgress();
        this.emitSnapshot();
      }
    }

    // 2. Auto-collect golden butter-lamp Relics within comfortable reach
    for (const r of this.world.relics) {
      if (r.collected) continue;
      if (Math.hypot(this.playerX - r.def.x, this.playerZ - r.def.z) < 2.25) {
        r.collected = true;
        r.group.visible = false;
        this.collectedRelics.add(r.def.id);
        this.audio.playRelicChime();
        this.particles.burst(r.def.x, r.baseY, r.def.z, 26, 0xffd166, 3.8, -1.8, 0.9);
        this.pushToast('Offering Gathered', r.def.label, `${this.collectedRelics.size} of ${TOTAL_TARGETS.relics} sacred lamps collected.`);
        this.checkCompletion();
        this.saveProgress();
        this.emitSnapshot();
      }
    }

    // 3. Nearest interactive E prompt (Prayer Wheels, Braziers, Cultural Guides)
    let best: typeof this.nearbyAction = null;
    let bestDist = 4.2;

    for (const wb of this.world.wheelBanks) {
      const d = Math.hypot(this.playerX - wb.def.x, this.playerZ - wb.def.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: 'E',
          label: wb.spun ? 'Spin Wheels Again' : 'Spin Prayer Wheels',
          sublabel: wb.def.label,
          exec: () => {
            wb.angularVelocity = 11.5;
            this.audio.playPrayerWheelSpin();
            this.particles.burst(wb.def.x, wb.group.position.y + 1.8, wb.def.z, 18, 0xf2be49, 2.9, -0.6, 0.85);
            if (!wb.spun) {
              wb.spun = true;
              wb.halo.visible = false;
              this.spunWheels.add(wb.def.id);
              this.pushToast('Wheels Blessed', wb.def.label, `${this.spunWheels.size} of ${TOTAL_TARGETS.wheels} prayer banks turned.`);
              this.checkCompletion();
              this.saveProgress();
            }
            this.emitSnapshot();
          },
        };
      }
    }

    for (const b of this.world.braziers) {
      if (b.lit) continue;
      const d = Math.hypot(this.playerX - b.def.x, this.playerZ - b.def.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: 'E',
          label: 'Light Brazier',
          sublabel: b.def.label,
          exec: () => {
            b.lit = true;
            this.litBraziers.add(b.def.id);
            this.audio.playBrazierIgnite();
            this.shakeTime = 0.1;
            this.particles.burst(b.def.x, b.group.position.y + 1.4, b.def.z, 30, 0xff9a2e, 4.0, -1.2, 0.95);
            this.pushToast('Flame Kindled', b.def.label, `${this.litBraziers.size} of ${TOTAL_TARGETS.braziers} courtyard braziers lit.`);
            this.checkCompletion();
            this.saveProgress();
            this.emitSnapshot();
          },
        };
      }
    }

    for (const g of this.world.guides) {
      const d = Math.hypot(this.playerX - g.def.x, this.playerZ - g.def.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: 'E',
          label: `Speak with ${g.def.name}`,
          sublabel: g.def.role,
          exec: () => {
            this.greetedGuides.add(g.def.id);
            this.audio.playRelicChime();
            this.activeDialog = {
              name: g.def.name,
              role: g.def.role,
              topicTitle: g.def.topicTitle,
              text: `${g.def.greeting} ${g.def.lore}`,
            };
            this.saveProgress();
            this.emitSnapshot();
          },
        };
      }
    }

    this.nearbyAction = best;
  }

  private checkCompletion(): void {
    if (this.completed) return;
    const allLandmarks = this.discoveredLandmarks.size >= TOTAL_TARGETS.landmarks;
    const allRelics = this.collectedRelics.size >= TOTAL_TARGETS.relics;
    const allBraziers = this.litBraziers.size >= TOTAL_TARGETS.braziers;
    if (allLandmarks && allRelics && allBraziers) {
      this.completed = true;
      this.mode = 'victory';
      this.audio.playVictoryChord();
      this.emitSnapshot();
    }
  }

  private updateFollowCamera(dt: number): void {
    const k = 1 - Math.exp(-8.5 * dt);
    const hor = Math.cos(this.cameraPitch) * this.cameraDist;
    const ver = Math.sin(this.cameraPitch) * this.cameraDist;

    _camGoal.set(
      this.playerX + Math.sin(this.cameraYaw) * hor,
      this.playerY + 2.2 + ver,
      this.playerZ + Math.cos(this.cameraYaw) * hor,
    );
    // Keep camera smoothly above terrain surface
    const camGround = walkableHeightAt(_camGoal.x, _camGoal.z);
    if (_camGoal.y < camGround + 1.4) {
      _camGoal.y = camGround + 1.4;
    }

    this.camera.position.lerp(_camGoal, k);

    // Subtle decaying impact camera shake on discoveries / ignition
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amp = this.shakeTime * 0.9;
      this.camera.position.x += (Math.random() - 0.5) * amp;
      this.camera.position.y += (Math.random() - 0.5) * amp;
    }

    _lookGoal.set(this.playerX, this.playerY + 1.9, this.playerZ);
    this.camera.lookAt(_lookGoal);
  }

  private pushToast(kicker: string, title: string, body: string): void {
    this.activeToast = {
      id: this.toastIdCounter++,
      kicker,
      title,
      body,
    };
    this.toastTimer = 4.6;
  }

  private computeScore(): number {
    return (
      this.discoveredLandmarks.size * 250 +
      this.collectedRelics.size * 100 +
      this.spunWheels.size * 75 +
      this.litBraziers.size * 150 +
      this.greetedGuides.size * 80
    );
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      mode: this.mode,
      timeOfDay: this.timeOfDay,
      muted: this.audio.isMuted(),
      elapsedSeconds: this.elapsedSeconds,
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      cameraYaw: this.cameraYaw,
      currentRegion: getRegionName(this.playerX, this.playerZ),
      elevationMeters: Math.round(1320 + Math.max(0, this.playerY - 1.5) * 28),
      discoveredLandmarks: Array.from(this.discoveredLandmarks),
      collectedRelics: Array.from(this.collectedRelics),
      spunWheels: Array.from(this.spunWheels),
      litBraziers: Array.from(this.litBraziers),
      greetedGuides: Array.from(this.greetedGuides),
      score: this.computeScore(),
      nearbyPrompt: this.nearbyAction
        ? { key: this.nearbyAction.key, label: this.nearbyAction.label, sublabel: this.nearbyAction.sublabel }
        : null,
      activeToast: this.activeToast,
      activeDialog: this.activeDialog,
      completed: this.completed,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.world.dispose();
    this.particles.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
