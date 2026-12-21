import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AudioManager } from './AudioManager';
import { CameraController } from './CameraController';
import { INVENTORY_ITEMS, MANGO_SPAWN_POINTS, WORLD_LOCATIONS } from './data/gameData';
import { InventoryManager } from './InventoryManager';
import { MissionManager } from './MissionManager';
import { NPCManager } from './NPCManager';
import { PlayerController } from './PlayerController';
import { ProceduralTextures } from './ProceduralTextures';
import { createInitialSave, SaveManager } from './SaveManager';
import {
  DialogueState,
  GameScreen,
  GameSettings,
  GameSnapshot,
  InteractPrompt,
  MiniGameState,
  TimePreset,
  ToastMessage,
  WeatherType,
} from './types';
import { UIManager } from './UIManager';
import { DrivableVehicle, VehicleManager } from './VehicleManager';
import { WorldManager } from './WorldManager';

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

export class GameEngine {
  public readonly ui = new UIManager();

  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();

  private textures = new ProceduralTextures();
  private audio = new AudioManager();
  private saveManager = new SaveManager();
  private inventory = new InventoryManager();
  private missions = new MissionManager();
  private world: WorldManager;
  private npcs: NPCManager;
  private vehicles: VehicleManager;
  private player: PlayerController;
  private camCtrl = new CameraController();

  private frameId = 0;
  private disposed = false;
  private elapsed = 0;
  private lastEmitTime = 0;
  private toastCounter = 1;

