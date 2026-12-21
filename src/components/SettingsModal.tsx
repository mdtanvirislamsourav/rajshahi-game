import { RotateCcw, X } from 'lucide-react';
import { GameSettings, TimePreset, WeatherType } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onSetTimePreset: (preset: TimePreset) => void;
  onSetWeather: (weather: WeatherType) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdate,
  onSetTimePreset,
  onSetWeather,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-surface rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="font-display text-xl font-bold text-[#faf7ef]">Game Settings</h2>
          <button
            onClick={onClose}
            className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/75 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 py-5">
          {/* Volume */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#f5f2e8]/85 font-medium">Master Audio Volume</span>
              <span className="font-num text-amber-300">
                {settings.muted ? 'Muted' : `${Math.round(settings.masterVolume * 100)}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) =>
                onUpdate({ masterVolume: parseFloat(e.target.value), muted: false })
              }
              className="w-full accent-amber-400"
            />
          </div>

          {/* Mouse sensitivity */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#f5f2e8]/85 font-medium">Camera Look Sensitivity</span>
              <span className="font-num text-amber-300">
                {settings.mouseSensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => onUpdate({ mouseSensitivity: parseFloat(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Time of day */}
          <div>
            <div className="text-xs text-[#f5f2e8]/85 font-medium mb-2">Time of Day</div>
            <div className="grid grid-cols-5 gap-1.5">
              {(['auto', 'morning', 'noon', 'sunset', 'night'] as TimePreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => onSetTimePreset(p)}
                  className={`py-2 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
                    settings.timePreset === p
                      ? 'bg-amber-400 text-[#132018]'
                      : 'bg-white/5 text-[#f5f2e8]/80 hover:bg-white/10'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Weather */}
          <div>
            <div className="text-xs text-[#f5f2e8]/85 font-medium mb-2">Weather</div>
            <div className="grid grid-cols-3 gap-2">
              {(['sunny', 'haze', 'rain'] as WeatherType[]).map((w) => (
                <button
                  key={w}
                  onClick={() => onSetWeather(w)}
                  className={`py-2 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
                    settings.weather === w
                      ? 'bg-emerald-500 text-[#0c1a13]'
                      : 'bg-white/5 text-[#f5f2e8]/80 hover:bg-white/10'
                  }`}
                >
                  {w === 'haze' ? 'Golden Haze' : w === 'rain' ? 'Monsoon Rain' : 'Clear Sunny'}
                </button>
              ))}
            </div>
          </div>

          {/* Reset Save */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs text-[#f5f2e8]/65">Restart from Mission 1</span>
            <button
              onClick={() => {
                onResetSave();
                onClose();
              }}
              className="hud-btn flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/20 border border-rose-400/35 hover:bg-rose-500/30 text-rose-200 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
