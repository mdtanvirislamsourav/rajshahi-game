import { X } from 'lucide-react';

interface AboutModalProps {
  onClose: () => void;
}

export function AboutModal({ onClose }: AboutModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="hud-surface rounded-2xl w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">About Rajshahi</h2>
            <p className="text-xs text-amber-300 font-bn mt-0.5">রাজশাহী — শিক্ষা, রেশম ও আমের শহর</p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-2 rounded-lg hover:bg-white/10 text-[#f5f2e8]/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto game-scroll p-6 space-y-4 text-sm text-[#f5f2e8]/85 leading-relaxed">
          <p>
            Located along the northern banks of the mighty <strong>Padma River</strong>, Rajshahi
            is celebrated across Bangladesh as the <em>City of Education</em>, the{' '}
            <em>Silk City</em>, and the <em>Mango Capital</em>. Its tree-lined roads, calm evening
            breeze, historic institutions, and vibrant student culture make it one of the most
            beloved cities in Bengal.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="font-semibold text-amber-300 text-xs mb-1">Varendra University</div>
              <p className="text-xs text-[#f5f2e8]/75">
                The featured campus in this adventure — complete with an arched entrance gate,
                walk-in Computer Lab, Central Library, Robotics Society pavilion, cafeteria, and
                spring festival stage.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="font-semibold text-emerald-300 text-xs mb-1">Iconic Landmarks</div>
              <p className="text-xs text-[#f5f2e8]/75">
                Explore inspired spaces modeled after Padma River Promenade, Zero Point, Shaheb
                Bazar, Rajshahi College, Rajshahi University, Central Park &amp; Zoo, Rajshahi
                Railway Station, and Himsagar Mango Gardens.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#f5f2e8]/60 pt-2 border-t border-white/10">
            Note on Creative Layouts: While the names, culture, and atmosphere are inspired by real
            places in Rajshahi, building positions, distances, and interiors are compactly
            fictionalized so the entire city can be explored joyfully on foot or by rickshaw in a
            browser.
          </p>
        </div>
      </div>
    </div>
  );
}
