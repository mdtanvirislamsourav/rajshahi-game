import {
  Backpack,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Flag,
  Home,
  Map as MapIcon,
  Save,
  Settings,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { WORLD_LOCATIONS } from '../game/data/gameData';
import { GameSnapshot, TimePreset, WeatherType } from '../game/types';

interface GameHUDProps {
  snap: GameSnapshot;
  onInteract: () => void;
  onToggleVehicle: () => void;
  onCycleCamera: () => void;
  onHorn: () => void;
  onOpenMap: () => void;
  onOpenMissions: () => void;
  onOpenBag: () => void;
  onOpenSettings: () => void;
  onSave: () => void;
  onReturnMenu: () => void;
  onToggleMute: () => void;
  onSetTimePreset: (p: TimePreset) => void;
  onSetWeather: (w: WeatherType) => void;
  onTouchMove: (x: number, y: number) => void;
  onJump: () => void;
}

function formatGameTime(hour: number): string {
  const h24 = ((Math.floor(hour) % 24) + 24) % 24;
  const mins = Math.floor((hour - Math.floor(hour)) * 60);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
}

export function GameHUD({
  snap,
  onInteract,
  onToggleVehicle,
  onCycleCamera,
  onHorn,
  onOpenMap,
  onOpenMissions,
  onOpenBag,
  onOpenSettings,
  onSave,
  onReturnMenu,
  onToggleMute,
  onSetTimePreset,
  onSetWeather,
  onTouchMove,
  onJump,
}: GameHUDProps) {
  const [dockOpen, setDockOpen] = useState(true);

  // Mini-map coordinates centered on player (radius ~95m)
  const mapRange = 95;
  const mapSize = 136;
  const toMini = (wx: number, wz: number) => {
    const dx = ((wx - snap.playerX) / mapRange) * (mapSize / 2);
    const dz = ((wz - snap.playerZ) / mapRange) * (mapSize / 2);
    return {
      x: Math.max(6, Math.min(mapSize - 6, mapSize / 2 + dx)),
      y: Math.max(6, Math.min(mapSize - 6, mapSize / 2 + dz)),
    };
  };

  const targetMini = snap.currentMission
    ? toMini(snap.currentMission.targetX, snap.currentMission.targetZ)
    : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* === TOP ROW: Vital Stats (Left) & Mini-map + Mission (Right) === */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left compact player vitals */}
        <div className="hud-surface rounded-xl p-3 w-56 sm:w-64 pointer-events-auto">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-[#faf7ef] truncate">
              {snap.currentLocationName}
            </span>
            <span className="text-[11px] text-amber-300/90 font-num shrink-0">
              {formatGameTime(snap.timeOfDay)}
            </span>
          </div>

          {/* Health Bar */}
          <div className="mb-1.5">
            <div className="flex justify-between text-[11px] text-[#f5f2e8]/70 mb-0.5">
              <span>Health</span>
              <span className="font-num">{snap.health}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, snap.health))}%` }}
              />
            </div>
          </div>

          {/* Energy Bar */}
          <div className="mb-2.5">
            <div className="flex justify-between text-[11px] text-[#f5f2e8]/70 mb-0.5">
              <span>Energy</span>
              <span className="font-num">{snap.energy}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, snap.energy))}%` }}
              />
            </div>
          </div>

          {/* Clean unboxed inline stats */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
            <span className="font-num font-semibold text-amber-300">৳{snap.money}</span>
            <span className="text-[#f5f2e8]/40">·</span>
            <span className="font-num text-[#f5f2e8]/90">
              {snap.mangoesCollected}/{snap.totalMangoesInWorld} Mangoes
            </span>
          </div>
        </div>

        {/* Top-right Mission card + compact radar mini-map */}
        <div className="flex items-start gap-2.5">
          {snap.currentMission && (
            <button
              onClick={onOpenMissions}
              className="hidden sm:block text-left hud-surface-warm rounded-xl p-3 max-w-[260px] pointer-events-auto hover:border-amber-300/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-amber-300 font-medium mb-1">
                <span>
                  Mission {snap.currentMission.id} of {snap.totalMissions}
                </span>
                <span className="font-num text-[#f5f2e8]/75">
                  +৳{snap.currentMission.rewardMoney}
                </span>
              </div>
              <div className="text-sm font-semibold text-[#faf7ef] leading-snug">
                {snap.currentMission.title}
              </div>
              <div className="text-xs text-[#f5f2e8]/75 mt-1 leading-snug line-clamp-2">
                {snap.currentMission.objective}
              </div>
            </button>
          )}

          {snap.allMissionsComplete && (
            <button
              onClick={onOpenMissions}
              className="hidden sm:block text-left hud-surface-warm rounded-xl p-3 max-w-[220px] pointer-events-auto cursor-pointer"
            >
              <div className="text-xs font-semibold text-amber-300">All 20 Missions Complete</div>
              <div className="text-xs text-[#f5f2e8]/80 mt-0.5">
                Enjoy exploring Rajshahi freely!
              </div>
            </button>
          )}

          {/* Mini-map radar button (opens Full Map) */}
          <button
            onClick={onOpenMap}
            title="Open Full City Map (M)"
            className="pointer-events-auto hud-surface rounded-xl p-1.5 relative overflow-hidden cursor-pointer hover:border-amber-300/50 transition-colors shrink-0"
          >
            <svg width={mapSize} height={mapSize} className="block rounded-lg bg-[#16271f]">
              {/* Padma River band */}
              {(() => {
                const riverTop = toMini(snap.playerX, 124).y;
                return (
                  <rect
                    x={0}
                    y={riverTop}
                    width={mapSize}
                    height={Math.max(0, mapSize - riverTop)}
                    fill="#165a73"
                    opacity={0.75}
                  />
                );
              })()}
              {/* Main E-W Road */}
              <line
                x1={0}
                y1={toMini(0, 0).y}
                x2={mapSize}
                y2={toMini(0, 0).y}
                stroke="#475569"
                strokeWidth={5}
              />
              {/* Main N-S Road */}
              <line
                x1={toMini(0, 0).x}
                y1={0}
                x2={toMini(0, 0).x}
                y2={toMini(0, 122).y}
                stroke="#475569"
                strokeWidth={4}
              />
              {/* Landmarks */}
              {WORLD_LOCATIONS.filter((l) => l.isLandmark).map((l) => {
                const pt = toMini(l.x, l.z);
                return (
                  <circle
                    key={l.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.2}
                    fill={l.color}
                    opacity={0.9}
                  />
                );
              })}
              {/* Uncollected mangoes */}
              {snap.minimapMangoes.slice(0, 14).map((m, idx) => {
                const pt = toMini(m.x, m.z);
                return <circle key={idx} cx={pt.x} cy={pt.y} r={1.8} fill="#facc15" />;
              })}
              {/* Active mission beacon target */}
              {targetMini && (
                <circle
                  cx={targetMini.x}
                  cy={targetMini.y}
                  r={5.5}
                  fill="none"
                  stroke="#fde047"
                  strokeWidth={2}
                />
              )}
              {/* Player directional arrow */}
              <g
                transform={`translate(${mapSize / 2}, ${mapSize / 2}) rotate(${
                  (-snap.playerRotY * 180) / Math.PI + 180
                })`}
              >
                <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#faf7ef" />
              </g>
            </svg>
            <div className="flex items-center justify-between px-1.5 pt-1 text-[10px] text-[#f5f2e8]/75">
              <span className="flex items-center gap-1">
                <Compass className="w-3 h-3 text-amber-300" /> Map
              </span>
              <span className="font-num">M</span>
            </div>
          </button>
        </div>
      </div>

      {/* === TOAST NOTIFICATIONS (Upper-center subtle stack) === */}
      {snap.toasts.length > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 flex flex-col gap-2 pointer-events-none w-[min(90vw,360px)]">
          {snap.toasts.map((t) => (
            <div
              key={t.id}
              className="hud-surface-warm rounded-lg px-4 py-2.5 text-center"
            >
              <div className="text-xs font-semibold text-amber-300">{t.title}</div>
              <div className="text-xs text-[#f5f2e8]/85 mt-0.5">{t.body}</div>
            </div>
          ))}
        </div>
      )}

      {/* === BOTTOM AREA: Prompts + Speedometer + Collapsible Dock === */}
      <div className="flex flex-col items-center gap-2.5">
        {/* GTA-Style Vehicle Speedometer HUD while driving */}
        {snap.drivingVehicle && (
          <div className="pointer-events-auto hud-surface-warm rounded-xl px-5 py-3 flex items-center gap-5">
            <div className="text-left">
              <div className="text-[11px] font-medium text-amber-300">{snap.drivingVehicle.name}</div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-num text-3xl font-bold text-[#faf7ef] leading-none">
                  {snap.drivingVehicle.speedKmh}
                </span>
                <span className="text-xs text-[#f5f2e8]/65">KM/H</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onHorn}
                className="hud-btn px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#faf7ef] cursor-pointer"
              >
                Horn (H)
              </button>
              <button
                onClick={onToggleVehicle}
                className="hud-btn px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-semibold text-[#132018] cursor-pointer"
              >
                Exit (F)
              </button>
            </div>
          </div>
        )}

        {/* Contextual Interaction & Vehicle Entry Prompts */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {snap.interactPrompt && !snap.activeDialogue && (
            <button
              onClick={onInteract}
              className="pointer-events-auto hud-btn hud-surface-warm px-5 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer hover:bg-[#1e3127]"
            >
              <span className="w-7 h-7 rounded-md bg-amber-400 text-[#132018] font-num font-bold text-sm flex items-center justify-center">
                {snap.interactPrompt.keyHint}
              </span>
              <div className="text-left">
                <div className="text-sm font-semibold text-[#faf7ef] leading-tight">
                  {snap.interactPrompt.label}
                </div>
                <div className="text-[11px] text-amber-200/80 font-bn leading-tight">
                  {snap.interactPrompt.sublabel}
                </div>
              </div>
            </button>
          )}

          {snap.vehiclePrompt && !snap.drivingVehicle && !snap.activeDialogue && (
            <button
              onClick={onToggleVehicle}
              className="pointer-events-auto hud-btn hud-surface-warm px-5 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer hover:bg-[#1e3127]"
            >
              <span className="w-7 h-7 rounded-md bg-emerald-400 text-[#0c1a13] font-num font-bold text-sm flex items-center justify-center">
                F
              </span>
              <div className="text-left">
                <div className="text-sm font-semibold text-[#faf7ef] leading-tight">
                  Drive {snap.vehiclePrompt.name}
                </div>
                <div className="text-[11px] text-emerald-300/85 leading-tight">
                  Press F to enter vehicle
                </div>
              </div>
            </button>
          )}
        </div>

        {/* Mobile touch d-pad & Jump (only visible on small screens) */}
        <div className="flex sm:hidden w-full items-end justify-between px-1 pointer-events-auto">
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              onPointerDown={() => onTouchMove(0, 1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface w-11 h-11 rounded-lg text-sm font-bold text-[#faf7ef]"
            >
              W
            </button>
            <div />
            <button
              onPointerDown={() => onTouchMove(-1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface w-11 h-11 rounded-lg text-sm font-bold text-[#faf7ef]"
            >
              A
            </button>
            <button
              onPointerDown={() => onTouchMove(0, -1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface w-11 h-11 rounded-lg text-sm font-bold text-[#faf7ef]"
            >
              S
            </button>
            <button
              onPointerDown={() => onTouchMove(1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              className="hud-surface w-11 h-11 rounded-lg text-sm font-bold text-[#faf7ef]"
            >
              D
            </button>
          </div>
          <button
            onClick={onJump}
            className="hud-surface px-5 py-3 rounded-lg text-xs font-semibold text-amber-300"
          >
            Jump
          </button>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="flex flex-col items-center pointer-events-auto">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="hud-surface px-3 py-1 rounded-t-lg border-b-0 flex items-center gap-1.5 text-[11px] font-medium text-[#f5f2e8]/75 hover:text-[#faf7ef] cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            {dockOpen ? 'Hide Controls' : 'Show Controls'}
          </button>

          {dockOpen && (
            <div className="hud-surface rounded-xl px-2 py-2 flex flex-wrap items-center justify-center gap-1 max-w-[96vw]">
              <button
                onClick={onOpenMap}
                className="hud-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-white/10 text-[#faf7ef] whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5 text-emerald-300" />
                Map
              </button>
              <button
                onClick={onOpenMissions}
                className="hud-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-white/10 text-[#faf7ef] whitespace-nowrap cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5 text-amber-300" />
                Missions ({snap.completedMissionIds.length}/{snap.totalMissions})
              </button>
              <button
                onClick={onOpenBag}
                className="hud-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-white/10 text-[#faf7ef] whitespace-nowrap cursor-pointer"
              >
                <Backpack className="w-3.5 h-3.5 text-sky-300" />
                Bag
              </button>

              <span className="h-4 w-px bg-white/15 mx-1 hidden sm:inline-block" />

              {/* Quick Atmosphere presets */}
              <button
                onClick={() => onSetTimePreset('noon')}
                title="Sunny Day"
                className={`hud-btn p-1.5 rounded-lg cursor-pointer ${
                  snap.settings.timePreset === 'noon' ? 'bg-amber-400/25 text-amber-300' : 'hover:bg-white/10 text-[#f5f2e8]/75'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onSetTimePreset('sunset')}
                title="Padma Sunset"
                className={`hud-btn p-1.5 rounded-lg cursor-pointer ${
                  snap.settings.timePreset === 'sunset' ? 'bg-orange-400/25 text-orange-300' : 'hover:bg-white/10 text-[#f5f2e8]/75'
                }`}
              >
                <Sunset className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onSetWeather(snap.weather === 'rain' ? 'sunny' : 'rain')}
                title="Toggle Monsoon Rain"
                className={`hud-btn p-1.5 rounded-lg cursor-pointer ${
                  snap.weather === 'rain' ? 'bg-sky-400/25 text-sky-300' : 'hover:bg-white/10 text-[#f5f2e8]/75'
                }`}
              >
                <CloudRain className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onToggleMute}
                title="Mute / Unmute"
                className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
              >
                {snap.settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <span className="h-4 w-px bg-white/15 mx-1 hidden sm:inline-block" />

              <button
                onClick={onCycleCamera}
                title="Cycle Camera View (C)"
                className="hud-btn px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white/5 hover:bg-white/10 text-amber-200 whitespace-nowrap cursor-pointer"
              >
                Cam: {snap.cameraMode}
              </button>

              <span className="h-4 w-px bg-white/15 mx-1 hidden sm:inline-block" />

              <button
                onClick={onSave}
                title="Save Progress"
                className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onOpenSettings}
                title="Settings"
                className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onReturnMenu}
                title="Main Menu"
                className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {dockOpen && snap.settings.showHints && (
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#f5f2e8]/70 mt-1.5">
              {snap.drivingVehicle ? (
                <>
                  <span>W/S Accelerate</span>
                  <span>·</span>
                  <span>A/D Steer</span>
                  <span>·</span>
                  <span>Shift Boost</span>
                  <span>·</span>
                  <span>Space Drift</span>
                  <span>·</span>
                  <span>H Horn</span>
                  <span>·</span>
                  <span>F Exit</span>
                </>
              ) : (
                <>
                  <span>WASD Move</span>
                  <span>·</span>
                  <span>Shift Run</span>
                  <span>·</span>
                  <span>Space Jump</span>
                  <span>·</span>
                  <span>F Drive</span>
                  <span>·</span>
                  <span>C Cam</span>
                  <span>·</span>
                  <span>E Interact</span>
                  <span>·</span>
                  <span>{snap.pointerLocked ? 'ESC Unlock Mouse' : 'Click View for Mouse Look'}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
