import { useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { DialogueModal } from './components/DialogueModal';
import { FullMapModal } from './components/FullMapModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { MainMenu } from './components/MainMenu';
import { MiniGameModals } from './components/MiniGameModals';
import { MissionLogModal } from './components/MissionLogModal';
import { SettingsModal } from './components/SettingsModal';
import { GameEngine } from './game/GameEngine';
import { GameSnapshot } from './game/types';

type ActiveModal = 'none' | 'map' | 'missions' | 'bag' | 'settings' | 'about';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>('none');
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    let engine: GameEngine | null = null;
    try {
      engine = new GameEngine(mount);
      engineRef.current = engine;
      const unsub = engine.ui.subscribe((next) => setSnap(next));
      return () => {
        unsub();
        engine?.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError('WebGL 3D rendering is unavailable in this browser context.');
    }
  }, []);

  // Sync modal state with GameEngine input gating
  useEffect(() => {
    engineRef.current?.setModalOpen(modal !== 'none');
    if (modal === 'none' && snap?.screen === 'playing') {
      engineRef.current?.focusGame();
    }
  }, [modal, snap?.screen]);

  // Global keyboard shortcuts (M map, I bag, L missions, Escape close)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (snap?.screen !== 'playing') return;
      if (e.code === 'Escape') {
        if (modal !== 'none') setModal('none');
        else if (snap.activeDialogue) engineRef.current?.closeDialogue();
        else if (snap.activeMiniGame) engineRef.current?.closeMiniGame();
      } else if (e.code === 'KeyM' && !snap.activeMiniGame) {
        setModal((prev) => (prev === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyI' && !snap.activeMiniGame) {
        setModal((prev) => (prev === 'bag' ? 'none' : 'bag'));
      } else if (e.code === 'KeyL' && !snap.activeMiniGame) {
        setModal((prev) => (prev === 'missions' ? 'none' : 'missions'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap?.screen, snap?.activeDialogue, snap?.activeMiniGame, modal]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e1a14]">
      {/* Isolated WebGL mount container — never re-rendered by HUD state changes */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1a14] p-6 text-center">
          <div className="hud-surface rounded-2xl p-8 max-w-md">
            <h1 className="font-display text-2xl font-bold text-[#faf7ef] mb-2">
              Rajshahi: The Mango Quest
            </h1>
            <p className="text-sm text-[#f5f2e8]/75">{webglError}</p>
          </div>
        </div>
      )}

      {/* Main Menu over live 3D Varendra University */}
      {snap?.screen === 'menu' && (
        <MainMenu
          hasSave={snap.hasSave}
          onNewGame={() => {
            setModal('none');
            engineRef.current?.startNewGame();
          }}
          onContinue={() => {
            setModal('none');
            engineRef.current?.continueGame();
          }}
          onOpenSettings={() => setModal('settings')}
          onOpenAbout={() => setModal('about')}
        />
      )}

      {/* Active Gameplay HUD */}
      {snap?.screen === 'playing' && (
        <GameHUD
          snap={snap}
          onInteract={() => {
            engineRef.current?.triggerInteract();
            engineRef.current?.focusGame();
          }}
          onToggleVehicle={() => {
            engineRef.current?.toggleVehicle();
            engineRef.current?.focusGame();
          }}
          onCycleCamera={() => {
            engineRef.current?.cycleCameraMode();
            engineRef.current?.focusGame();
          }}
          onHorn={() => {
            engineRef.current?.honkHorn();
            engineRef.current?.focusGame();
          }}
          onOpenMap={() => setModal('map')}
          onOpenMissions={() => setModal('missions')}
          onOpenBag={() => setModal('bag')}
          onOpenSettings={() => setModal('settings')}
          onSave={() => {
            engineRef.current?.saveNow(true);
            engineRef.current?.focusGame();
          }}
          onReturnMenu={() => {
            setModal('none');
            engineRef.current?.returnToMenu();
          }}
          onToggleMute={() => {
            engineRef.current?.updateSettings({ muted: !snap.settings.muted });
            engineRef.current?.focusGame();
          }}
          onSetTimePreset={(p) => {
            engineRef.current?.setTimePreset(p);
            engineRef.current?.focusGame();
          }}
          onSetWeather={(w) => {
            engineRef.current?.setWeather(w);
            engineRef.current?.focusGame();
          }}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onJump={() => {
            engineRef.current?.triggerJump();
            engineRef.current?.focusGame();
          }}
        />
      )}

      {/* NPC Dialogue Overlay */}
      {snap?.screen === 'playing' && snap.activeDialogue && modal === 'none' && (
        <DialogueModal
          dialogue={snap.activeDialogue}
          money={snap.money}
          onAdvance={() => engineRef.current?.advanceDialogue()}
          onClose={() => engineRef.current?.closeDialogue()}
          onStartMiniGame={(kind) => engineRef.current?.launchMiniGameFromDialogue(kind)}
          onBuyItem={(id, price) => engineRef.current?.buyShopItem(id, price)}
        />
      )}

      {/* Interactive Mini-Games */}
      {snap?.screen === 'playing' && snap.activeMiniGame && (
        <MiniGameModals
          miniGame={snap.activeMiniGame}
          onComplete={(kind, bonus) => engineRef.current?.completeMiniGame(kind, bonus)}
          onClose={() => engineRef.current?.closeMiniGame()}
        />
      )}

      {/* Full-screen Modals */}
      {snap && modal === 'map' && (
        <FullMapModal
          snap={snap}
          onFastTravel={(locId) => {
            engineRef.current?.fastTravelTo(locId);
            setModal('none');
          }}
          onClose={() => setModal('none')}
        />
      )}

      {snap && modal === 'missions' && (
        <MissionLogModal
          snap={snap}
          onFastTravelToMission={(locId) => {
            engineRef.current?.fastTravelTo(locId);
            setModal('none');
          }}
          onClose={() => setModal('none')}
        />
      )}

      {snap && modal === 'bag' && (
        <InventoryModal
          inventory={snap.inventory}
          money={snap.money}
          mangoesCollected={snap.mangoesCollected}
          totalMangoes={snap.totalMangoesInWorld}
          onConsume={(id) => engineRef.current?.consumeItem(id)}
          onClose={() => setModal('none')}
        />
      )}

      {snap && modal === 'settings' && (
        <SettingsModal
          settings={snap.settings}
          onUpdate={(partial) => engineRef.current?.updateSettings(partial)}
          onSetTimePreset={(p) => engineRef.current?.setTimePreset(p)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onResetSave={() => engineRef.current?.resetProgress()}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'about' && <AboutModal onClose={() => setModal('none')} />}
    </div>
  );
}
