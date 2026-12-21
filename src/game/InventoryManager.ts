import { INVENTORY_ITEMS } from './data/gameData';
import { InventoryItemDef, InventorySlot } from './types';

export class InventoryManager {
  private slots: InventorySlot[] = [];

  constructor(initial: InventorySlot[] = []) {
    this.slots = initial.map((s) => ({ ...s }));
  }

  load(slots: InventorySlot[]) {
    this.slots = slots.map((s) => ({ ...s }));
  }

  getSlots(): InventorySlot[] {
    return this.slots.map((s) => ({ ...s }));
  }

  getItemDef(id: string): InventoryItemDef | undefined {
    return INVENTORY_ITEMS[id];
  }

  addItem(id: string, qty = 1): void {
    if (!INVENTORY_ITEMS[id] || qty <= 0) return;
    const existing = this.slots.find((s) => s.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      this.slots.push({ id, qty });
    }
  }

  hasItem(id: string): boolean {
    return this.slots.some((s) => s.id === id && s.qty > 0);
  }

  consumeItem(id: string): InventoryItemDef | null {
    const def = INVENTORY_ITEMS[id];
    if (!def || def.category !== 'food') return null;
    const idx = this.slots.findIndex((s) => s.id === id && s.qty > 0);
    if (idx === -1) return null;
    this.slots[idx].qty -= 1;
    if (this.slots[idx].qty <= 0) {
      this.slots.splice(idx, 1);
    }
    return def;
  }
}
