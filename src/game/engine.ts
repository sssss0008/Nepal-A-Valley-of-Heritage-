import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HimalayanAudio } from './audio';
import {
  BAGH_CHAL_POS,
  DEFAULT_AUDIO_MIXER,
  DEFAULT_KEY_BINDINGS,
  DEFAULT_SETTINGS,
  KITE_POS,
  LANDMARKS,
  MADAL_DRUM_POS,
  POTTERY_POS,
  QUESTS,
  TOTAL_TARGETS,
  WILDLIFE_SPECIES,
  getHeritageRank,
  type ActiveMiniGame,
  type AudioMixerState,
  type CameraViewMode,
  type GameMode,
  type GameSettings,
  type GameSnapshot,
  type KeyBindings,
  type RadarEntity,
  type TimeOfDay,
  type WeatherType,
} from './data';
import { buildMaterialPalette, type MaterialPalette } from './models';
import { ParticlePool } from './particles';
import { buildPlayerRig, type PlayerRig } from './player';
import {
  ISLAND_RADIUS,
  LAKE_CENTER,
  LAKE_RADIUS,
  LAKE_WATER_Y,
  VALLEY_PLAYABLE_RADIUS,
  getRegionName,
  getTerrainSurface,
  riverCenterX,
  walkableHeightAt,
} from './terrain';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildNepalWorld, type WorldRefs } from './world';

const STORAGE_KEY = 'nepal_valley_heritage_save_v3';
const LEGACY_STORAGE_KEY = 'nepal_valley_heritage_save_v2';

