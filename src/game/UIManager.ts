import { GameSnapshot } from './types';

export type SnapshotListener = (snapshot: GameSnapshot) => void;

export class UIManager {
  private listeners = new Set<SnapshotListener>();

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(snapshot: GameSnapshot) {
    this.listeners.forEach((fn) => fn(snapshot));
  }
}
