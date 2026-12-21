import { X } from 'lucide-react';
import { INVENTORY_ITEMS } from '../game/data/gameData';
import { InventorySlot } from '../game/types';

interface InventoryModalProps {
  inventory: InventorySlot[];
  money: number;
  mangoesCollected: number;
  totalMangoes: number;
  onConsume: (itemId: string) => void;
  onClose: () => void;
}

export function InventoryModal({
  inventory,
  money,
  mangoesCollected,
  totalMangoes,
  onConsume,
  onClose,
}: InventoryModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-surface rounded-2xl w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">Student Backpack</h2>
            <p className="text-xs text-[#f5f2e8]/70 mt-0.5 font-num">
              ৳{money} · {mangoesCollected}/{totalMangoes} Mangoes Found
            </p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-2 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto game-scroll p-5">
          {inventory.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#f5f2e8]/65">
              Your bag is empty. Explore mango orchards, visit Mama’s tea stall, or complete missions!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inventory.map((slot) => {
                const def = INVENTORY_ITEMS[slot.id];
                if (!def) return null;
                return (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: def.color }}
                            />
                            <h3 className="text-sm font-semibold text-[#faf7ef]">{def.name}</h3>
                          </div>
                          <div className="text-xs text-amber-300/85 font-bn mt-0.5">
                            {def.bnName}
                          </div>
                        </div>
                        <span className="font-num text-xs font-semibold text-[#f5f2e8]/85">
                          ×{slot.qty}
                        </span>
                      </div>
                      <p className="text-xs text-[#f5f2e8]/75 mt-2 leading-relaxed">
                        {def.description}
                      </p>
                    </div>

                    {def.category === 'food' && (
                      <button
                        onClick={() => onConsume(def.id)}
                        className="hud-btn w-full py-2 rounded-lg bg-amber-400/20 border border-amber-300/40 hover:bg-amber-400/30 text-amber-200 text-xs font-semibold cursor-pointer"
                      >
                        Consume (+{def.energyRestore ?? 0} Energy)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
