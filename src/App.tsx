/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BrillanoShopModal } from './components/BrillanoShopModal';
import { GameHUD } from './components/GameHUD';
import { OrientationGuard } from './components/OrientationGuard';
import { OutcomeModal } from './components/OutcomeModal';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { GameEngine } from './game/GameEngine';
import {
  DEFAULT_ACT1_PROGRESS,
  DEFAULT_SETTINGS,
  DEFAULT_UPGRADES,
  DREVON_TOTAL_PHASES,
  createInitialNewGameSave,
  detectDeviceProfile,
  isLandscapeOrientation,
  loadSavedGame,
  loadStoredSettings,
  persistSavedGame,
  persistStoredSettings,
  shouldShowTouchControls,
} from './game/rules';
import type {
  Act1SectorId,
  Act1Tramo,
  ActionButtonName,
  BrillanoShopItemId,
  DeviceKind,
  GameSettings,
  HudSnapshot,
  SaveData,
  TouchInputState,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  worldId: 'sanctuary',
  paused: false,
  playerHp: 100,
  playerMaxHp: 100,
  stamina: 100,
  brillanos: 0,
  elixirs: 0,
  upgrades: { ...DEFAULT_UPGRADES },
  act1BrillanosTarget: 6,
  act1BrillanosCollected: 0,
  defeatedEnemies: 0,
  act1EnemiesTarget: 6,
  act1EnemiesDefeated: 0,
  act1Tramo: 1,
  act1TramoLabel: 'El Claro y Campamento',
  act1Progress: { ...DEFAULT_ACT1_PROGRESS, southRelicsCollected: [] },
  act1Sector: 'central',
  act1SectorLabel: 'Claro Central',
  runicKeysCount: 0,
  runicKeysTotal: 2,
  southRelicsCount: 0,
  southRelicsTotal: 3,
  mainQuestSummary: 'Llaves Rúnicas 0/2 · Puente Alzado',
  sideQuestSummary: 'Reliquias Sur 0/3',
  activePuzzleTimer: null,
  minimap: null,
  isCrouching: false,
  isLockedOn: false,
  activeWeapon: 'sword',
  drevonHp: 320,
  drevonMaxHp: 320,
  drevonPhase: 1,
  drevonTotalPhases: DREVON_TOTAL_PHASES,
  drevonShieldActive: true,
  waveEnemiesRemaining: 3,
  waveEnemiesTotal: 3,
  showBossBar: false,
  bossName: '',
  bossHp: 0,
  bossMaxHp: 1,
  showMiniBossBar: false,
  nadiaPresent: true,
  interactPrompt: null,
  objectiveTitle: '',
  objectiveDetail: '',
  nextChapterHint: '',
  subtitle: null,
  blackFadeOpacity: 0,
  narrativeOverlayText: '',
  canSkipCinematic: false,
  elapsedSeconds: 0,
  damageTaken: 0,
};