  // Live Game State
  private screen: GameScreen = 'menu';
  private modalOpen = false;
  private money = 150;
  private xp = 0;
  private collectedMangoIds = new Set<string>();
  private timeOfDay = 15.5;
  private settings: GameSettings;
  private activeDialogue: DialogueState | null = null;
  private activeMiniGame: MiniGameState | null = null;
  private toasts: ToastMessage[] = [];
  private currentInteractPrompt: InteractPrompt | null = null;
  private currentVehicle: DrivableVehicle | null = null;
  private nearbyVehicle: DrivableVehicle | null = null;
  private lastBoostState = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.settings = this.saveManager.loadSettings();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.style.outline = 'none';
    container.appendChild(this.renderer.domElement);
    this.textures.setMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x76c0ec);
    this.scene.fog = new THREE.FogExp2(0x76c0ec, 0.0032);

    // Zero-dependency studio PMREM environment reflection for metallic/glass realism
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      480
    );

    this.world = new WorldManager(this.scene, this.textures);
    this.npcs = new NPCManager(this.scene);
    this.vehicles = new VehicleManager(this.scene, this.textures);
    this.player = new PlayerController(this.scene, this.audio);

    this.audio.setVolume(this.settings.masterVolume, this.settings.muted);
    this.camCtrl.sensitivity = this.settings.mouseSensitivity;

    // Pre-compile shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.camCtrl.attach(this.renderer.domElement);
    this.player.attachListeners();
    window.addEventListener('resize', this.onResize);
    document.addEventListener('keydown', this.onGlobalKey, { capture: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.applySettingsToScene();
    this.emitSnapshot(true);
    this.startLoop();
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onGlobalKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (this.screen !== 'playing' || e.repeat) return;
    const ch = e.key ? e.key.toLowerCase() : '';
    if ((e.code === 'KeyE' || ch === 'e') && !this.modalOpen && !this.activeMiniGame) {
      if (this.activeDialogue) {
        this.advanceDialogue();
      } else {
        this.triggerInteract();
      }
    } else if ((e.code === 'KeyF' || ch === 'f') && !this.modalOpen && !this.activeDialogue && !this.activeMiniGame) {
      this.toggleVehicle();
    } else if ((e.code === 'KeyH' || ch === 'h') && this.currentVehicle && !this.modalOpen) {
      this.audio.unlock();
      this.audio.playCarHorn(this.currentVehicle.kind === 'rickshaw');
    } else if ((e.code === 'KeyC' || ch === 'c') && !this.modalOpen && !this.activeMiniGame) {
      const mode = this.camCtrl.cycleMode();
      this.pushToast('Camera View', `Switched to ${mode} camera.`, 'info');
      this.emitSnapshot(true);
    }
  };

  public focusGame() {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.focus();
    this.renderer.domElement.focus();
  }

  public toggleVehicle() {
    this.audio.unlock();
    if (this.currentVehicle) {
      // Exit vehicle
      const exit = this.vehicles.getExitSpot(this.currentVehicle);
      this.currentVehicle.speed *= 0.25;
      this.currentVehicle.tiltZ = 0;
      this.currentVehicle.mesh.rotation.z = 0;
      this.currentVehicle = null;
      this.player.setVisible(true);
      this.player.teleport(exit.x, exit.z);
      this.audio.updateEngineHum(false, 0);
      this.audio.playClick();
      this.emitSnapshot(true);
      return;
    }

    const nearest = this.vehicles.findNearestVehicle(
      this.player.position.x,
      this.player.position.z,
      5.5
    );
    if (!nearest) return;
    this.currentVehicle = nearest;
    this.player.setVisible(false);
    this.player.clearInput();
    this.camCtrl.setYaw(nearest.rotationY);
    this.audio.playCarHorn(nearest.kind === 'rickshaw');
    this.pushToast(
      `Driving ${nearest.name}`,
      'W/S Drive · A/D Steer · Shift Boost · Space Drift · H Horn · F Exit',
      'info'
    );
    this.emitSnapshot(true);
  }

  public cycleCameraMode() {
    const mode = this.camCtrl.cycleMode();
    this.pushToast('Camera View', `Switched to ${mode} camera.`, 'info');
    this.emitSnapshot(true);
  }

  public honkHorn() {
    if (!this.currentVehicle) return;
    this.audio.unlock();
    this.audio.playCarHorn(this.currentVehicle.kind === 'rickshaw');
  }

  private afterDraw(cb: () => void) {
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

  private startLoop() {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    // Advance day-night clock gently when auto mode enabled
    if (this.settings.autoDayNight && this.settings.timePreset === 'auto') {
      this.timeOfDay = (this.timeOfDay + dt * 0.045) % 24;
    }

    const controlsEnabled =
      this.screen === 'playing' &&
      !this.modalOpen &&
      !this.activeDialogue &&
      !this.activeMiniGame;

    this.camCtrl.setActive(controlsEnabled);

    if (this.screen === 'menu') {
      this.audio.updateEngineHum(false, 0);
      this.camCtrl.updateMenuOrbit(this.camera, this.elapsed);
    } else if (this.currentVehicle) {
      const driveInput = controlsEnabled
        ? this.player.getDrivingInput()
        : { throttle: 0, steer: 0, handbrake: true, boost: false };
      this.lastBoostState = driveInput.boost && Math.abs(this.currentVehicle.speed) > 2;
      this.vehicles.updateActiveVehicle(
        this.currentVehicle,
        dt,
        driveInput,
        this.world.colliders
      );
      this.player.position.copy(this.currentVehicle.position);
      this.player.rotationY = this.currentVehicle.rotationY;
      this.player.isMoving = Math.abs(this.currentVehicle.speed) > 0.5;
      this.player.isRunning = this.lastBoostState;

      this.audio.updateEngineHum(
        controlsEnabled,
        this.currentVehicle.speed / this.currentVehicle.boostMaxSpeed,
        this.currentVehicle.kind === 'bike'
      );

      this.camCtrl.updateVehicleChase(
        this.camera,
        this.currentVehicle.position,
        this.currentVehicle.rotationY,
        this.currentVehicle.speed,
        this.lastBoostState,
        dt
      );
      this.nearbyVehicle = null;
      this.currentInteractPrompt = null;
      if (controlsEnabled) this.checkLocationTriggers();
    } else {
      this.lastBoostState = false;
      this.audio.updateEngineHum(false, 0);
      this.player.update(dt, this.camCtrl.yaw, this.world.colliders, controlsEnabled);
      this.camCtrl.updateFollow(this.camera, this.player.position, this.player.isRunning, dt);

      if (controlsEnabled) {
        this.checkLocationTriggers();
        this.updateInteractPrompt();
        this.nearbyVehicle = this.vehicles.findNearestVehicle(
          this.player.position.x,
          this.player.position.z,
          5.5
        );
      } else {
        this.currentInteractPrompt = null;
        this.nearbyVehicle = null;
      }
    }

    const activeMission = this.missions.getCurrentMission();
    if (activeMission && this.screen === 'playing') {
      this.world.setMissionBeacon(activeMission.targetX, activeMission.targetZ, true);
    } else {
      this.world.setMissionBeacon(0, 0, false);
    }

    this.world.update(
      dt,
      this.elapsed,
      this.timeOfDay,
      this.settings.weather,
      this.player.position.x,
      this.player.position.z
    );

    this.npcs.update(
      this.elapsed,
      this.player.position.x,
      this.player.position.z,
      activeMission?.targetNpcId
    );

    // Emit HUD snapshot smoothly ~8 Hz during play
    if (this.screen === 'playing' && this.elapsed - this.lastEmitTime > 0.12) {
      this.emitSnapshot(false);
    }
  }

  // === Public Actions ===

  startNewGame() {
    this.audio.unlock();
    this.audio.playClick();
    const initial = createInitialSave(this.settings);
    this.loadSaveData(initial);
    this.saveManager.save(initial);
    this.screen = 'playing';
    this.currentVehicle = null;
    this.player.setVisible(true);
    this.camCtrl.setYaw(-Math.PI / 2);
    this.focusGame();
    this.pushToast('Controls Ready', 'WASD Move · Shift Run · F Drive Car/Bike · Click screen for Mouse Look', 'mission');
    this.emitSnapshot(true);
  }

  continueGame() {
    this.audio.unlock();
    this.audio.playClick();
    const saved = this.saveManager.load();
    if (!saved) {
      this.startNewGame();
      return;
    }
    this.loadSaveData(saved);
    this.screen = 'playing';
    this.currentVehicle = null;
    this.player.setVisible(true);
    this.focusGame();
    this.pushToast('Welcome Back', 'WASD Move · F Drive Car/Bike · Click screen for Mouse Look', 'info');
    this.emitSnapshot(true);
  }

  private loadSaveData(s: ReturnType<typeof createInitialSave>) {
    this.player.teleport(s.playerX, s.playerZ, s.playerRotY);
    this.player.health = s.health;
    this.player.energy = s.energy;
    this.money = s.money;
    this.xp = s.xp;
    this.collectedMangoIds = new Set(s.collectedMangoIds);
    this.world.syncCollectedMangoes(s.collectedMangoIds);
    this.inventory.load(s.inventory);
    this.missions.load(
      s.currentMissionIndex,
      s.completedMissionIds,
      s.visitedLocationIds,
      s.talkedNpcIds
    );
    this.timeOfDay = s.timeOfDay;
    this.settings = { ...s.settings };
    this.activeDialogue = null;
    this.activeMiniGame = null;
    this.applySettingsToScene();
  }

  saveNow(showToast = true) {
    this.saveManager.save({
      version: 1,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      playerRotY: this.player.rotationY,
      health: this.player.health,
      energy: this.player.energy,
      money: this.money,
      xp: this.xp,
      mangoesCollected: this.collectedMangoIds.size,
      collectedMangoIds: Array.from(this.collectedMangoIds),
      currentMissionIndex: this.missions.getCurrentIndex(),
      completedMissionIds: this.missions.getCompletedIds(),
      visitedLocationIds: this.missions.getVisitedLocationIds(),
      talkedNpcIds: this.missions.getTalkedNpcIds(),
      inventory: this.inventory.getSlots(),
      timeOfDay: this.timeOfDay,
      settings: { ...this.settings },
      savedAt: Date.now(),
    });
    if (showToast) {
      this.pushToast('Progress Saved', 'Your game is safely stored on this device.', 'info');
      this.emitSnapshot(true);
    }
  }

  returnToMenu() {
    this.saveNow(false);
    this.screen = 'menu';
    this.activeDialogue = null;
    this.activeMiniGame = null;
    this.player.clearInput();
    this.emitSnapshot(true);
  }

  setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) this.player.clearInput();
  }

  setTouchMove(x: number, y: number) {
    this.player.setTouchMove(x, y);
  }

  triggerJump() {
    this.audio.unlock();
    this.player.triggerJump();
  }

  updateSettings(partial: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...partial };
    this.saveManager.saveSettings(this.settings);
    this.applySettingsToScene();
    this.emitSnapshot(true);
  }

  setTimePreset(preset: TimePreset) {
    this.audio.playClick();
    if (preset === 'morning') {
      this.timeOfDay = 7.2;
      this.updateSettings({ timePreset: preset, autoDayNight: false });
    } else if (preset === 'noon') {
      this.timeOfDay = 12.5;
      this.updateSettings({ timePreset: preset, autoDayNight: false });
    } else if (preset === 'sunset') {
      this.timeOfDay = 17.8;
      this.updateSettings({ timePreset: preset, autoDayNight: false });
    } else if (preset === 'night') {
      this.timeOfDay = 21.5;
      this.updateSettings({ timePreset: preset, autoDayNight: false });
    } else {
      this.updateSettings({ timePreset: 'auto', autoDayNight: true });
    }
  }

  setWeather(weather: WeatherType) {
    this.audio.playClick();
    this.updateSettings({ weather });
  }

  private applySettingsToScene() {
    this.audio.setVolume(this.settings.masterVolume, this.settings.muted);
    this.audio.setRainActive(this.settings.weather === 'rain');
    this.camCtrl.sensitivity = this.settings.mouseSensitivity;
  }

  fastTravelTo(locationId: string) {
    const loc = WORLD_LOCATIONS.find((l) => l.id === locationId);
    if (!loc) return;
    this.audio.unlock();
    if (loc.fastTravelFare > 0 && this.money >= loc.fastTravelFare) {
      this.money -= loc.fastTravelFare;
      this.audio.playRickshawBell();
      this.pushToast(
        `Rickshaw to ${loc.name}`,
        `Arrived safely! Fare paid: ৳${loc.fastTravelFare}`,
        'info'
      );
    } else if (loc.fastTravelFare > 0) {
      this.audio.playRickshawBell();
      this.pushToast(`Arrived at ${loc.name}`, 'Friendly rickshaw puller gave you a student discount!', 'info');
    } else {
      this.audio.playClick();
    }
    this.player.teleport(loc.spawnX, loc.spawnZ);
    this.checkLocationTriggers();
    this.saveNow(false);
    this.emitSnapshot(true);
  }

  consumeItem(itemId: string) {
    const used = this.inventory.consumeItem(itemId);
    if (!used) return;
    this.audio.playMangoPickup();
    this.player.energy = Math.min(100, this.player.energy + (used.energyRestore ?? 0));
    this.player.health = Math.min(100, this.player.health + (used.healthRestore ?? 0));
    this.pushToast(`Enjoyed ${used.name}`, `Restored energy & health!`, 'reward');
    this.saveNow(false);
    this.emitSnapshot(true);
  }

  buyShopItem(itemId: string, price: number) {
    const def = INVENTORY_ITEMS[itemId];
    if (!def) return;
    if (this.money < price) {
      this.pushToast('Not Enough Taka', `You need ৳${price} to buy ${def.name}.`, 'warning');
      this.emitSnapshot(true);
      return;
    }
    this.money -= price;
    this.inventory.addItem(itemId, 1);
    this.audio.playMangoPickup();
    this.pushToast('Purchased!', `Added ${def.name} to your bag.`, 'reward');
    this.saveNow(false);
    this.emitSnapshot(true);
  }

  private getCurrentLocation() {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    let best = WORLD_LOCATIONS[0];
    let bestScore = Infinity;
    for (const loc of WORLD_LOCATIONS) {
      const dist = Math.hypot(px - loc.x, pz - loc.z);
      if (dist <= loc.radius && dist < bestScore) {
        bestScore = dist;
        best = loc;
      }
    }
    return bestScore < Infinity
      ? best
      : { name: 'Rajshahi City Roads', bnName: 'রাজশাহী শহর', id: '' };
  }

  private checkLocationTriggers() {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    for (const loc of WORLD_LOCATIONS) {
      const dist = Math.hypot(px - loc.x, pz - loc.z);
      if (dist <= loc.radius) {
        const res = this.missions.checkLocationTrigger(loc.id, this.collectedMangoIds.size);
        if (res) {
          this.handleMissionComplete(res);
        }
      }
    }
  }

  private updateInteractPrompt() {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const active = this.missions.getCurrentMission();

    // 1. Check nearby collectible mango
    const mango = this.world.findNearestMango(px, pz, 3.2);
    if (mango) {
      this.currentInteractPrompt = {
        label: 'Pick Himsagar Mango',
        sublabel: 'হিমসাগর আম সংগ্রহ করুন',
        keyHint: 'E',
        kind: 'mango',
        mangoId: mango.id,
      };
      return;
    }

    // 2. Check Padma sunset viewpoint
    if (
      active?.triggerType === 'watch_sunset' &&
      Math.hypot(px - 0, pz - 118) < 8.5
    ) {
      this.currentInteractPrompt = {
        label: 'Watch Padma Sunset',
        sublabel: 'সূর্যাস্ত উপভোগ করুন',
        keyHint: 'E',
        kind: 'sunset',
      };
      return;
    }

    // 3. Check final celebration stage at VU
    if (
      active?.triggerType === 'final_celebration' &&
      Math.hypot(px - 95, pz - -78) < 10
    ) {
      this.currentInteractPrompt = {
        label: 'Claim Golden Mango Trophy',
        sublabel: 'চূড়ান্ত উৎসব উদযাপন',
        keyHint: 'E',
        kind: 'event',
      };
      return;
    }

    // 4. Check nearby NPC
    const npc = this.npcs.findNearestNpc(px, pz, 5.0);
    if (npc) {
      this.currentInteractPrompt = {
        label: `Talk to ${npc.name}`,
        sublabel: npc.bnRole,
        keyHint: 'E',
        kind: npc.hasShopItem ? 'shop' : 'npc',
        npcId: npc.id,
      };
      return;
    }

    this.currentInteractPrompt = null;
  }

  triggerInteract() {
    this.audio.unlock();
    const prompt = this.currentInteractPrompt;
    if (!prompt) return;

    if (prompt.kind === 'mango' && prompt.mangoId) {
      this.collectedMangoIds.add(prompt.mangoId);
      this.world.markMangoCollected(prompt.mangoId);
      this.inventory.addItem('mango_himsagar', 1);
      this.money += 15;
      this.audio.playMangoPickup();
      this.pushToast('Mango Collected!', 'Himsagar mango added to Bag (+৳15).', 'reward');
      const mRes = this.missions.checkMangoTrigger(this.collectedMangoIds.size);
      if (mRes) this.handleMissionComplete(mRes);
      this.saveNow(false);
      this.emitSnapshot(true);
      return;
    }

    if (prompt.kind === 'sunset') {
      this.timeOfDay = 17.85;
      this.settings.timePreset = 'sunset';
      this.settings.autoDayNight = false;
      this.audio.playMissionComplete();
      const res = this.missions.checkSunsetTrigger();
      if (res) this.handleMissionComplete(res);
      this.emitSnapshot(true);
      return;
    }

    if (prompt.kind === 'event') {
      const res = this.missions.checkFinalCelebration();
      if (res) this.handleMissionComplete(res);
      this.emitSnapshot(true);
      return;
    }

    if ((prompt.kind === 'npc' || prompt.kind === 'shop') && prompt.npcId) {
      const npc = this.npcs.getAllDefs().find((n) => n.id === prompt.npcId);
      if (!npc) return;
      this.audio.playClick();
      const lines = [npc.greeting, ...npc.idleLines.slice(0, 1)];
      const shopDef = npc.hasShopItem ? INVENTORY_ITEMS[npc.hasShopItem.id] : undefined;

      this.activeDialogue = {
        npc,
        lines,
        lineIndex: 0,
        canStartMiniGame: npc.triggersMiniGame,
        shopItem: shopDef && npc.hasShopItem ? { def: shopDef, price: npc.hasShopItem.price } : undefined,
        completesMissionId: npc.missionId,
      };
      this.player.clearInput();
      this.emitSnapshot(true);
    }
  }

  advanceDialogue() {
    if (!this.activeDialogue) return;
    this.audio.playClick();
    if (this.activeDialogue.lineIndex < this.activeDialogue.lines.length - 1) {
      this.activeDialogue.lineIndex += 1;
      this.emitSnapshot(true);
      return;
    }
    const npcId = this.activeDialogue.npc.id;
    this.activeDialogue = null;
    const res = this.missions.checkNpcTrigger(npcId);
    if (res) this.handleMissionComplete(res);
    this.emitSnapshot(true);
  }

  closeDialogue() {
    if (!this.activeDialogue) return;
    const npcId = this.activeDialogue.npc.id;
    this.activeDialogue = null;
    const res = this.missions.checkNpcTrigger(npcId);
    if (res) this.handleMissionComplete(res);
    this.emitSnapshot(true);
  }

  launchMiniGameFromDialogue(kind: 'code' | 'robotics' | 'quiz') {
    this.audio.playClick();
    this.activeDialogue = null;
    const meta =
      kind === 'code'
        ? {
            missionId: 8,
            title: 'VU CSE Programming Challenge',
            subtitle: 'Solve all 3 logic puzzles inside the Varendra University Computer Lab.',
          }
        : kind === 'robotics'
          ? {
              missionId: 6,
              title: 'Robotics Society Rover Calibration',
              subtitle: 'Power up the autonomous orchard rover nodes in the correct sequence.',
            }
          : {
              missionId: 19,
              title: 'Rajshahi Knowledge Quiz',
              subtitle: 'Answer 4 cultural & historical questions about Rajshahi city.',
            };
    this.activeMiniGame = { kind, ...meta };
    this.emitSnapshot(true);
  }

  completeMiniGame(kind: 'code' | 'robotics' | 'quiz', bonusMoney = 0) {
    this.activeMiniGame = null;
    if (bonusMoney > 0) this.money += bonusMoney;
    const res = this.missions.checkMiniGameComplete(kind);
    if (res) {
      this.handleMissionComplete(res);
    } else {
      this.audio.playMissionComplete();
      this.pushToast('Challenge Complete!', `Great job! Earned bonus ৳${bonusMoney}.`, 'reward');
    }
    this.saveNow(false);
    this.emitSnapshot(true);
  }

  closeMiniGame() {
    this.activeMiniGame = null;
    this.emitSnapshot(true);
  }

  private handleMissionComplete(res: NonNullable<ReturnType<MissionManager['completeMissionById']>>) {
    this.money += res.rewardMoney;
    this.xp += res.rewardXp;
    if (res.rewardItem) {
      this.inventory.addItem(res.rewardItem.id, res.rewardItem.qty);
    }
    this.audio.playMissionComplete();
    this.pushToast(
      `Mission Complete: ${res.mission.title}`,
      `Reward: +৳${res.rewardMoney} & +${res.rewardXp} XP`,
      'mission'
    );
    this.saveNow(false);
  }

  private pushToast(title: string, body: string, tone: ToastMessage['tone']) {
    const id = this.toastCounter++;
    this.toasts = [...this.toasts.slice(-2), { id, title, body, tone }];
    window.setTimeout(() => {
      if (this.disposed) return;
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.emitSnapshot(true);
    }, 4200);
  }

  resetProgress() {
    this.saveManager.clearSave();
    this.startNewGame();
  }

  private emitSnapshot(force: boolean) {
    if (!force && this.elapsed - this.lastEmitTime < 0.1) return;
    this.lastEmitTime = this.elapsed;

    const loc = this.getCurrentLocation();
    const activeMission = this.missions.getCurrentMission();

    this.ui.emit({
      screen: this.screen,
      hasSave: this.saveManager.hasSave(),
      health: Math.round(this.player.health),
      energy: Math.round(this.player.energy),
      money: Math.round(this.money),
      xp: this.xp,
      mangoesCollected: this.collectedMangoIds.size,
      totalMangoesInWorld: MANGO_SPAWN_POINTS.length,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      playerRotY: this.player.rotationY,
      currentLocationName: loc.name,
      currentLocationBn: loc.bnName,
      timeOfDay: this.timeOfDay,
      weather: this.settings.weather,
      isMoving: this.player.isMoving,
      isRunning: this.player.isRunning,
      currentMission: activeMission,
      currentMissionIndex: this.missions.getCurrentIndex(),
      totalMissions: this.missions.getTotalMissions(),
      completedMissionIds: this.missions.getCompletedIds(),
      visitedLocationIds: this.missions.getVisitedLocationIds(),
      inventory: this.inventory.getSlots(),
      interactPrompt: this.currentInteractPrompt,
      activeDialogue: this.activeDialogue,
      activeMiniGame: this.activeMiniGame,
      allMissionsComplete: this.missions.isAllComplete(),
      settings: { ...this.settings },
      toasts: [...this.toasts],
      minimapNpcs: this.npcs.getAllDefs().map((n) => ({
        x: n.x,
        z: n.z,
        color: activeMission?.targetNpcId === n.id ? '#facc15' : '#38bdf8',
        kind: 'npc',
      })),
      minimapMangoes: this.world.getUncollectedMangoes().map((m) => ({
        x: m.x,
        z: m.z,
        color: '#f59e0b',
        kind: 'mango',
      })),
      vehiclePrompt: this.nearbyVehicle
        ? {
            id: this.nearbyVehicle.id,
            name: this.nearbyVehicle.name,
            kind: this.nearbyVehicle.kind,
          }
        : null,
      drivingVehicle: this.currentVehicle
        ? {
            id: this.currentVehicle.id,
            name: this.currentVehicle.name,
            kind: this.currentVehicle.kind,
            speedKmh: Math.round(Math.abs(this.currentVehicle.speed) * 3.6),
            boosting: this.lastBoostState,
          }
        : null,
      pointerLocked: this.camCtrl.pointerLocked,
      cameraMode: this.camCtrl.getModeLabel(),
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('keydown', this.onGlobalKey, { capture: true });
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.camCtrl.detach();
    this.player.detachListeners();
    this.world.dispose();
    this.npcs.dispose();
    this.vehicles.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
