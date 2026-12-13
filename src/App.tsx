import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Volume2 } from 'lucide-react';
import { f1Audio } from './audio/f1Audio';
import { ControlDeck } from './components/ControlDeck';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RaceHistoryStrip } from './components/RaceHistoryStrip';
import { StartingGantry } from './components/StartingGantry';
import {
  STEP_INTERVAL_MS,
  TOTAL_PODS,
  abortRaceSequence,
  advancePodSequence,
  computeHoldDurationMs,
  createInitialGantryState,
  finishRace,
  startRaceSequence,
  triggerLightsOut,
  type GantryState,
  type HoldMode,
  type RaceRecord,
  type SoundMode,
  type WinnerTag,
} from './engine/f1Sequence';

const HISTORY_STORAGE_KEY = 'f1-family-race-history-v1';

function loadSavedHistory(): RaceRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [gantry, setGantry] = useState<GantryState>(createInitialGantryState);
  const [holdMode, setHoldMode] = useState<HoldMode>('f1-random');
  const [soundMode, setSoundMode] = useState<SoundMode>('full');
  const [volume, setVolume] = useState<number>(0.8);
  const [records, setRecords] = useState<RaceRecord[]>(loadSavedHistory);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const sequenceIntervalRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const soundModeRef = useRef<SoundMode>(soundMode);
  const volumeRef = useRef<number>(volume);
  const gantryRef = useRef<GantryState>(gantry);

  useEffect(() => {
    soundModeRef.current = soundMode;
  }, [soundMode]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    gantryRef.current = gantry;
  }, [gantry]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
    } catch {
      // ignore storage quota failures
    }
  }, [records]);

  const clearScheduledTimers = useCallback(() => {
    if (sequenceIntervalRef.current !== null) {
      window.clearInterval(sequenceIntervalRef.current);
      sequenceIntervalRef.current = null;
    }
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      f1Audio.stopAll();
    };
  }, [clearScheduledTimers]);

  // Live stopwatch loop during LIGHTS_OUT
  useEffect(() => {
    if (gantry.phase !== 'LIGHTS_OUT' || gantry.lightsOutAtMs === null) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const startTime = gantry.lightsOutAtMs;
    const tick = () => {
      const now = performance.now();
      setGantry((prev) => {
        if (prev.phase !== 'LIGHTS_OUT' || prev.lightsOutAtMs === null) {
          return prev;
        }
        return {
          ...prev,
          elapsedMs: Math.max(0, now - startTime),
        };
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [gantry.phase, gantry.lightsOutAtMs]);

  const handleStartRace = useCallback(() => {
    clearScheduledTimers();
    f1Audio.unlock();

    const holdDurationMs = computeHoldDurationMs(holdMode);
    const initial = startRaceSequence(holdDurationMs);
    setGantry(initial);
    f1Audio.playLightBeep(1, soundModeRef.current, volumeRef.current);

    let stepCount = 1;
    sequenceIntervalRef.current = window.setInterval(() => {
      stepCount += 1;
      setGantry((prev) => advancePodSequence(prev));
      f1Audio.playLightBeep(stepCount, soundModeRef.current, volumeRef.current);

      if (stepCount >= TOTAL_PODS) {
        if (sequenceIntervalRef.current !== null) {
          window.clearInterval(sequenceIntervalRef.current);
          sequenceIntervalRef.current = null;
        }

        holdTimeoutRef.current = window.setTimeout(() => {
          const now = performance.now();
          setGantry((prev) => triggerLightsOut(prev, now));
          f1Audio.playLightsOut(soundModeRef.current, volumeRef.current);
          holdTimeoutRef.current = null;
        }, holdDurationMs);
      }
    }, STEP_INTERVAL_MS);
  }, [clearScheduledTimers, holdMode]);

  const handleAbortRace = useCallback(() => {
    clearScheduledTimers();
    f1Audio.playAbortTone(soundModeRef.current, volumeRef.current);
    setGantry((prev) => abortRaceSequence(prev));
  }, [clearScheduledTimers]);

  const handleFinishRace = useCallback(() => {
    clearScheduledTimers();
    const now = performance.now();
    const current = gantryRef.current;
    const finished = finishRace(current, now);
    setGantry(finished);

    if (finished.phase === 'FINISHED') {
      f1Audio.playFinishChime(soundModeRef.current, volumeRef.current);
      setRecords((prev) => {
        const nextRound = prev.length > 0 ? prev[0].round + 1 : 1;
        const entry: RaceRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          round: nextRound,
          elapsedMs: finished.elapsedMs,
          holdMs: finished.holdDurationMs,
          winner: null,
          createdAt: Date.now(),
        };
        return [entry, ...prev];
      });
    }
  }, [clearScheduledTimers]);

  const handleResetIdle = useCallback(() => {
    clearScheduledTimers();
    f1Audio.stopAll();
    setGantry(createInitialGantryState());
  }, [clearScheduledTimers]);

  const handleTestSound = useCallback(() => {
    f1Audio.unlock();
    const activeMode = soundModeRef.current === 'muted' ? 'full' : soundModeRef.current;
    const activeVol = volumeRef.current === 0 ? 0.8 : volumeRef.current;
    if (soundModeRef.current === 'muted') {
      setSoundMode('full');
    }
    if (volumeRef.current === 0) {
      setVolume(0.8);
    }
    f1Audio.playSoundTest(activeMode, activeVol);
  }, []);

  const handleChangeVolume = useCallback((nextVolume: number) => {
    setVolume(nextVolume);
    if (nextVolume > 0 && soundModeRef.current === 'muted') {
      setSoundMode('full');
    } else if (nextVolume === 0) {
      f1Audio.stopAll();
    }
  }, []);

  const handleChangeSoundMode = useCallback((nextMode: SoundMode) => {
    setSoundMode(nextMode);
    if (nextMode === 'muted') {
      f1Audio.stopAll();
    }
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded iframe sandboxes
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Optional ?autostart=1 support for quick direct sequence testing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      handleStartRace();
    }
  }, [handleStartRace]);

  // Space & R keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isInput) return;

      if (e.code === 'Space') {
        // Avoid double-triggering if a button already has focus
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        const phase = gantryRef.current.phase;
        if (phase === 'IDLE' || phase === 'FINISHED' || phase === 'ABORTED') {
          handleStartRace();
        } else if (phase === 'COUNTDOWN' || phase === 'HOLDING') {
          handleAbortRace();
        } else if (phase === 'LIGHTS_OUT') {
          handleFinishRace();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetIdle();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAbortRace, handleFinishRace, handleResetIdle, handleStartRace]);

  const handleSetWinner = useCallback((id: string, winner: WinnerTag) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, winner } : r)));
  }, []);

  const handleClearHistory = useCallback(() => {
    setRecords([]);
  }, []);

  return (
    <div className="min-h-screen asphalt-backdrop flex flex-col">
      {/* Clean Single-Row Header */}
      <header className="w-full border-b border-white/[0.07] bg-[#0B0D11]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            그랑프리 출발 신호등
          </h1>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={handleTestSound}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#161920] hover:bg-[#1E222C] border border-white/10 text-xs sm:text-sm font-medium text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Volume2 className="w-4 h-4 text-[#E10600]" aria-hidden="true" />
              <span>소리 테스트</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? '전체화면 종료' : '전체화면'}
              className="min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-lg bg-[#161920] hover:bg-[#1E222C] border border-white/10 text-xs sm:text-sm font-medium text-zinc-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? '창 모드' : '전체화면'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Pit Straight Arena */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col justify-center gap-4 sm:gap-5">
        <StartingGantry
          phase={gantry.phase}
          litPods={gantry.litPods}
          amberOn={gantry.amberOn}
          greenOn={gantry.greenOn}
          elapsedMs={gantry.elapsedMs}
        />

        <ControlDeck
          phase={gantry.phase}
          holdMode={holdMode}
          soundMode={soundMode}
          volume={volume}
          onStartRace={handleStartRace}
          onAbortRace={handleAbortRace}
          onFinishRace={handleFinishRace}
          onResetIdle={handleResetIdle}
          onChangeHoldMode={setHoldMode}
          onChangeSoundMode={handleChangeSoundMode}
          onChangeVolume={handleChangeVolume}
        />

        <RaceHistoryStrip
          records={records}
          onSetWinner={handleSetWinner}
          onClearHistory={handleClearHistory}
        />
      </main>

      <OfflineIndicator />
    </div>
  );
}
