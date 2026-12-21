import { BookOpen, Play, RotateCcw, Settings } from 'lucide-react';

interface MainMenuProps {
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export function MainMenu({
  hasSave,
  onNewGame,
  onContinue,
  onOpenSettings,
  onOpenAbout,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Subtle top-bottom contrast scrim so live 3D Varendra University shines in center */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,20,16,0.58) 0%, rgba(10,20,16,0.08) 42%, rgba(10,20,16,0.72) 100%)',
        }}
      />

      {/* Top quiet Bengali subtitle */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-10">
        <div className="text-sm font-medium tracking-wide text-[#f6f3ea]/85 font-bn">
          রাজশাহী · আমের শহরের অভিযান
        </div>
        <div className="text-xs font-medium text-[#f6f3ea]/70">
          Varendra University · Padma River
        </div>
      </div>

      {/* Bottom editorial menu lockup leaving the 3D campus unobstructed */}
      <div className="relative z-10 px-6 pb-10 sm:px-10 sm:pb-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-wider text-amber-300 mb-2">
            Open-World 3D Student Adventure
          </p>
          <h1
            className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#faf7ef] leading-[1.02]"
            style={{ textWrap: 'balance' }}
          >
            Rajshahi: The Mango Quest
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#f5f2e8]/80 max-w-md leading-relaxed">
            Arrive as a university student in Bangladesh’s silk and mango capital.
            Explore Varendra University, stroll along the Padma River at sunset,
            meet friends, and complete 20 city missions.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full sm:w-auto lg:w-72 shrink-0">
          {hasSave && (
            <button
              onClick={onContinue}
              className="hud-btn flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#132018] font-semibold text-sm shadow-lg whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Continue Game
            </button>
          )}
          <button
            onClick={onNewGame}
            className={`hud-btn flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg font-semibold text-sm whitespace-nowrap cursor-pointer ${
              hasSave
                ? 'hud-surface hover:bg-[#1a2c24] text-[#faf7ef]'
                : 'bg-amber-400 hover:bg-amber-300 text-[#132018] shadow-lg'
            }`}
          >
            {hasSave ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            New Game
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onOpenSettings}
              className="hud-btn hud-surface hover:bg-[#1a2c24] flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-[#f5f2e8] whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-4 h-4 text-amber-300" />
              Settings
            </button>
            <button
              onClick={onOpenAbout}
              className="hud-btn hud-surface hover:bg-[#1a2c24] flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-[#f5f2e8] whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-emerald-300" />
              About
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
