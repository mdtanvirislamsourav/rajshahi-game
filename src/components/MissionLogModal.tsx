import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { MISSIONS } from '../game/data/gameData';
import { GameSnapshot } from '../game/types';

interface MissionLogModalProps {
  snap: GameSnapshot;
  onFastTravelToMission: (locationId: string) => void;
  onClose: () => void;
}

export function MissionLogModal({
  snap,
  onFastTravelToMission,
  onClose,
}: MissionLogModalProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  const filtered = MISSIONS.filter((m) => {
    const done = snap.completedMissionIds.includes(m.id);
    if (filter === 'active') return !done;
    if (filter === 'done') return done;
    return true;
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-surface rounded-2xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">
              Rajshahi Mission Log
            </h2>
            <p className="text-xs text-[#f5f2e8]/70 mt-0.5 font-num">
              {snap.completedMissionIds.length} of {MISSIONS.length} Completed · {snap.xp} XP
            </p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-2 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented filter tabs */}
        <div className="px-6 pt-3 pb-2 flex items-center gap-1.5 border-b border-white/10">
          {(['all', 'active', 'done'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                filter === tab
                  ? 'bg-amber-400 text-[#132018]'
                  : 'bg-white/5 text-[#f5f2e8]/75 hover:bg-white/10'
              }`}
            >
              {tab === 'all' ? 'All Missions' : tab === 'active' ? 'Remaining' : 'Completed'}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto game-scroll p-5 space-y-2.5">
          {filtered.map((m) => {
            const done = snap.completedMissionIds.includes(m.id);
            const isCurrent = snap.currentMission?.id === m.id;
            return (
              <div
                key={m.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-amber-400/10 border-amber-300/45'
                    : done
                      ? 'bg-emerald-500/8 border-emerald-400/20'
                      : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-num text-xs text-amber-300 font-semibold">
                      {String(m.id).padStart(2, '0')}.
                    </span>
                    <h3 className="text-sm font-semibold text-[#faf7ef]">{m.title}</h3>
                    {done && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-xs text-[#f5f2e8]/65 font-bn mt-0.5">{m.bnTitle}</div>
                  <p className="text-xs text-[#f5f2e8]/80 mt-1.5">{m.objective}</p>
                  <p className="text-[11px] text-[#f5f2e8]/55 mt-1">{m.instructions}</p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className="text-xs font-num text-amber-300 font-medium">
                    +৳{m.rewardMoney} · +{m.rewardXp} XP
                  </span>
                  {isCurrent && (
                    <button
                      onClick={() => onFastTravelToMission(m.locationId)}
                      className="hud-btn px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#132018] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Go There
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
