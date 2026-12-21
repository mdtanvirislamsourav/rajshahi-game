import { ShoppingBag, Sparkles, X } from 'lucide-react';
import { DialogueState } from '../game/types';

interface DialogueModalProps {
  dialogue: DialogueState;
  money: number;
  onAdvance: () => void;
  onClose: () => void;
  onStartMiniGame: (kind: 'code' | 'robotics' | 'quiz') => void;
  onBuyItem: (itemId: string, price: number) => void;
}

export function DialogueModal({
  dialogue,
  money,
  onAdvance,
  onClose,
  onStartMiniGame,
  onBuyItem,
}: DialogueModalProps) {
  const { npc, lines, lineIndex, canStartMiniGame, shopItem } = dialogue;
  const isLast = lineIndex >= lines.length - 1;

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto hud-surface-warm rounded-2xl p-5 w-full max-w-2xl">
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg font-bold text-[#faf7ef]">{npc.name}</h3>
              <span className="text-xs text-amber-300 font-medium">{npc.role}</span>
            </div>
            <div className="text-xs text-emerald-300/90 font-bn mt-0.5">{npc.bnGreeting}</div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialogue"
            className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm sm:text-base text-[#f5f2e8]/92 leading-relaxed my-3">
          {lines[lineIndex]}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {canStartMiniGame && (
              <button
                onClick={() => onStartMiniGame(canStartMiniGame)}
                className="hud-btn flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0c1a13] font-semibold text-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {canStartMiniGame === 'code'
                  ? 'Start Programming Challenge'
                  : canStartMiniGame === 'robotics'
                    ? 'Calibrate Robotics Rover'
                    : 'Start Rajshahi Quiz'}
              </button>
            )}

            {shopItem && (
              <button
                onClick={() => onBuyItem(shopItem.def.id, shopItem.price)}
                className="hud-btn flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400/20 border border-amber-300/40 hover:bg-amber-400/30 text-amber-200 font-medium text-xs cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Buy {shopItem.def.name} (৳{shopItem.price}) · Have ৳{money}
              </button>
            )}
          </div>

          <button
            onClick={onAdvance}
            className="hud-btn px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#132018] font-semibold text-xs cursor-pointer ml-auto"
          >
            {isLast ? 'Done (E)' : 'Next (E)'}
          </button>
        </div>
      </div>
    </div>
  );
}
