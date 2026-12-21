export type GameScreen = 'menu' | 'playing';

export type WeatherType = 'sunny' | 'haze' | 'rain';

export type TimePreset = 'auto' | 'morning' | 'noon' | 'sunset' | 'night';

export type MissionTriggerType =
  | 'location'
  | 'npc'
  | 'mango_count'
  | 'minigame_code'
  | 'minigame_robotics'
  | 'minigame_quiz'
  | 'watch_sunset'
  | 'visit_all'
  | 'final_celebration';

export interface WorldLocation {
  id: string;
  name: string;
  bnName: string;
  description: string;
  x: number;
  z: number;
  radius: number;
  spawnX: number;
  spawnZ: number;
  fastTravelFare: number;
  color: string;
  isLandmark: boolean;
}

export interface MissionDef {
  id: number;
  title: string;
  bnTitle: string;
  objective: string;
  instructions: string;
  locationId: string;
  targetX: number;
  targetZ: number;
  triggerType: MissionTriggerType;
  targetNpcId?: string;
  targetMangoCount?: number;
  rewardMoney: number;
  rewardXp: number;
  rewardItem?: { id: string; qty: number };
}

export interface NPCDef {
  id: string;
  name: string;
  bnRole: string;
  role: string;
  locationId: string;
  x: number;
  z: number;
  rotY: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  accentColor?: number;
  greeting: string;
  bnGreeting: string;
  idleLines: string[];
  missionId?: number;
  triggersMiniGame?: 'code' | 'robotics' | 'quiz';
  hasShopItem?: { id: string; price: number };
}

export interface InventoryItemDef {
  id: string;
  name: string;
  bnName: string;
  description: string;
  category: 'food' | 'academic' | 'keepsake' | 'quest';
  energyRestore?: number;
  healthRestore?: number;
  price?: number;
  color: string;
}

export interface InventorySlot {
  id: string;
  qty: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GameSettings {
  masterVolume: number;
  muted: boolean;
  mouseSensitivity: number;
  weather: WeatherType;
  timePreset: TimePreset;
  autoDayNight: boolean;
  showHints: boolean;
}

export interface SaveState {
  version: number;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  health: number;
  energy: number;
  money: number;
  xp: number;
  mangoesCollected: number;
  collectedMangoIds: string[];
  currentMissionIndex: number;
  completedMissionIds: number[];
  visitedLocationIds: string[];
  talkedNpcIds: string[];
  inventory: InventorySlot[];
  timeOfDay: number; // 0..24 hours
  settings: GameSettings;
  savedAt: number;
}

export interface InteractPrompt {
  label: string;
  sublabel: string;
  keyHint: string;
  kind: 'npc' | 'mango' | 'sunset' | 'event' | 'shop';
  npcId?: string;
  mangoId?: string;
}

export interface DialogueState {
  npc: NPCDef;
  lines: string[];
  lineIndex: number;
  canStartMiniGame?: 'code' | 'robotics' | 'quiz';
  shopItem?: { def: InventoryItemDef; price: number };
  completesMissionId?: number;
}

export interface MiniGameState {
  kind: 'code' | 'robotics' | 'quiz';
  missionId: number;
  title: string;
  subtitle: string;
}

export interface ToastMessage {
  id: number;
  title: string;
  body: string;
  tone: 'info' | 'reward' | 'mission' | 'warning';
}

export interface MinimapEntity {
  x: number;
  z: number;
  color: string;
  kind: 'npc' | 'mango' | 'landmark' | 'target';
  label?: string;
}

export interface GameSnapshot {
  screen: GameScreen;
  hasSave: boolean;
  health: number;
  energy: number;
  money: number;
  xp: number;
  mangoesCollected: number;
  totalMangoesInWorld: number;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  currentLocationName: string;
  currentLocationBn: string;
  timeOfDay: number;
  weather: WeatherType;
  isMoving: boolean;
  isRunning: boolean;
  currentMission: MissionDef | null;
  currentMissionIndex: number;
  totalMissions: number;
  completedMissionIds: number[];
  visitedLocationIds: string[];
  inventory: InventorySlot[];
  interactPrompt: InteractPrompt | null;
  activeDialogue: DialogueState | null;
  activeMiniGame: MiniGameState | null;
  allMissionsComplete: boolean;
  settings: GameSettings;
  toasts: ToastMessage[];
  minimapNpcs: MinimapEntity[];
  minimapMangoes: MinimapEntity[];
  vehiclePrompt: { id: string; name: string; kind: string } | null;
  drivingVehicle: {
    id: string;
    name: string;
    kind: 'car' | 'bike' | 'cng' | 'rickshaw' | 'bus';
    speedKmh: number;
    boosting: boolean;
  } | null;
  pointerLocked: boolean;
  cameraMode: string;
}