interface SavedProgress {
  discoveredLandmarks: string[];
  collectedRelics: string[];
  spunWheels: string[];
  litBraziers: string[];
  greetedGuides: string[];
  completedQuests: string[];
  unlockedOutfits: string[];
  activeOutfitId: string;
  unlockedGliders: string[];
  activeGliderId: string;
  spottedWildlife: string[];
  wonBaghChal: boolean;
  madalBestScore: number;
  wonKite: boolean;
  potteryBestScore: number;
  postcardsTaken: number;
  elapsedSeconds: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  audioMixer: AudioMixerState;
  settings: GameSettings;
  keyBindings: KeyBindings;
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
    fogDensity: 0.0041,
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
    fogDensity: 0.003,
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
    fogDensity: 0.0039,
    sunColor: 0xffa65e,
    sunIntensity: 2.35,
    sunPos: [-78, 28, -32],
    hemiSky: 0x9c8cb8,
    hemiGround: 0x5c3c28,
    hemiIntensity: 0.78,
    rimColor: 0xffb366,
    rimIntensity: 0.7,
    exposure: 1.1,
    lanternPower: 0.92,
  },
  night: {
    sky: 0x0f1729,
    fog: 0x152038,
    fogDensity: 0.0044,
    sunColor: 0x8eb0f0,
    sunIntensity: 0.85,
    sunPos: [-45, 72, -55],
    hemiSky: 0x2c4270,
    hemiGround: 0x1f1916,
    hemiIntensity: 0.7,
    rimColor: 0x779be6,
    rimIntensity: 0.5,
    exposure: 1.14,
    lanternPower: 1.4,
  },
};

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
  private onOpenMiniGame: (game: ActiveMiniGame) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private mats!: MaterialPalette;
  private world!: WorldRefs;
  private playerRig!: PlayerRig;
  private particles!: ParticlePool;
  public readonly audio = new HimalayanAudio();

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
  private autoCycle = false;
  private autoCycleTimer = 0;
  private weather: WeatherType = 'clear';
  private cameraView: CameraViewMode = 'third';
  private pointerLocked = false;
  private photoMode = false;
  private photoFov = 48;
  private inBoat = false;
  private isGliding = false;
  private elapsedSeconds = 0;
  private discoveredLandmarks = new Set<string>();
  private collectedRelics = new Set<string>();
  private spunWheels = new Set<string>();
  private litBraziers = new Set<string>();
  private greetedGuides = new Set<string>();
  private completedQuests = new Set<string>();
  private unlockedOutfits = new Set<string>(['kathmandu-dhaka']);
  private activeOutfitId = 'kathmandu-dhaka';
  private unlockedGliders = new Set<string>(['prayer-flags']);
  private activeGliderId = 'prayer-flags';
  private spottedWildlife = new Set<string>();
  private wonBaghChal = false;
  private madalBestScore = 0;
  private wonKite = false;
  private potteryBestScore = 0;
  private postcardsTaken = 0;
  private completed = false;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private keyBindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };

  // Player Physics State
  private playerX = 0;
  private playerY = 2.0;
  private playerZ = 38;
  private playerVy = 0;
  private playerHeading = Math.PI;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private squash = 0;
  private stepDist = 0;
  private shakeTime = 0;
  private paddleSoundTimer = 0;

  // Camera State
  private cameraYaw = 0;
  private cameraPitch = 0.28;
  private cameraDist = 11.5;
  private titleOrbitAngle = 0.36;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Virtual Mobile Inputs
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualSprint = false;
  private virtualGlide = false;

  // Inputs & Modals
  private keys = new Set<string>();
  private nearbyAction: {
    key: string;
    label: string;
    sublabel?: string;
    kind?: 'interact' | 'boat' | 'baghchal' | 'madal' | 'kite' | 'pottery';
    exec: () => void;
  } | null = null;
  private activeToast: GameSnapshot['activeToast'] = null;
  private toastTimer = 0;
  private toastIdCounter = 1;
  private activeDialog: GameSnapshot['activeDialog'] = null;
  private modalOpen = false;
  private currentLanternPower = 0.9;
  private emberTimer = 0;

  constructor(
    container: HTMLElement,
    onSnapshot: (snap: GameSnapshot) => void,
    onOpenMiniGame: (game: ActiveMiniGame) => void,
  ) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.onOpenMiniGame = onOpenMiniGame;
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
      preserveDrawingBuffer: true, // Required for real Photo Mode PNG postcard downloads
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = LIGHTING_PRESETS[this.timeOfDay].exposure;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const p = LIGHTING_PRESETS[this.timeOfDay];
    this.scene.background = new THREE.Color(p.sky);
    this.fog = new THREE.FogExp2(p.fog, p.fogDensity);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      52,
      (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight),
      0.25,
      490,
    );

    this.hemiLight = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(p.sunColor, p.sunIntensity);
    this.sunLight.position.set(...p.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 250;
    const d = 68;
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

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = buildMaterialPalette(this.textures);
    this.world = buildNepalWorld(this.mats);
    this.scene.add(this.world.root);

    this.playerRig = buildPlayerRig(this.mats);
    this.playerRig.applyOutfit(this.activeOutfitId);
    this.playerRig.applyGlider(this.activeGliderId);
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.scene.add(this.playerRig.group);

    this.particles = new ParticlePool(this.textures.glowSpriteMap);
    this.scene.add(this.particles.points);

    this.applySavedWorldVisuals();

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
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<SavedProgress>;
      if (Array.isArray(saved.discoveredLandmarks)) this.discoveredLandmarks = new Set(saved.discoveredLandmarks);
      if (Array.isArray(saved.collectedRelics)) this.collectedRelics = new Set(saved.collectedRelics);
      if (Array.isArray(saved.spunWheels)) this.spunWheels = new Set(saved.spunWheels);
      if (Array.isArray(saved.litBraziers)) this.litBraziers = new Set(saved.litBraziers);
      if (Array.isArray(saved.greetedGuides)) this.greetedGuides = new Set(saved.greetedGuides);
      if (Array.isArray(saved.completedQuests)) this.completedQuests = new Set(saved.completedQuests);
      if (Array.isArray(saved.unlockedOutfits)) {
        this.unlockedOutfits = new Set(['kathmandu-dhaka', ...saved.unlockedOutfits]);
      }
      if (typeof saved.activeOutfitId === 'string') this.activeOutfitId = saved.activeOutfitId;
      if (Array.isArray(saved.unlockedGliders)) {
        this.unlockedGliders = new Set(['prayer-flags', ...saved.unlockedGliders]);
      }
      if (typeof saved.activeGliderId === 'string') this.activeGliderId = saved.activeGliderId;
      if (Array.isArray(saved.spottedWildlife)) this.spottedWildlife = new Set(saved.spottedWildlife);
      if (typeof saved.wonBaghChal === 'boolean') this.wonBaghChal = saved.wonBaghChal;
      if (typeof saved.madalBestScore === 'number') this.madalBestScore = saved.madalBestScore;
      if (typeof saved.wonKite === 'boolean') this.wonKite = saved.wonKite;
      if (typeof saved.potteryBestScore === 'number') this.potteryBestScore = saved.potteryBestScore;
      if (typeof saved.postcardsTaken === 'number') this.postcardsTaken = saved.postcardsTaken;
      if (typeof saved.elapsedSeconds === 'number') this.elapsedSeconds = saved.elapsedSeconds;
      if (saved.timeOfDay && LIGHTING_PRESETS[saved.timeOfDay]) this.timeOfDay = saved.timeOfDay;
      if (saved.weather) this.weather = saved.weather;
      if (saved.audioMixer) this.audio.setMixer({ ...DEFAULT_AUDIO_MIXER, ...saved.audioMixer });
      if (saved.settings) this.settings = { ...DEFAULT_SETTINGS, ...saved.settings };
      if (saved.keyBindings) this.keyBindings = { ...DEFAULT_KEY_BINDINGS, ...saved.keyBindings };
    } catch {
      // Ignore corrupt save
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
        completedQuests: Array.from(this.completedQuests),
        unlockedOutfits: Array.from(this.unlockedOutfits),
        activeOutfitId: this.activeOutfitId,
        unlockedGliders: Array.from(this.unlockedGliders),
        activeGliderId: this.activeGliderId,
        spottedWildlife: Array.from(this.spottedWildlife),
        wonBaghChal: this.wonBaghChal,
        madalBestScore: this.madalBestScore,
        wonKite: this.wonKite,
        potteryBestScore: this.potteryBestScore,
        postcardsTaken: this.postcardsTaken,
        elapsedSeconds: this.elapsedSeconds,
        timeOfDay: this.timeOfDay,
        weather: this.weather,
        audioMixer: this.audio.getMixer(),
        settings: this.settings,
        keyBindings: this.keyBindings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota
    }
  }

  // ---- Public API ----

  public startGame(): void {
    this.audio.unlock();
    this.mode = 'playing';
    this.activeDialog = null;
    this.audio.playTempleBell(false);
    this.pushToast('Nepal Valley Awaits', 'New regions unlocked', 'Visit Pokhara Phewa Lake, Chitwan, Upper Mustang & Asan Market!');
    this.emitSnapshot();
  }

  public pauseGame(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.keys.clear();
      this.exitPointerLock();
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
      this.exitPointerLock();
    }
  }

  public setAudioMixer(next: AudioMixerState): void {
    this.audio.unlock();
    this.audio.setMixer(next);
    this.saveProgress();
    this.emitSnapshot();
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.saveProgress();
    this.emitSnapshot();
  }

  public getKeyBindings(): KeyBindings {
    return { ...this.keyBindings };
  }

  public setKeyBindings(next: KeyBindings): void {
    this.keyBindings = { ...next };
    this.saveProgress();
    this.emitSnapshot();
  }

  public selectOutfit(outfitId: string): void {
    if (!this.unlockedOutfits.has(outfitId)) return;
    this.activeOutfitId = outfitId;
    this.playerRig.applyOutfit(outfitId);
    this.audio.playRelicChime();
    this.particles.burst(this.playerX, this.playerY + 1.2, this.playerZ, 18, 0xf2be49, 2.5, -0.8, 0.7);
    this.saveProgress();
    this.emitSnapshot();
  }

  public selectGlider(gliderId: string): void {
    if (!this.unlockedGliders.has(gliderId)) return;
    this.activeGliderId = gliderId;
    this.playerRig.applyGlider(gliderId);
    this.audio.playRelicChime();
    this.saveProgress();
    this.emitSnapshot();
  }

  public speakGuide(text: string): void {
    this.audio.unlock();
    this.audio.speakNepali(text);
  }

  public recordBaghChalWin(): void {
    this.wonBaghChal = true;
    this.audio.playVictoryChord();
    this.particles.burst(this.playerX, this.playerY + 1.4, this.playerZ, 28, 0xf2be49, 3.6, -1.6, 0.95);
    this.pushToast('Bagh-Chal Victory', 'Tigers outsmarted!', '+350 Heritage Points recorded in your journal.');
    this.evaluateQuests();
    this.saveProgress();
    this.emitSnapshot();
  }

  public recordMadalScore(score: number): void {
    if (score > this.madalBestScore) {
      this.madalBestScore = score;
    }
    this.audio.playTempleBell(true);
    this.particles.burst(this.playerX, this.playerY + 1.4, this.playerZ, 28, 0xf2be49, 3.6, -1.6, 0.95);
    this.pushToast('Madal Ceremony Complete', `Best rhythm: ${this.madalBestScore}`, 'The courtyard echoes with your folk beat.');
    this.evaluateQuests();
    this.saveProgress();
    this.emitSnapshot();
  }

  public recordKiteWin(): void {
    this.wonKite = true;
    this.audio.playVictoryChord();
    this.particles.burst(this.playerX, this.playerY + 2.0, this.playerZ, 26, 0x3b82f6, 3.4, -1.0, 0.9);
    this.pushToast('Changa Chet Victory!', 'Sky Master of Dashain', '+300 Heritage Points awarded.');
    this.evaluateQuests();
    this.saveProgress();
    this.emitSnapshot();
  }

  public recordPotteryScore(score: number): void {
    if (score > this.potteryBestScore) {
      this.potteryBestScore = score;
    }
    this.audio.playTempleBell(false);
    this.particles.burst(this.playerX, this.playerY + 1.3, this.playerZ, 22, 0xd97326, 2.8, -1.2, 0.85);
    this.pushToast('Pottery Crafted', `Accuracy: ${score}%`, `Best Bhaktapur vessel: ${this.potteryBestScore}%`);
    this.evaluateQuests();
    this.saveProgress();
    this.emitSnapshot();
  }

  private getActiveQuestId(): string | null {
    const next = QUESTS.find((q) => !this.completedQuests.has(q.id));
    return next ? next.id : null;
  }

  private evaluateQuests(): void {
    const checks: Record<string, boolean> = {
      'quest-durbar':
        this.greetedGuides.has('guide-surya') &&
        (this.litBraziers.has('brazier-durbar-w') || this.litBraziers.has('brazier-durbar-e')),
      'quest-stupa':
        this.discoveredLandmarks.has('great-stupa') && this.spunWheels.size >= 3,
      'quest-phewa': this.discoveredLandmarks.has('tal-barahi'),
      'quest-chitwan':
        this.discoveredLandmarks.has('chitwan-reserve') && this.spottedWildlife.has('rhino'),
      'quest-artisan':
        this.wonBaghChal || this.wonKite || this.madalBestScore >= 250 || this.potteryBestScore >= 60,
      'quest-summit':
        this.discoveredLandmarks.has('mustang-monastery') && this.discoveredLandmarks.has('base-camp'),
    };

    for (const q of QUESTS) {
      if (this.completedQuests.has(q.id)) continue;
      if (checks[q.id]) {
        this.completedQuests.add(q.id);
        if (q.rewardOutfitId) {
          this.unlockedOutfits.add(q.rewardOutfitId);
          this.activeOutfitId = q.rewardOutfitId;
          this.playerRig.applyOutfit(q.rewardOutfitId);
        }
        if (q.rewardGliderId) {
          this.unlockedGliders.add(q.rewardGliderId);
          this.activeGliderId = q.rewardGliderId;
          this.playerRig.applyGlider(q.rewardGliderId);
        }
        this.audio.playVictoryChord();
        this.shakeTime = 0.16;
        this.pushToast(`Quest Complete · Ch.${q.chapter}`, q.title, `Unlocked: ${q.rewardLabel}`);
      }
    }
  }

  public resetJourney(): void {
    this.audio.unlock();
    this.discoveredLandmarks.clear();
    this.collectedRelics.clear();
    this.spunWheels.clear();
    this.litBraziers.clear();
    this.greetedGuides.clear();
    this.completedQuests.clear();
    this.unlockedOutfits = new Set(['kathmandu-dhaka']);
    this.activeOutfitId = 'kathmandu-dhaka';
    this.unlockedGliders = new Set(['prayer-flags']);
    this.activeGliderId = 'prayer-flags';
    this.spottedWildlife.clear();
    this.wonBaghChal = false;
    this.madalBestScore = 0;
    this.wonKite = false;
    this.potteryBestScore = 0;
    this.elapsedSeconds = 0;
    this.completed = false;
    this.activeDialog = null;
    this.inBoat = false;
    this.isGliding = false;
    this.photoMode = false;
    this.playerX = 0;
    this.playerZ = 38;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerHeading = Math.PI;
    this.cameraYaw = 0;
    this.playerRig.applyOutfit(this.activeOutfitId);
    this.playerRig.applyGlider(this.activeGliderId);
    this.world.playerBoat.x = -61.5;
    this.world.playerBoat.z = 0;
    this.world.playerBoat.heading = -Math.PI / 2;
    this.world.playerBoat.speed = 0;
    this.world.playerBoat.group.position.set(-61.5, LAKE_WATER_Y, 0);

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
    const prev = this.timeOfDay;
    this.timeOfDay = tod;
    if (prev !== tod && (tod === 'sunset' || tod === 'night')) {
      this.audio.playTempleBell(true);
    }
    this.saveProgress();
    this.emitSnapshot();
  }

  public cycleTimeOfDay(): void {
    const order: TimeOfDay[] = ['dawn', 'noon', 'sunset', 'night'];
    this.setTimeOfDay(order[(order.indexOf(this.timeOfDay) + 1) % order.length]);
  }

  public toggleAutoCycle(): void {
    this.autoCycle = !this.autoCycle;
    this.autoCycleTimer = 0;
    this.pushToast('Sky Cycle', this.autoCycle ? 'Auto Day/Night Enabled' : 'Manual Time Mode', this.autoCycle ? 'Dawn, Day, Golden & Tihar flow automatically.' : 'Select any sky preset freely.');
    this.emitSnapshot();
  }

  public setWeather(w: WeatherType): void {
    this.weather = w;
    this.audio.setRainLevel(w === 'rain' ? 1 : 0);
    this.saveProgress();
    this.emitSnapshot();
  }

  public cycleWeather(): void {
    const order: WeatherType[] = ['clear', 'mist', 'rain', 'snow'];
    this.setWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
  }

  public toggleCameraView(): void {
    this.cameraView = this.cameraView === 'third' ? 'first' : 'third';
    this.playerRig.setFirstPerson(this.cameraView === 'first' && !this.inBoat);
    this.pushToast('Camera View', this.cameraView === 'first' ? 'First-Person Explorer' : 'Third-Person Follow', 'Press C anytime to switch views.');
    this.emitSnapshot();
  }

  public togglePointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      this.exitPointerLock();
    } else {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  public togglePhotoMode(): void {
    this.photoMode = !this.photoMode;
    this.camera.fov = this.photoMode ? this.photoFov : 52;
    this.camera.updateProjectionMatrix();
    if (this.photoMode) {
      this.exitPointerLock();
    }
    this.emitSnapshot();
  }

  public setPhotoFov(fov: number): void {
    this.photoFov = THREE.MathUtils.clamp(fov, 26, 78);
    if (this.photoMode) {
      this.camera.fov = this.photoFov;
      this.camera.updateProjectionMatrix();
    }
    this.emitSnapshot();
  }

  /** Capture current WebGL scene onto an engraved Nepal Postcard PNG and download! */
  public downloadPostcard(caption: string): void {
    this.audio.unlock();
    this.audio.playShutter();
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;

    const out = document.createElement('canvas');
    const pad = 28;
    const footerH = 88;
    out.width = src.width + pad * 2;
    out.height = src.height + pad * 2 + footerH;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // Warm obsidian & saffron postcard frame
    ctx.fillStyle = '#15120f';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, pad, pad);

    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad - 1, pad - 1, src.width + 2, src.height + 2);

    const textY = pad + src.height + 38;
    ctx.fillStyle = '#f2be49';
    ctx.font = 'bold 26px Cinzel, Georgia, serif';
    ctx.fillText(caption.trim() || getRegionName(this.playerX, this.playerZ), pad + 6, textY);

    ctx.fillStyle = '#f4ede1';
    ctx.font = '15px "IBM Plex Mono", monospace';
    const meta = `NEPAL: VALLEY OF HERITAGE  ·  ${Math.round(1320 + Math.max(0, this.playerY - 1.5) * 28)} m  ·  ${this.timeOfDay.toUpperCase()} / ${this.weather.toUpperCase()}`;
    ctx.fillText(meta, pad + 6, textY + 30);

    const link = document.createElement('a');
    link.download = `nepal-postcard-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();

    this.postcardsTaken++;
    this.saveProgress();
    this.pushToast('Postcard Saved', 'Scenic snapshot downloaded', `${this.postcardsTaken} postcards saved in your album.`);
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  public teleportToLandmark(landmarkId: string): void {
    const lm = LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    this.inBoat = false;
    this.isGliding = false;
    this.playerRig.setFirstPerson(this.cameraView === 'first');

    let tx = lm.x;
    let tz = lm.z + 11.5;
    if (lm.id === 'great-stupa') {
      tx = lm.x + 12.5;
      tz = lm.z + 11;
    } else if (lm.id === 'lumbini-garden') {
      tx = lm.x + 11;
      tz = lm.z - 6;
    } else if (lm.id === 'tal-barahi') {
      tx = LAKE_CENTER.x;
      tz = LAKE_CENTER.z + 4.8;
    } else if (lm.id === 'phewa-dock') {
      tx = -52.5;
      tz = 0;
    } else if (lm.id === 'mustang-monastery') {
      tx = -58;
      tz = -68;
    } else if (lm.id === 'chitwan-reserve') {
      tx = 70;
      tz = 46;
    } else if (lm.id === 'royal-hiti') {
      tx = lm.x;
      tz = lm.z + 3.8;
    } else if (lm.id === 'durbar-pagoda') {
      tx = 0;
      tz = 33;
    } else if (lm.id === 'asan-bazaar') {
      tx = -2;
      tz = 54;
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
    if (this.inBoat) {
      this.disembarkBoat();
      return;
    }
    if (this.nearbyAction) {
      this.nearbyAction.exec();
    }
  }

  // Mobile Virtual Control Hooks
  public setVirtualMove(x: number, y: number): void {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  public setVirtualSprint(active: boolean): void {
    this.virtualSprint = active;
  }

  public setVirtualGlide(active: boolean): void {
    this.virtualGlide = active;
  }

  public triggerJump(): void {
    if (this.mode === 'playing') {
      this.audio.unlock();
      this.jumpBufferTimer = 0.14;
    }
  }

  public injectLookDelta(dx: number, dy: number): void {
    const sens = this.settings.lookSensitivity;
    this.cameraYaw -= dx * 0.0055 * sens;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0042 * sens, 0.06, 0.92);
  }

  private disembarkBoat(): void {
    const b = this.world.playerBoat;
    const dIsland = Math.hypot(b.x - LAKE_CENTER.x, b.z - LAKE_CENTER.z);
    if (dIsland < ISLAND_RADIUS + 4.8) {
      // Disembark onto Tal Barahi Island Temple!
      const ang = Math.atan2(b.z - LAKE_CENTER.z, b.x - LAKE_CENTER.x);
      this.playerX = LAKE_CENTER.x + Math.cos(ang) * (ISLAND_RADIUS - 1.1);
      this.playerZ = LAKE_CENTER.z + Math.sin(ang) * (ISLAND_RADIUS - 1.1);
      this.inBoat = false;
      this.playerY = walkableHeightAt(this.playerX, this.playerZ);
      this.playerRig.setFirstPerson(this.cameraView === 'first');
      this.audio.playFootstep('stone', false);
      this.pushToast('Tal Barahi Island', 'Disembarked safely', 'Explore the island temple or board again with E.');
      this.emitSnapshot();
      return;
    }

    // Disembark onto eastern dock / shore
    this.playerX = -53.5;
    this.playerZ = THREE.MathUtils.clamp(b.z, -5, 5);
    this.inBoat = false;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerRig.setFirstPerson(this.cameraView === 'first');
    this.audio.playFootstep('wood', false);
    this.pushToast('Phewa Dock', 'Back on shore', 'Press E near the boat anytime to set sail again.');
    this.emitSnapshot();
  }

  // ---- Input Handling ----

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') this.startGame();
      return;
    }

    if (code === 'Escape') {
      if (this.photoMode) {
        this.togglePhotoMode();
        return;
      }
      if (this.modalOpen) return;
      if (this.activeDialog) this.dismissDialog();
      else if (this.mode === 'playing') this.pauseGame();
      else if (this.mode === 'paused') this.resumeGame();
      return;
    }

    if (this.modalOpen) return;

    if (code === 'KeyT' && !e.repeat) {
      this.cycleTimeOfDay();
      return;
    }
    if (code === 'KeyV' && !e.repeat) {
      this.cycleWeather();
      return;
    }
    if (code === this.keyBindings.viewToggle && !e.repeat) {
      this.toggleCameraView();
      return;
    }
    if (code === this.keyBindings.photoMode && !e.repeat) {
      this.togglePhotoMode();
      return;
    }
    if (code === 'KeyL' && !e.repeat && !this.photoMode) {
      this.togglePointerLock();
      return;
    }
    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }
    if (code === this.keyBindings.interact && !e.repeat) {
      this.triggerInteract();
      return;
    }
    if (code === this.keyBindings.jump && !e.repeat && this.mode === 'playing' && !this.inBoat) {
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
    if (this.mode !== 'playing') return;
    if (this.pointerLocked) {
      this.injectLookDelta(e.movementX, e.movementY);
      return;
    }
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.injectLookDelta(dx, dy);
  };

  private onPointerUp = () => {
    this.isDragging = false;
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitSnapshot();
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    if (this.photoMode) {
      this.setPhotoFov(this.photoFov + e.deltaY * 0.03);
      return;
    }
    this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.012, 6.2, 23);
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
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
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
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
  }

  // ---- Main Loop ----

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.frameId = requestAnimationFrame(this.tick);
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
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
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

    if (this.autoCycle && this.mode === 'playing') {
      this.autoCycleTimer += dt;
      if (this.autoCycleTimer >= 36) {
        this.autoCycleTimer = 0;
        this.cycleTimeOfDay();
      }
    }

    this.updateAtmosphere(dt);
    this.updateWorldAnimations(dt);
    this.updateWeatherFX(dt);
    this.particles.update(dt);

    if (this.mode === 'title') {
      this.titleOrbitAngle += dt * 0.095;
      this.positionTitleCamera(this.elapsedClock);
      this.playerRig.updateAnimation(dt, 0, false, true, false, 0);
    } else if (this.mode === 'playing') {
      this.elapsedSeconds += dt;
      if (this.inBoat) {
        this.updateBoat(dt);
      } else {
        this.updatePlayer(dt);
      }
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
    const radius = 42 + Math.sin(t * 0.12) * 5;
    this.camera.position.set(
      -12 + Math.sin(this.titleOrbitAngle) * radius,
      15.5 + Math.sin(t * 0.25) * 1.6,
      12 + Math.cos(this.titleOrbitAngle) * radius,
    );
    this.camera.lookAt(-12, 7.2, -10);
  }

  private updateAtmosphere(dt: number): void {
    const p = LIGHTING_PRESETS[this.timeOfDay];
    const k = 1 - Math.exp(-2.8 * dt);

    const fogBoost = this.weather === 'mist' ? 0.0095 : this.weather === 'rain' ? 0.0068 : this.weather === 'snow' ? 0.006 : p.fogDensity;
    const sunWeatherDim = this.weather === 'rain' ? 0.62 : this.weather === 'snow' ? 0.78 : this.weather === 'mist' ? 0.8 : 1.0;

    _tmpSky.copy(this.scene.background as THREE.Color);
    _tmpTarget.setHex(p.sky);
    if (this.weather === 'mist') _tmpTarget.lerp(new THREE.Color(0xcbd5db), 0.45);
    if (this.weather === 'rain') _tmpTarget.lerp(new THREE.Color(0x475569), 0.55);
    if (this.weather === 'snow') _tmpTarget.lerp(new THREE.Color(0xd2dde6), 0.42);
    _tmpSky.lerp(_tmpTarget, k);
    (this.scene.background as THREE.Color).copy(_tmpSky);

    this.fog.color.lerp(_tmpTarget, k);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, fogBoost, k);

    _tmpTarget.setHex(p.sunColor);
    this.sunLight.color.lerp(_tmpTarget, k);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, p.sunIntensity * sunWeatherDim, k);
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
    this.mats.lanternGlow.emissiveIntensity = 0.25 + this.currentLanternPower * 1.45;
    this.mats.windowGlow.emissiveIntensity = Math.max(0.05, (this.currentLanternPower - 0.35) * 1.5);
    this.world.lanternLights.forEach((l) => (l.intensity = this.currentLanternPower * 2.3));
    this.world.lanternSprites.forEach((s) => (s.material.opacity = 0.14 + this.currentLanternPower * 0.58));

    // Stars & Crescent Moon smoothly fade in at Dusk / Tihar Night
    const nightVis = this.timeOfDay === 'night' ? 0.92 : this.timeOfDay === 'sunset' ? 0.3 : 0;
    const starMat = this.world.starfield.material as THREE.PointsMaterial;
    starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, nightVis, k);
    const moonMat = this.world.moonMesh.material as THREE.MeshBasicMaterial;
    moonMat.opacity = THREE.MathUtils.lerp(moonMat.opacity, nightVis * 0.9, k);

    // Fireflies glow around Lumbini & Chitwan at Sunset/Night
    const ffMat = this.world.fireflyPoints.material as THREE.PointsMaterial;
    ffMat.opacity = THREE.MathUtils.lerp(ffMat.opacity, this.timeOfDay === 'night' ? 0.85 : this.timeOfDay === 'sunset' ? 0.45 : 0, k);
  }

  private updateWeatherFX(dt: number): void {
    const rainMat = this.world.rainPoints.material as THREE.PointsMaterial;
    rainMat.opacity = THREE.MathUtils.lerp(rainMat.opacity, this.weather === 'rain' ? 0.65 : 0, dt * 3);
    if (rainMat.opacity > 0.02) {
      const pos = this.world.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - 34 * dt;
        if (y < 0) {
          y = 40;
          pos.setX(i, this.playerX + (Math.random() - 0.5) * 90);
          pos.setZ(i, this.playerZ + (Math.random() - 0.5) * 90);
        }
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    const snowMat = this.world.snowPoints.material as THREE.PointsMaterial;
    snowMat.opacity = THREE.MathUtils.lerp(snowMat.opacity, this.weather === 'snow' ? 0.85 : 0, dt * 3);
    if (snowMat.opacity > 0.02) {
      const pos = this.world.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) + Math.sin(this.elapsedClock + i) * 1.1 * dt;
        let y = pos.getY(i) - 4.2 * dt;
        if (y < 0) {
          y = 38;
          x = this.playerX + (Math.random() - 0.5) * 92;
          pos.setZ(i, this.playerZ + (Math.random() - 0.5) * 92);
        }
        pos.setX(i, x);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }

  private updateWorldAnimations(dt: number): void {
    const t = this.elapsedClock;

    for (let i = 0; i < this.world.prayerFlagMeshes.length; i++) {
      const f = this.world.prayerFlagMeshes[i];
      const ph = (f.userData.phase as number) || 0;
      f.rotation.x = 0.12 + Math.sin(t * 3.1 + ph) * 0.26;
    }

    if (this.world.riverWaterMat.map) {
      this.world.riverWaterMat.map.offset.y = -t * 0.18;
    }

    // Waterfall foam scroll animation
    for (let i = 0; i < this.world.waterfallMats.length; i++) {
      const m = this.world.waterfallMats[i];
      if (m.map) m.map.offset.y = t * 0.72 + i * 0.25;
    }

    // River rapids streaks flowing south
    for (let i = 0; i < this.world.rapidFoamMeshes.length; i++) {
      const s = this.world.rapidFoamMeshes[i];
      let z = (s.userData.zPos as number) + (s.userData.spd as number) * dt;
      if (z > 82) z = -80;
      s.userData.zPos = z;
      const lane = s.userData.laneOffset as number;
      s.position.x = riverCenterX(z) + lane * 3.1;
      s.position.z = z;
    }

    // Drifting Himalayan mountain cloud banks
    for (let i = 0; i < this.world.cloudGroups.length; i++) {
      const cg = this.world.cloudGroups[i];
      cg.position.x += ((cg.userData.speed as number) || 1.4) * dt;
      if (cg.position.x > 165) cg.position.x = -165;
      cg.position.y = (cg.userData.baseY as number) + Math.sin(t * 0.25 + (cg.userData.phase as number)) * 1.1;
    }

    // Fluttering kites on the Changa Chet stand & spinning pottery wheel
    this.world.kiteDisplayGroup.rotation.y = Math.sin(t * 1.4) * 0.14;
    this.world.kiteDisplayGroup.position.y = Math.sin(t * 2.1) * 0.25;
    this.world.potteryWheelDisk.rotation.y += dt * 3.6;

    // River proximity audio scaling (river + waterfalls)
    const distRiver = Math.abs(this.playerX - riverCenterX(this.playerZ));
    const distLake = Math.max(0, Math.hypot(this.playerX - LAKE_CENTER.x, this.playerZ - LAKE_CENTER.z) - LAKE_RADIUS);
    const riverProx = Math.max(0, 1 - Math.min(distRiver, distLake) / 28);
    this.audio.setRiverProximity(riverProx);

    this.world.hitiWaterStream.scale.x = 0.92 + Math.sin(t * 9) * 0.08;
    this.world.hitiWaterStream.scale.z = 0.92 + Math.cos(t * 11) * 0.08;

    // Gentle breeze sway on Chitwan tall elephant grass
    if (this.world.grassMesh) {
      this.world.grassMesh.rotation.z = Math.sin(t * 1.2) * 0.015;
    }

    // Bobbing Golden Diyo Relics
    for (let i = 0; i < this.world.relics.length; i++) {
      const r = this.world.relics[i];
      if (r.collected) continue;
      r.group.position.y = r.baseY + Math.sin(t * 2.3 + i * 0.9) * 0.24;
      r.group.rotation.y = t * 1.4 + i;
    }

    // Spinning Mani Prayer Wheels
    for (let i = 0; i < this.world.wheelBanks.length; i++) {
      const wb = this.world.wheelBanks[i];
      wb.angularVelocity = Math.max(wb.spun ? 0.85 : 0.2, wb.angularVelocity * Math.exp(-0.9 * dt));
      for (let j = 0; j < wb.cylinders.length; j++) {
        wb.cylinders[j].rotation.y += wb.angularVelocity * dt;
      }
      if (!wb.spun) wb.halo.material.opacity = 0.34 + Math.sin(t * 2.8 + i) * 0.14;
    }

    // Lit Braziers + Embers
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
      if (emitEmbers) this.particles.emitEmber(b.def.x, b.group.position.y + 1.35, b.def.z);
    }

    // Tihar Festival Floating Sky Lanterns
    const showLanterns = this.timeOfDay === 'sunset' || this.timeOfDay === 'night';
    for (let i = 0; i < this.world.skyLanterns.length; i++) {
      const sl = this.world.skyLanterns[i];
      sl.group.visible = showLanterns;
      if (!showLanterns) continue;
      sl.y += sl.speed * dt;
      if (sl.y > 46) sl.y = 8;
      sl.group.position.set(sl.baseX + Math.sin(t * 0.4 + sl.phase) * 2.4, sl.y, sl.baseZ + Math.cos(t * 0.35 + sl.phase) * 2.4);
    }

    // Drifting Phewa Lake Water Lamps
    for (let i = 0; i < this.world.floatingLamps.length; i++) {
      const l = this.world.floatingLamps[i];
      const ang = (l.userData.orbitA as number) + t * 0.03 * (i % 2 === 0 ? 1 : -1);
      const rad = l.userData.orbitR as number;
      l.position.set(
        (l.userData.cx as number) + Math.cos(ang) * rad,
        (l.userData.baseY as number) + Math.sin(t * 2 + i) * 0.03,
        (l.userData.cz as number) + Math.sin(ang) * rad,
      );
    }

    // Meandering Yaks
    for (let i = 0; i < this.world.yaks.length; i++) {
      const yak = this.world.yaks[i];
      yak.angle += yak.speed * dt;
      const nx = yak.homeX + Math.cos(yak.angle) * yak.radius;
      const nz = yak.homeZ + Math.sin(yak.angle) * yak.radius;
      yak.group.position.set(nx, walkableHeightAt(nx, nz), nz);
      yak.group.rotation.y = Math.atan2(-Math.sin(yak.angle), Math.cos(yak.angle));
    }

    // Roaming Chitwan One-Horned Rhinos
    for (let i = 0; i < this.world.rhinos.length; i++) {
      const rh = this.world.rhinos[i];
      rh.angle += rh.speed * dt;
      const nx = rh.homeX + Math.cos(rh.angle) * rh.radius;
      const nz = rh.homeZ + Math.sin(rh.angle) * rh.radius;
      rh.group.position.set(nx, walkableHeightAt(nx, nz), nz);
      rh.group.rotation.y = Math.atan2(-Math.sin(rh.angle), Math.cos(rh.angle));
    }

    // Strolling Valley Villagers & Doko Porters
    for (let i = 0; i < this.world.villagers.length; i++) {
      const v = this.world.villagers[i];
      v.t += v.dir * v.speed * dt;
      if (v.t >= 1) {
        v.t = 1;
        v.dir = -1;
      } else if (v.t <= 0) {
        v.t = 0;
        v.dir = 1;
      }
      const vx = THREE.MathUtils.lerp(v.ax, v.bx, v.t);
      const vz = THREE.MathUtils.lerp(v.az, v.bz, v.t);
      v.group.position.set(vx, walkableHeightAt(vx, vz), vz);
      const dx = (v.bx - v.ax) * v.dir;
      const dz = (v.bz - v.az) * v.dir;
      v.group.rotation.y = Math.atan2(dx, dz);
    }

    // Danphe Birds & Eagles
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

    // Gentle boat bobbing when moored
    if (!this.inBoat) {
      this.world.playerBoat.group.position.y = LAKE_WATER_Y + Math.sin(t * 2.0) * 0.05;
    }

    // Guide breathing
    for (let i = 0; i < this.world.guides.length; i++) {
      const g = this.world.guides[i];
      g.group.position.y = g.baseY + Math.sin(t * 1.9 + i) * 0.025;
    }
  }

  private updateBoat(dt: number): void {
    const b = this.world.playerBoat;
    const throttle =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      this.virtualMoveY;
    const steer =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      this.virtualMoveX;

    if (!this.modalOpen && !this.activeDialog) {
      const brisk = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint;
      const targetSpd = throttle * (brisk ? 10.2 : 6.8);
      b.speed = THREE.MathUtils.lerp(b.speed, targetSpd, dt * 3.5);
      b.heading += steer * 1.55 * dt;

      let nx = b.x + Math.sin(b.heading) * b.speed * dt;
      let nz = b.z + Math.cos(b.heading) * b.speed * dt;

      // Clamp smoothly inside Phewa Lake water ring (around Tal Barahi island)
      const dx = nx - LAKE_CENTER.x;
      const dz = nz - LAKE_CENTER.z;
      const dist = Math.hypot(dx, dz);
      const maxR = LAKE_RADIUS - 2.6;
      const minR = ISLAND_RADIUS + 2.2;
      if (dist > maxR) {
        nx = LAKE_CENTER.x + (dx / dist) * maxR;
        nz = LAKE_CENTER.z + (dz / dist) * maxR;
      } else if (dist < minR && dist > 0.01) {
        nx = LAKE_CENTER.x + (dx / dist) * minR;
        nz = LAKE_CENTER.z + (dz / dist) * minR;
      }

      b.x = nx;
      b.z = nz;
      this.cameraYaw = THREE.MathUtils.lerp(this.cameraYaw, b.heading + Math.PI, dt * 2.2);
    }

    const rowCycle = Math.abs(b.speed) > 0.5 ? Math.sin(this.elapsedClock * 6.0) * 0.42 : 0;
    b.oarL.rotation.y = rowCycle;
    b.oarR.rotation.y = -rowCycle;
    b.group.position.set(b.x, LAKE_WATER_Y + Math.sin(this.elapsedClock * 2.5) * 0.05, b.z);
    b.group.rotation.y = b.heading;

    if (Math.abs(b.speed) > 1.2) {
      this.paddleSoundTimer += dt;
      if (this.paddleSoundTimer > 0.95) {
        this.paddleSoundTimer = 0;
        this.audio.playPaddleSplash();
        this.particles.burst(b.x, LAKE_WATER_Y + 0.15, b.z, 5, 0xcbeaf5, 1.4, -0.4, 0.45);
      }
    }

    // Seat player snugly inside boat
    this.playerX = b.x;
    this.playerZ = b.z;
    this.playerY = LAKE_WATER_Y + 0.25;
    this.playerHeading = b.heading;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = b.heading;
    this.playerRig.updateAnimation(dt, 0, false, true, false, 0);
  }

  private updatePlayer(dt: number): void {
    if (this.keys.has('KeyQ')) this.cameraYaw += dt * 1.9;
    if (this.keys.has('KeyR')) this.cameraYaw -= dt * 1.9;

    const fwdInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      this.virtualMoveY;
    const sideInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.virtualMoveX;
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint;

    _fwd.set(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    _right.set(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_fwd, fwdInput);
    _moveDir.addScaledVector(_right, sideInput);

    // Check Pokhara Paraglider scarf deploy when airborne & holding Space / Jump
    const holdingGlide =
      (this.keys.has(this.keyBindings.jump) || this.keys.has('Space') || this.virtualGlide) &&
      !this.grounded &&
      this.playerVy < 0.8;
    this.isGliding = holdingGlide && !this.modalOpen && !this.activeDialog;

    let speed = 0;
    if (_moveDir.lengthSq() > 0.001 && !this.activeDialog && !this.modalOpen) {
      _moveDir.normalize();
      speed = this.isGliding ? 16.5 : sprinting ? 14.2 : 8.4;
      let rx = this.playerX + _moveDir.x * speed * dt;
      let rz = this.playerZ + _moveDir.z * speed * dt;

      const playerR = 0.55;
      for (let i = 0; i < this.world.colliders.length; i++) {
        const c = this.world.colliders[i];
        const dx = rx - c.x;
        const dz = rz - c.z;
        const dist = Math.hypot(dx, dz);
        const minD = c.r + playerR;
        if (dist < minD && dist > 0.0001) {
          rx += (dx / dist) * (minD - dist);
          rz += (dz / dist) * (minD - dist);
        }
      }

      const distCenter = Math.hypot(rx, rz);
      if (distCenter > VALLEY_PLAYABLE_RADIUS) {
        const s = VALLEY_PLAYABLE_RADIUS / distCenter;
        rx *= s;
        rz *= s;
      }

      this.playerX = rx;
      this.playerZ = rz;

      const targetHeading = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetHeading - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));

      if (this.grounded) {
        this.stepDist += speed * dt;
        if (this.stepDist >= (sprinting ? 3.1 : 2.5)) {
          this.stepDist = 0;
          this.audio.playFootstep(getTerrainSurface(this.playerX, this.playerZ), sprinting);
        }
      }
    }

    const groundY = walkableHeightAt(this.playerX, this.playerZ);
    if (this.grounded) this.coyoteTimer = 0.12;
    else this.coyoteTimer -= dt;

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0 && !this.activeDialog && !this.modalOpen) {
        this.playerVy = 9.8;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squash = 0.22;
        this.audio.playJump();
      }
    }

    if (this.isGliding) {
      this.playerVy = Math.max(-2.1, this.playerVy - 5.2 * dt);
    } else {
      this.playerVy -= 24 * dt;
    }
    this.playerY += this.playerVy * dt;

    if (this.playerY <= groundY) {
      if (!this.grounded && this.playerVy < -5.5) {
        this.squash = -0.18;
        this.audio.playFootstep(getTerrainSurface(this.playerX, this.playerZ), true);
      }
      this.playerY = groundY;
      this.playerVy = 0;
      this.grounded = true;
      this.isGliding = false;
    }

    // Subtle dynamic FOV surge when sprinting or gliding
    if (!this.photoMode) {
      const targetFov = this.isGliding ? 60 : sprinting && speed > 10 ? 56 : 52;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    this.squash = THREE.MathUtils.lerp(this.squash, 0, 1 - Math.exp(-12 * dt));
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.playerRig.updateAnimation(dt, speed, sprinting, this.grounded, this.isGliding, this.squash);
    this.audio.setElevationWind((this.playerY - 1.5) / 14, this.isGliding);
  }

  private spotWildlife(speciesId: 'rhino' | 'yak' | 'danphe' | 'eagle'): void {
    if (this.spottedWildlife.has(speciesId)) return;
    this.spottedWildlife.add(speciesId);
    const spec = WILDLIFE_SPECIES.find((w) => w.id === speciesId);
    this.audio.playRelicChime();
    this.pushToast('Wildlife Journal Entry', spec?.name ?? speciesId, spec?.nepaliName ?? '');
    this.evaluateQuests();
    this.saveProgress();
    this.emitSnapshot();
  }

  private updateInteractions(): void {
    // 1. Landmarks
    for (const lm of LANDMARKS) {
      if (this.discoveredLandmarks.has(lm.id)) continue;
      if (Math.hypot(this.playerX - lm.x, this.playerZ - lm.z) < lm.radius) {
        this.discoveredLandmarks.add(lm.id);
        this.audio.playTempleBell(true);
        this.shakeTime = 0.14;
        this.particles.burst(this.playerX, this.playerY + 1.4, this.playerZ, 24, 0xf2be49, 3.6, -1.6, 0.95);
        this.pushToast('Landmark Discovered', lm.name, lm.shortLore);
        this.evaluateQuests();
        this.checkCompletion();
        this.saveProgress();
        this.emitSnapshot();
      }
    }

    // 2. Relics
    for (const r of this.world.relics) {
      if (r.collected) continue;
      if (Math.hypot(this.playerX - r.def.x, this.playerZ - r.def.z) < 2.35) {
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

    // 3. Auto-spot nearby wildlife for the Photo Journal
    if (!this.spottedWildlife.has('rhino')) {
      for (const rh of this.world.rhinos) {
        if (Math.hypot(this.playerX - rh.group.position.x, this.playerZ - rh.group.position.z) < 16) {
          this.spotWildlife('rhino');
          break;
        }
      }
    }
    if (!this.spottedWildlife.has('yak')) {
      for (const yk of this.world.yaks) {
        if (Math.hypot(this.playerX - yk.group.position.x, this.playerZ - yk.group.position.z) < 15) {
          this.spotWildlife('yak');
          break;
        }
      }
    }
    if (!this.spottedWildlife.has('danphe') || !this.spottedWildlife.has('eagle')) {
      for (let i = 0; i < this.world.birds.length; i++) {
        const b = this.world.birds[i];
        const dist = Math.hypot(this.playerX - b.group.position.x, this.playerZ - b.group.position.z);
        if (dist < 22) {
          this.spotWildlife(i >= 5 ? 'eagle' : 'danphe');
        }
      }
    }

    if (this.inBoat) {
      this.nearbyAction = {
        key: 'E',
        label: 'Step Ashore',
        sublabel: Math.hypot(this.world.playerBoat.x - LAKE_CENTER.x, this.world.playerBoat.z - LAKE_CENTER.z) < ISLAND_RADIUS + 4.8 ? 'Tal Barahi Island Temple' : 'Phewa Dock',
        kind: 'boat',
        exec: () => this.disembarkBoat(),
      };
      return;
    }

    let best: typeof this.nearbyAction = null;
    let bestDist = 4.6;

    // Rowboat boarding near Phewa dock OR island shore
    const b = this.world.playerBoat;
    const dBoat = Math.hypot(this.playerX - b.x, this.playerZ - b.z);
    if (dBoat < 6.8 || Math.hypot(this.playerX + 56, this.playerZ) < 4.5) {
      bestDist = 3.0;
      best = {
        key: 'E',
        label: 'Board Rowboat',
        sublabel: 'Sail Phewa Lake to Tal Barahi Island',
        kind: 'boat',
        exec: () => {
          this.inBoat = true;
          this.playerRig.setFirstPerson(false);
          this.audio.playPaddleSplash();
          this.pushToast('Phewa Lake Dunga', 'Row across the water', 'Use W/S to row and A/D to steer toward the island temple.');
          this.emitSnapshot();
        },
      };
    }

    // Bagh-Chal traditional board game station
    const dBagh = Math.hypot(this.playerX - BAGH_CHAL_POS.x, this.playerZ - BAGH_CHAL_POS.z);
    if (dBagh < bestDist) {
      bestDist = dBagh;
      best = {
        key: 'E',
        label: 'Play Bagh-Chal',
        sublabel: 'Traditional Nepali Tigers & Goats game',
        kind: 'baghchal',
        exec: () => this.onOpenMiniGame('baghchal'),
      };
    }

    // Madal folk drum rhythm ceremony station
    const dMadal = Math.hypot(this.playerX - MADAL_DRUM_POS.x, this.playerZ - MADAL_DRUM_POS.z);
    if (dMadal < bestDist) {
      bestDist = dMadal;
      best = {
        key: 'E',
        label: 'Play Madal Drum',
        sublabel: 'Durbar Square rhythm ceremony',
        kind: 'madal',
        exec: () => this.onOpenMiniGame('madal'),
      };
    }

    // Changa Chet kite flying station
    const dKite = Math.hypot(this.playerX - KITE_POS.x, this.playerZ - KITE_POS.z);
    if (dKite < bestDist) {
      bestDist = dKite;
      best = {
        key: 'E',
        label: 'Fly Changa Chet Kite',
        sublabel: 'Traditional Dashain sky kite battle',
        kind: 'kite',
        exec: () => this.onOpenMiniGame('kite'),
      };
    }

    // Bhaktapur pottery wheel station
    const dPot = Math.hypot(this.playerX - POTTERY_POS.x, this.playerZ - POTTERY_POS.z);
    if (dPot < bestDist) {
      bestDist = dPot;
      best = {
        key: 'E',
        label: 'Spin Pottery Wheel',
        sublabel: 'Craft a traditional Bhaktapur clay vessel',
        kind: 'pottery',
        exec: () => this.onOpenMiniGame('pottery'),
      };
    }

    for (const wb of this.world.wheelBanks) {
      const d = Math.hypot(this.playerX - wb.def.x, this.playerZ - wb.def.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: 'E',
          label: wb.spun ? 'Spin Wheels Again' : 'Spin Prayer Wheels',
          sublabel: wb.def.label,
          kind: 'interact',
          exec: () => {
            wb.angularVelocity = 11.5;
            this.audio.playPrayerWheelSpin();
            this.particles.burst(wb.def.x, wb.group.position.y + 1.8, wb.def.z, 18, 0xf2be49, 2.9, -0.6, 0.85);
            if (!wb.spun) {
              wb.spun = true;
              wb.halo.visible = false;
              this.spunWheels.add(wb.def.id);
              this.pushToast('Wheels Blessed', wb.def.label, `${this.spunWheels.size} of ${TOTAL_TARGETS.wheels} prayer banks turned.`);
              this.evaluateQuests();
              this.checkCompletion();
              this.saveProgress();
            }
            this.emitSnapshot();
          },
        };
      }
    }

    for (const bz of this.world.braziers) {
      if (bz.lit) continue;
      const d = Math.hypot(this.playerX - bz.def.x, this.playerZ - bz.def.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: 'E',
          label: 'Light Brazier',
          sublabel: bz.def.label,
          kind: 'interact',
          exec: () => {
            bz.lit = true;
            this.litBraziers.add(bz.def.id);
            this.audio.playBrazierIgnite();
            this.shakeTime = 0.1;
            this.particles.burst(bz.def.x, bz.group.position.y + 1.4, bz.def.z, 30, 0xff9a2e, 4.0, -1.2, 0.95);
            this.pushToast('Flame Kindled', bz.def.label, `${this.litBraziers.size} of ${TOTAL_TARGETS.braziers} braziers lit.`);
            this.evaluateQuests();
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
          kind: 'interact',
          exec: () => {
            this.greetedGuides.add(g.def.id);
            this.audio.playRelicChime();
            this.audio.speakNepali(g.def.nepaliSpeech);
            this.activeDialog = {
              name: g.def.name,
              role: g.def.role,
              topicTitle: g.def.topicTitle,
              text: `${g.def.greeting} ${g.def.lore}`,
              nepaliSpeech: g.def.nepaliSpeech,
            };
            this.evaluateQuests();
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
    if (
      this.discoveredLandmarks.size >= TOTAL_TARGETS.landmarks &&
      this.collectedRelics.size >= TOTAL_TARGETS.relics &&
      this.litBraziers.size >= TOTAL_TARGETS.braziers
    ) {
      this.completed = true;
      this.mode = 'victory';
      this.audio.playVictoryChord();
      this.emitSnapshot();
    }
  }

  private updateFollowCamera(dt: number): void {
    if (this.cameraView === 'first' && !this.inBoat && this.mode === 'playing') {
      this.camera.position.set(this.playerX, this.playerY + 1.82, this.playerZ);
      _lookGoal.set(
        this.playerX - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * 14,
        this.playerY + 1.82 - Math.sin(this.cameraPitch) * 14,
        this.playerZ - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * 14,
      );
      this.camera.lookAt(_lookGoal);
      return;
    }

    const smoothRate = 4.2 + (1 - this.settings.cameraSmoothing) * 11;
    const k = 1 - Math.exp(-smoothRate * dt);
    const dist = this.inBoat ? this.cameraDist + 2.5 : this.cameraDist;
    const hor = Math.cos(this.cameraPitch) * dist;
    const ver = Math.sin(this.cameraPitch) * dist;

    _camGoal.set(
      this.playerX + Math.sin(this.cameraYaw) * hor,
      this.playerY + 2.2 + ver,
      this.playerZ + Math.cos(this.cameraYaw) * hor,
    );
    const camGround = walkableHeightAt(_camGoal.x, _camGoal.z);
    if (_camGoal.y < camGround + 1.4) _camGoal.y = camGround + 1.4;

    this.camera.position.lerp(_camGoal, k);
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
    this.activeToast = { id: this.toastIdCounter++, kicker, title, body };
    this.toastTimer = 4.6;
  }

  private computeScore(): number {
    return (
      this.discoveredLandmarks.size * 250 +
      this.collectedRelics.size * 100 +
      this.spunWheels.size * 75 +
      this.litBraziers.size * 150 +
      this.greetedGuides.size * 80 +
      this.completedQuests.size * 300 +
      this.spottedWildlife.size * 120 +
      (this.wonBaghChal ? 350 : 0) +
      (this.wonKite ? 300 : 0) +
      Math.min(600, Math.floor(this.madalBestScore / 10) * 15) +
      Math.min(400, this.potteryBestScore * 4) +
      this.postcardsTaken * 40
    );
  }

  private buildRadarEntities(): RadarEntity[] {
    const out: RadarEntity[] = [];
    for (const lm of LANDMARKS) {
      out.push({
        id: lm.id,
        kind: 'landmark',
        x: lm.x,
        z: lm.z,
        label: lm.name,
        done: this.discoveredLandmarks.has(lm.id),
      });
    }
    for (const g of this.world.guides) {
      out.push({
        id: g.def.id,
        kind: 'guide',
        x: g.def.x,
        z: g.def.z,
        label: g.def.name,
        done: this.greetedGuides.has(g.def.id),
      });
    }
    for (const r of this.world.relics) {
      if (r.collected) continue;
      out.push({ id: r.def.id, kind: 'relic', x: r.def.x, z: r.def.z });
    }
    for (const rh of this.world.rhinos) {
      out.push({ id: `rhino-${rh.homeX}`, kind: 'wildlife', x: rh.group.position.x, z: rh.group.position.z });
    }
    for (const yk of this.world.yaks) {
      out.push({ id: `yak-${yk.homeX}`, kind: 'wildlife', x: yk.group.position.x, z: yk.group.position.z });
    }
    out.push(
      { id: 'act-bagh', kind: 'activity', x: BAGH_CHAL_POS.x, z: BAGH_CHAL_POS.z, label: 'Bagh-Chal' },
      { id: 'act-madal', kind: 'activity', x: MADAL_DRUM_POS.x, z: MADAL_DRUM_POS.z, label: 'Madal' },
      { id: 'act-kite', kind: 'activity', x: KITE_POS.x, z: KITE_POS.z, label: 'Kite' },
      { id: 'act-pot', kind: 'activity', x: POTTERY_POS.x, z: POTTERY_POS.z, label: 'Pottery' },
    );
    return out;
  }

  private emitSnapshot(): void {
    const score = this.computeScore();
    const interactKeyLabel = this.keyBindings.interact.replace(/^Key/, '');
    this.onSnapshot({
      mode: this.mode,
      timeOfDay: this.timeOfDay,
      autoCycle: this.autoCycle,
      weather: this.weather,
      cameraView: this.cameraView,
      pointerLocked: this.pointerLocked,
      photoMode: this.photoMode,
      photoFov: this.photoFov,
      inBoat: this.inBoat,
      isGliding: this.isGliding,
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
      completedQuests: Array.from(this.completedQuests),
      activeQuestId: this.getActiveQuestId(),
      unlockedOutfits: Array.from(this.unlockedOutfits),
      activeOutfitId: this.activeOutfitId,
      unlockedGliders: Array.from(this.unlockedGliders),
      activeGliderId: this.activeGliderId,
      spottedWildlife: Array.from(this.spottedWildlife),
      wonBaghChal: this.wonBaghChal,
      madalBestScore: this.madalBestScore,
      wonKite: this.wonKite,
      potteryBestScore: this.potteryBestScore,
      postcardsTaken: this.postcardsTaken,
      score,
      rankTitle: getHeritageRank(score),
      audioMixer: this.audio.getMixer(),
      radarEntities: this.buildRadarEntities(),
      nearbyPrompt: this.nearbyAction
        ? {
            key: interactKeyLabel,
            label: this.nearbyAction.label,
            sublabel: this.nearbyAction.sublabel,
            kind: this.nearbyAction.kind,
          }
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
    this.exitPointerLock();
    this.unbindEvents();
    this.world.dispose();
    this.particles.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
