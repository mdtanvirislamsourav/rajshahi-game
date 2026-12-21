import { LANDMARK_COUNT_FOR_EXPLORATION, MISSIONS, WORLD_LOCATIONS } from './data/gameData';
import { MissionDef } from './types';

export interface MissionCompletionResult {
  mission: MissionDef;
  rewardMoney: number;
  rewardXp: number;
  rewardItem?: { id: string; qty: number };
}

export class MissionManager {
  private currentIndex = 0;
  private completedIds = new Set<number>();
  private visitedLocations = new Set<string>();
  private talkedNpcs = new Set<string>();

  load(
    currentIndex: number,
    completedIds: number[],
    visitedLocationIds: string[],
    talkedNpcIds: string[]
  ) {
    this.currentIndex = Math.max(0, Math.min(MISSIONS.length, currentIndex));
    this.completedIds = new Set(completedIds);
    this.visitedLocations = new Set(visitedLocationIds);
    this.talkedNpcs = new Set(talkedNpcIds);
  }

  getCurrentMission(): MissionDef | null {
    if (this.currentIndex >= MISSIONS.length) return null;
    return MISSIONS[this.currentIndex];
  }

  getCurrentIndex(): number {
    return this.currentIndex;
  }

  getTotalMissions(): number {
    return MISSIONS.length;
  }

  getCompletedIds(): number[] {
    return Array.from(this.completedIds);
  }

  getVisitedLocationIds(): string[] {
    return Array.from(this.visitedLocations);
  }

  getTalkedNpcIds(): string[] {
    return Array.from(this.talkedNpcs);
  }

  isAllComplete(): boolean {
    return this.completedIds.size >= MISSIONS.length;
  }

  markLocationVisited(locationId: string) {
    this.visitedLocations.add(locationId);
  }

  markNpcTalked(npcId: string) {
    this.talkedNpcs.add(npcId);
  }

  getVisitedLandmarkCount(): number {
    return WORLD_LOCATIONS.filter(
      (l) => l.isLandmark && this.visitedLocations.has(l.id)
    ).length;
  }

  completeMissionById(id: number): MissionCompletionResult | null {
    if (this.completedIds.has(id)) return null;
    const mission = MISSIONS.find((m) => m.id === id);
    if (!mission) return null;
    this.completedIds.add(id);

    // Advance current index to the first uncompleted mission
    let nextIdx = MISSIONS.findIndex((m) => !this.completedIds.has(m.id));
    if (nextIdx === -1) nextIdx = MISSIONS.length;
    this.currentIndex = nextIdx;

    return {
      mission,
      rewardMoney: mission.rewardMoney,
      rewardXp: mission.rewardXp,
      rewardItem: mission.rewardItem,
    };
  }

  checkLocationTrigger(
    locationId: string,
    mangoesCollected: number
  ): MissionCompletionResult | null {
    this.visitedLocations.add(locationId);
    const active = this.getCurrentMission();
    if (!active) return null;

    if (active.triggerType === 'location' && active.locationId === locationId) {
      return this.completeMissionById(active.id);
    }

    if (
      active.triggerType === 'visit_all' &&
      this.visitedLocations.has('central_park') &&
      this.getVisitedLandmarkCount() >= LANDMARK_COUNT_FOR_EXPLORATION
    ) {
      return this.completeMissionById(active.id);
    }

    if (
      active.triggerType === 'mango_count' &&
      mangoesCollected >= (active.targetMangoCount ?? 5)
    ) {
      return this.completeMissionById(active.id);
    }

    return null;
  }

  checkMangoTrigger(mangoesCollected: number): MissionCompletionResult | null {
    const active = this.getCurrentMission();
    if (
      active &&
      active.triggerType === 'mango_count' &&
      mangoesCollected >= (active.targetMangoCount ?? 5)
    ) {
      return this.completeMissionById(active.id);
    }
    return null;
  }

  checkNpcTrigger(npcId: string): MissionCompletionResult | null {
    this.talkedNpcs.add(npcId);
    const active = this.getCurrentMission();
    if (active && active.triggerType === 'npc' && active.targetNpcId === npcId) {
      return this.completeMissionById(active.id);
    }
    return null;
  }

  checkMiniGameComplete(kind: 'code' | 'robotics' | 'quiz'): MissionCompletionResult | null {
    const triggerType =
      kind === 'code'
        ? 'minigame_code'
        : kind === 'robotics'
          ? 'minigame_robotics'
          : 'minigame_quiz';
    const match = MISSIONS.find((m) => m.triggerType === triggerType && !this.completedIds.has(m.id));
    if (!match) return null;
    return this.completeMissionById(match.id);
  }

  checkSunsetTrigger(): MissionCompletionResult | null {
    const active = this.getCurrentMission();
    if (active && active.triggerType === 'watch_sunset') {
      return this.completeMissionById(active.id);
    }
    return null;
  }

  checkFinalCelebration(): MissionCompletionResult | null {
    const active = this.getCurrentMission();
    if (active && active.triggerType === 'final_celebration') {
      return this.completeMissionById(active.id);
    }
    return null;
  }
}
