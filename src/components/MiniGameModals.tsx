import { CheckCircle2, Cpu, X } from 'lucide-react';
import { useState } from 'react';
import { CODE_CHALLENGE_QUESTIONS, RAJSHAHI_QUIZ_QUESTIONS } from '../game/data/gameData';
import { MiniGameState } from '../game/types';

interface MiniGameModalsProps {
  miniGame: MiniGameState;
  onComplete: (kind: 'code' | 'robotics' | 'quiz', bonusMoney: number) => void;
  onClose: () => void;
}

const ROBOT_NODES = [
  { id: 1, label: 'Power Bus' },
  { id: 2, label: 'Ultrasonic Sensor' },
  { id: 3, label: 'Arduino Core' },
  { id: 4, label: 'Motor Driver' },
];

export function MiniGameModals({ miniGame, onComplete, onClose }: MiniGameModalsProps) {
  if (miniGame.kind === 'robotics') {
    return <RoboticsMiniGame miniGame={miniGame} onComplete={onComplete} onClose={onClose} />;
  }
  const questions =
    miniGame.kind === 'code' ? CODE_CHALLENGE_QUESTIONS : RAJSHAHI_QUIZ_QUESTIONS;
  return (
    <QuizMiniGame
      miniGame={miniGame}
      questions={questions}
      onComplete={onComplete}
      onClose={onClose}
    />
  );
}

function QuizMiniGame({
  miniGame,
  questions,
  onComplete,
  onClose,
}: {
  miniGame: MiniGameState;
  questions: typeof CODE_CHALLENGE_QUESTIONS;
  onComplete: (kind: 'code' | 'robotics' | 'quiz', bonusMoney: number) => void;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const q = questions[idx];
  const isAnswered = selected !== null;
  const isCorrect = selected === q.correctIndex;

  const handleChoose = (optIdx: number) => {
    if (isAnswered) return;
    setSelected(optIdx);
    if (optIdx === q.correctIndex) setCorrectCount((c) => c + 1);
  };

  const handleNext = () => {
    if (idx < questions.length - 1) {
      setIdx(idx + 1);
      setSelected(null);
    } else {
      onComplete(miniGame.kind, correctCount * 20);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="hud-surface-warm rounded-2xl w-full max-w-xl p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="text-xs font-num text-amber-300 mb-1">
              Question {idx + 1} of {questions.length}
            </div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">{miniGame.title}</h2>
            <p className="text-xs text-[#f5f2e8]/70 mt-0.5">{miniGame.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/75 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-4">
          <p className="text-sm font-medium text-[#faf7ef] leading-relaxed">{q.prompt}</p>
          {q.code && (
            <pre className="mt-3 p-3 rounded-lg bg-[#0d1512] text-emerald-300 font-num text-xs overflow-x-auto">
              {q.code}
            </pre>
          )}
        </div>

        <div className="space-y-2">
          {q.options.map((opt, optIdx) => {
            let cls = 'bg-white/5 border-white/12 hover:bg-white/10 text-[#faf7ef]';
            if (isAnswered) {
              if (optIdx === q.correctIndex) {
                cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
              } else if (optIdx === selected) {
                cls = 'bg-rose-500/25 border-rose-400 text-rose-100';
              } else {
                cls = 'bg-white/3 border-white/8 text-[#f5f2e8]/50';
              }
            }
            return (
              <button
                key={optIdx}
                onClick={() => handleChoose(optIdx)}
                className={`hud-btn w-full text-left px-4 py-3 rounded-xl border text-sm font-medium cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#f5f2e8]/85">
              <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'}>
                {isCorrect ? 'Correct! ' : 'Good try! '}
              </span>
              {q.explanation}
            </p>
            <button
              onClick={handleNext}
              className="hud-btn shrink-0 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#132018] text-xs font-semibold cursor-pointer"
            >
              {idx < questions.length - 1 ? 'Next' : 'Finish Challenge'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RoboticsMiniGame({
  miniGame,
  onComplete,
  onClose,
}: {
  miniGame: MiniGameState;
  onComplete: (kind: 'code' | 'robotics' | 'quiz', bonusMoney: number) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');

  const handleNode = (id: number) => {
    if (id === step) {
      setErrorMsg('');
      if (step === ROBOT_NODES.length) {
        onComplete('robotics', 40);
      } else {
        setStep(step + 1);
      }
    } else {
      setErrorMsg('Sequence reset! Power nodes in order: 1 → 2 → 3 → 4.');
      setStep(1);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="hud-surface-warm rounded-2xl w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-teal-300 font-medium mb-1">
              <Cpu className="w-3.5 h-3.5" /> VU Robotics Society
            </div>
            <h2 className="font-display text-xl font-bold text-[#faf7ef]">{miniGame.title}</h2>
            <p className="text-xs text-[#f5f2e8]/75 mt-1">
              Activate the mango-orchard rover modules in boot order (1 through 4).
            </p>
          </div>
          <button
            onClick={onClose}
            className="hud-btn p-1.5 rounded-lg hover:bg-white/10 text-[#f5f2e8]/75 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 my-5">
          {ROBOT_NODES.map((n) => {
            const powered = n.id < step;
            return (
              <button
                key={n.id}
                onClick={() => handleNode(n.id)}
                className={`hud-btn p-4 rounded-xl border text-left cursor-pointer flex items-center justify-between ${
                  powered
                    ? 'bg-teal-500/25 border-teal-300 text-teal-100'
                    : 'bg-white/5 border-white/15 hover:bg-white/10 text-[#faf7ef]'
                }`}
              >
                <div>
                  <div className="font-num text-xs text-amber-300">Module {n.id}</div>
                  <div className="text-sm font-semibold mt-0.5">{n.label}</div>
                </div>
                {powered && <CheckCircle2 className="w-5 h-5 text-teal-300 shrink-0" />}
              </button>
            );
          })}
        </div>

        {errorMsg && <p className="text-xs text-rose-300 mb-2">{errorMsg}</p>}
        <p className="text-xs text-[#f5f2e8]/65">
          Next required module: <span className="text-amber-300 font-num font-semibold">Module {step}</span>
        </p>
      </div>
    </div>
  );
}
