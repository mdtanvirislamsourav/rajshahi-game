import { MapPin, Navigation, X } from 'lucide-react';
import { WORLD_LOCATIONS } from '../game/data/gameData';
import { GameSnapshot } from '../game/types';

interface FullMapModalProps {
  snap: GameSnapshot;
  onFastTravel: (locationId: string) => void;
  onClose: () => void;
}

const MAP_MIN_X = -155;
const MAP_MAX_X = 205;
const MAP_MIN_Z = -125;
const MAP_MAX_Z = 140;

export function FullMapModal({ snap, onFastTravel, onClose }: FullMapModalProps) {
  const toPct = (x: number, z: number) => ({
    left: `${((x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)) * 100}%`,
    top: `${((z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)) * 100}%`,
  });

  const landmarks = WORLD_LOCATIONS.filter((l) => l.isLandmark);
  const target = snap.currentMission;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-surface rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">
              Rajshahi City Map
            </h2>
            <p className="text-xs text-[#f5f2e8]/70 mt-0.5">
              Select any landmark below to take a quick rickshaw ride across the city.
            </p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-2 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 flex-1 overflow-hidden">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-2 relative bg-[#152820] min-h-[340px] sm:min-h-[430px] overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
            {/* Padma River band */}
            <div
              className="absolute inset-x-0 bottom-0 bg-[#145d78]"
              style={{ top: toPct(0, 122).top }}
            >
              <div className="text-center pt-2 text-[11px] font-medium tracking-widest text-sky-100/70">
                PADMA RIVER · পদ্মা নদী
              </div>
            </div>

            {/* Roads */}
            <div
              className="absolute inset-x-0 h-3.5 bg-[#334155]/90 -translate-y-1/2"
              style={{ top: toPct(0, 0).top }}
            />
            <div
              className="absolute w-3 bg-[#334155]/90 -translate-x-1/2"
              style={{ left: toPct(0, 0).left, top: toPct(0, -100).top, bottom: '7%' }}
            />
            <div
              className="absolute w-2.5 bg-[#334155]/85 -translate-x-1/2"
              style={{ left: toPct(95, 0).left, top: toPct(95, -62).top, height: '24%' }}
            />

            {/* Mission Target Ring */}
            {target && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-amber-300 bg-amber-300/20 pointer-events-none"
                style={toPct(target.targetX, target.targetZ)}
              />
            )}

            {/* Landmark Pins */}
            {landmarks.map((l) => {
              const visited = snap.visitedLocationIds.includes(l.id);
              const isMissionLoc = target?.locationId === l.id;
              return (
                <button
                  key={l.id}
                  onClick={() => onFastTravel(l.id)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                  style={toPct(l.x, l.z)}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-2 ${
                      isMissionLoc ? 'border-amber-200 scale-125' : 'border-white'
                    } shadow`}
                    style={{ backgroundColor: l.color }}
                  />
                  <div className="mt-1 px-1.5 py-0.5 rounded bg-[#0d1914]/90 text-[10px] font-medium text-[#faf7ef] whitespace-nowrap border border-white/10">
                    {l.name}
                    {visited ? '' : ''}
                  </div>
                </button>
              );
            })}

            {/* Live Player Position */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={toPct(snap.playerX, snap.playerZ)}
            >
              <div className="w-4 h-4 rounded-full bg-white border-2 border-[#0d1914] shadow-lg flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              </div>
            </div>
          </div>

          {/* Fast Travel Directory */}
          <div className="overflow-y-auto game-scroll p-4 space-y-2 max-h-[300px] lg:max-h-[480px]">
            <div className="text-xs font-semibold text-amber-300 mb-2">
              Rickshaw Fast Travel · Have ৳{snap.money}
            </div>
            {landmarks.map((loc) => {
              const visited = snap.visitedLocationIds.includes(loc.id);
              return (
                <button
                  key={loc.id}
                  onClick={() => onFastTravel(loc.id)}
                  className="hud-btn w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: loc.color }} />
                      <span className="text-sm font-semibold text-[#faf7ef] truncate">
                        {loc.name}
                      </span>
                    </div>
                    <div className="text-xs text-[#f5f2e8]/65 font-bn mt-0.5">
                      {loc.bnName} {visited ? '· Visited' : ''}
                    </div>
                  </div>
                  <span className="shrink-0 flex items-center gap-1 text-xs font-num text-amber-300">
                    <Navigation className="w-3 h-3" />
                    {loc.fastTravelFare === 0 ? 'Free' : `৳${loc.fastTravelFare}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
