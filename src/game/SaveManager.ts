import { GameSettings, SaveState } from './types';

const SAVE_KEY = 'rajshahi_mango_quest_save_v1';
const SETTINGS_KEY = 'rajshahi_mango_quest_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.55,
  muted: false,
  mouseSensitivity: 1.0,
  weather: 'sunny',
  timePreset: 'auto',
  autoDayNight: true,
  showHints: true,
};

export function createInitialSave(settings?: GameSettings): SaveState {
  return {
    version: 1,
    playerX: 120,
    playerZ: 10,
    playerRotY: -Math.PI / 2,
    health: 100,
    energy: 100,
    money: 150,
    xp: 0,
    mangoesCollected: 0,
    collectedMangoIds: [],
    currentMissionIndex: 0,
    completedMissionIds: [],
    visitedLocationIds: [],
    talkedNpcIds: [],
    inventory: [
      { id: 'mango_himsagar', qty: 1 },
      { id: 'dudh_cha', qty: 1 },
    ],
    timeOfDay: 15.5, // Gorgeous warm afternoon
    settings: settings ? { ...settings } : { ...DEFAULT_SETTINGS },
    savedAt: Date.now(),
  };
}

export class SaveManager {
  hasSave(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  save(state: SaveState): void {
    try {
      const payload: SaveState = {
        ...state,
        savedAt: Date.now(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch {
      // Ignore storage quota issues safely
    }
  }

  load(): SaveState | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      if (typeof parsed.playerX !== 'number' || typeof parsed.playerZ !== 'number') {
        return null;
      }
      const base = createInitialSave(this.loadSettings());
      return {
        ...base,
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
        completedMissionIds: Array.isArray(parsed.completedMissionIds)
          ? parsed.completedMissionIds
          : [],
        visitedLocationIds: Array.isArray(parsed.visitedLocationIds)
          ? parsed.visitedLocationIds
          : [],
        collectedMangoIds: Array.isArray(parsed.collectedMangoIds)
          ? parsed.collectedMangoIds
          : [],
        talkedNpcIds: Array.isArray(parsed.talkedNpcIds) ? parsed.talkedNpcIds : [],
      };
    } catch {
      return null;
    }
  }

  loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: GameSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }

  clearSave(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore
    }
  }
}