function requestSafeLandscapeLock(): void {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      orientation.lock('landscape').catch(() => {
        // Safely ignored on desktop or browsers restricting orientation lock outside fullscreen
      });
    }
  } catch {
    // Ignore unsupported environments
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadStoredSettings());
  const [savedGame, setSavedGame] = useState<SaveData | null>(() => loadSavedGame());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [shopOpen, setShopOpen] = useState(false);
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    isLandscapeOrientation(window.innerWidth, window.innerHeight)
  );
  const [deviceKind, setDeviceKind] = useState<DeviceKind>(() =>
    detectDeviceProfile(
      window.innerWidth,
      window.innerHeight,
      navigator.maxTouchPoints ?? 0,
      window.matchMedia?.('(pointer: coarse)').matches ?? false
    )
  );

  const initialSettingsRef = useRef<GameSettings>(settings);

  // Real-time viewport orientation & device kind listener
  useEffect(() => {
    const evaluateViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const landscape = isLandscapeOrientation(w, h);
      setIsLandscape(landscape);
      setDeviceKind(
        detectDeviceProfile(
          w,
          h,
          navigator.maxTouchPoints ?? 0,
          window.matchMedia?.('(pointer: coarse)').matches ?? false
        )
      );
      engineRef.current?.setOrientationBlocked(!landscape);
    };

    evaluateViewport();
    window.addEventListener('resize', evaluateViewport);
    window.addEventListener('orientationchange', evaluateViewport);
    return () => {
      window.removeEventListener('resize', evaluateViewport);
      window.removeEventListener('orientationchange', evaluateViewport);
    };
  }, []);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const handleAutoSave = (snap: SaveData) => {
      if (persistSavedGame(snap)) {
        setSavedGame(snap);
      }
    };

    const engine = new GameEngine(
      mountEl,
      initialSettingsRef.current,
      (snapshot) => {
        setHud(snapshot);
      },
      handleAutoSave,
      () => {
        setShopOpen(true);
        engineRef.current?.setPaused(true);
      }
    );
    engineRef.current = engine;
    engine.setOrientationBlocked(!isLandscapeOrientation(window.innerWidth, window.innerHeight));

    // Support ?autostart=1 (Prologue), ?autostart=act1, ?autostart=act1_central|oeste|este|sur|norte, and act1_tramo1..5
    const params = new URLSearchParams(window.location.search);
    const auto = params.get('autostart');
    if (auto === '1') {
      engine.startNewGame(true);
    } else if (auto === 'act1' || auto === 'act1_tramo1') {
      engine.startAct1Direct('central');
    } else if (
      auto === 'act1_central' ||
      auto === 'act1_oeste' ||
      auto === 'act1_este' ||
      auto === 'act1_sur' ||
      auto === 'act1_norte'
    ) {
      const sector = auto.replace('act1_', '') as Act1SectorId;
      engine.startAct1Direct(sector);
    } else if (
      auto === 'act1_tramo2' ||
      auto === 'act1_tramo3' ||
      auto === 'act1_tramo4' ||
      auto === 'act1_tramo5'
    ) {
      const tramoNum = Number(auto.slice(-1)) as Act1Tramo;
      engine.startAct1Direct(tramoNum);
    }

    const flushSaveOnExit = () => {
      const snap = engine.createSaveSnapshot();
      if (snap) {
        persistSavedGame(snap);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveOnExit();
      }
    };
    window.addEventListener('pagehide', flushSaveOnExit);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', flushSaveOnExit);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Hotkey 'B' toggles the Brillano Bazar; 'Escape' or 'KeyC' (Círculo) closes it cleanly
  useEffect(() => {
    const onShopKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyB' && (hud.phase === 'prologue_battle' || hud.phase === 'act1_playing')) {
        setShopOpen((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      } else if ((e.code === 'Escape' || e.code === 'KeyC') && shopOpen) {
        e.preventDefault();
        e.stopPropagation();
        setShopOpen(false);
        engineRef.current?.setPaused(false);
      }
    };
    window.addEventListener('keydown', onShopKey, true);
    return () => window.removeEventListener('keydown', onShopKey, true);
  }, [hud.phase, shopOpen]);

  const handleChangeSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    persistStoredSettings(next);
    engineRef.current?.setSettings(next);
  }, []);

  const handleRequestLandscape = useCallback(() => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement
          .requestFullscreen()
          .then(() => requestSafeLandscapeLock())
          .catch(() => requestSafeLandscapeLock());
      } else {
        requestSafeLandscapeLock();
      }
    } catch {
      requestSafeLandscapeLock();
    }
  }, []);

  const handleStartNewGame = useCallback(() => {
    requestSafeLandscapeLock();
    setShopOpen(false);
    // Immediately register this newly created game as the device's saved game!
    const initialSave = createInitialNewGameSave(settings);
    if (persistSavedGame(initialSave)) {
      setSavedGame(initialSave);
    }
    engineRef.current?.startNewGame(false);
  }, [settings]);

  const handleLoadGame = useCallback((save: SaveData) => {
    requestSafeLandscapeLock();
    setShopOpen(false);
    if (save.settings) {
      const merged = { ...DEFAULT_SETTINGS, ...save.settings };
      setSettings(merged);
      persistStoredSettings(merged);
      engineRef.current?.setSettings(merged);
    }
    engineRef.current?.loadFromSave(save);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (shopOpen) {
      setShopOpen(false);
      engineRef.current?.setPaused(false);
      return;
    }
    const nextPaused = !hud.paused;
    engineRef.current?.setPaused(nextPaused);
  }, [hud.paused, shopOpen]);

  const handleOpenShop = useCallback(() => {
    setShopOpen(true);
    engineRef.current?.setPaused(true);
  }, []);

  const handleCloseShop = useCallback(() => {
    setShopOpen(false);
    engineRef.current?.setPaused(false);
  }, []);

  const handlePurchaseShopItem = useCallback((itemId: BrillanoShopItemId) => {
    return engineRef.current?.purchaseShopItem(itemId) ?? { ok: false, reason: 'unknown_item' };
  }, []);

  const handleToggleMusic = useCallback(() => {
    handleChangeSettings({ ...settings, musicEnabled: !settings.musicEnabled });
  }, [settings, handleChangeSettings]);

  const handleSaveGame = useCallback((): boolean => {
    const snap = engineRef.current?.createSaveSnapshot();
    if (!snap) return false;
    const ok = persistSavedGame(snap);
    if (ok) {
      setSavedGame(snap);
    }
    return ok;
  }, []);

  const handleExitToMenu = useCallback(() => {
    setShopOpen(false);
    const snap = engineRef.current?.createSaveSnapshot();
    if (snap) {
      persistSavedGame(snap);
    }
    setSavedGame(loadSavedGame());
    engineRef.current?.enterTitleScene();
  }, []);

  const handleRetry = useCallback(() => {
    setShopOpen(false);
    engineRef.current?.startNewGame(true);
  }, []);

  const handleContinueExploring = useCallback(() => {
    engineRef.current?.continueExploringAct1();
  }, []);

  const handleSkipCinematic = useCallback(() => {
    engineRef.current?.skipActiveCinematic();
  }, []);

  const handleTouchJoystick = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleTouchAction = useCallback((action: ActionButtonName) => {
    engineRef.current?.triggerAction(action);
  }, []);

  const touchControlsActive =
    shouldShowTouchControls(deviceKind, settings.forceTouchControls) &&
    (hud.phase === 'prologue_battle' || hud.phase === 'act1_playing') &&
    !hud.paused &&
    !shopOpen &&
    isLandscape;

  const currentActNumber = hud.worldId === 'alba' ? 1 : 0;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0d1117]">
      {/* Dedicated isolated WebGL canvas host */}
      <div
        ref={canvasMountRef}
        data-testid="game-viewport"
        className="fixed inset-0 h-full w-full"
      />

      {/* Title Screen & Pre-Game Save/Settings Flow */}
      <TitleOverlay
        visible={hud.phase === 'title' && isLandscape}
        savedGame={savedGame}
        settings={settings}
        deviceKind={deviceKind}
        onChangeSettings={handleChangeSettings}
        onStartNewGame={handleStartNewGame}
        onLoadGame={handleLoadGame}
        onRequestLandscapeLock={requestSafeLandscapeLock}
      />

      {/* Active Gameplay & Cinematic HUD */}
      <GameHUD
        hud={hud}
        settings={settings}
        showTouchControls={touchControlsActive}
        onTogglePause={handleTogglePause}
        onToggleMusic={handleToggleMusic}
        onSkipCinematic={handleSkipCinematic}
        onOpenShop={handleOpenShop}
        onInteract={() => engineRef.current?.interactWithWorld()}
        onUseElixir={() => engineRef.current?.useElixir()}
      />

      {/* Adaptive Mobile / iPad Landscape Touch Controls */}
      <TouchControls
        visible={touchControlsActive}
        deviceKind={deviceKind}
        isCrouching={hud.isCrouching}
        isLockedOn={hud.isLockedOn}
        hasMinimap={Boolean(hud.minimap)}
        interactPrompt={hud.interactPrompt}
        elixirs={hud.elixirs}
        onJoystickChange={handleTouchJoystick}
        onAction={handleTouchAction}
        onOpenOptions={() => engineRef.current?.setPaused(true)}
      />

      {/* Brillano Currency Shop / Bazar */}
      <BrillanoShopModal
        visible={shopOpen && isLandscape}
        hud={hud}
        onPurchase={handlePurchaseShopItem}
        onClose={handleCloseShop}
      />

      {/* Pause / OPTIONS Modal */}
      <PauseModal
        visible={hud.paused && !shopOpen && isLandscape}
        settings={settings}
        showTouchControls={shouldShowTouchControls(deviceKind, settings.forceTouchControls)}
        currentActNumber={currentActNumber}
        onResume={() => engineRef.current?.setPaused(false)}
        onSaveGame={handleSaveGame}
        onChangeSettings={handleChangeSettings}
        onExitToMenu={handleExitToMenu}
      />

      {/* Outcome Modal (Defeat / Act I Complete) */}
      <OutcomeModal
        hud={hud}
        onRetry={handleRetry}
        onContinueExploring={handleContinueExploring}
        onExitToMenu={handleExitToMenu}
      />

      {/* Mandatory Landscape Orientation Guard */}
      <OrientationGuard
        visible={!isLandscape}
        onRequestLandscape={handleRequestLandscape}
      />
    </main>
  );
}
